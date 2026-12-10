import os
import time

from cache import TTLCache
from espn import EspnClient, Scoreboard
from flask import Flask, Response, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


def make_client():
    if os.getenv("ESPN_MODE") == "mock":
        from mock_espn import MockEspnClient

        return MockEspnClient()
    return EspnClient()


api_client = make_client()
week_cache = TTLCache()
winprob_cache = TTLCache()


def cached_response(entry):
    etag = entry.get("etag", "")
    if etag and request.headers.get("If-None-Match") == etag:
        return Response(status=304, headers={"ETag": etag})

    response = Response(entry["json"], mimetype="application/json")
    if etag:
        response.headers["ETag"] = etag
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.get("/api/weeks")
def weeks():
    raw = api_client.calendar()
    out = []
    for section in raw.get("sections", []):
        for entry in section.get("entries", []):
            out.append(
                {
                    "phase": section["label"],
                    "seasontype": int(section["value"]),
                    "week": int(entry["value"]),
                    "label": entry["label"],
                    "start": entry["startDate"],
                    "end": entry["endDate"],
                }
            )
    return jsonify(out)


_team_identity = None


def load_team_identity():
    global _team_identity
    if _team_identity is not None:
        return _team_identity

    raw = api_client.teams()
    sports = raw.get("sports") or [{}]
    leagues = sports[0].get("leagues") or [{}]
    items = leagues[0].get("teams") or []

    identity = {}
    for item in items:
        team = item.get("team", {})
        abbr = team.get("abbreviation", "")
        logos = team.get("logos") or []
        logo = team.get("logo") or (logos[0].get("href", "") if logos else "")
        identity[abbr] = {
            "id": team.get("id", ""),
            "abbr": abbr,
            "name": team.get("displayName", ""),
            "logo": logo,
            "color": team.get("color", ""),
            "alternateColor": team.get("alternateColor", ""),
        }

    _team_identity = identity
    return identity


@app.get("/api/teams")
def teams():
    try:
        identity = load_team_identity()
    except Exception as exc:
        return jsonify({"error": str(exc)}), 502
    return jsonify(list(identity.values()))


def fetch_winprob_payload(event_id):
    raw = api_client.summary(event_id)
    series = []
    for point in raw.get("winprobability") or []:
        home = point.get("homeWinPercentage", 0.0)
        tie = point.get("tiePercentage", 0.0)
        series.append(
            {
                "playId": point.get("playId"),
                "home": home,
                "tie": tie,
                "away": max(0.0, 1.0 - home - tie),
            }
        )

    drives = raw.get("drives") or {}
    plays = []

    previous = drives.get("previous")
    if isinstance(previous, list):
        for drive in previous:
            plays.extend(drive.get("plays") or [])
    elif isinstance(previous, dict):
        plays.extend(previous.get("plays") or [])

    current = drives.get("current")
    if isinstance(current, dict):
        plays.extend(current.get("plays") or [])

    def sequence(item):
        try:
            return int(item.get("sequenceNumber") or 0)
        except (TypeError, ValueError):
            return 0

    last_play = None
    if plays:
        play = plays[-1]
        for candidate in plays:
            if sequence(candidate) > sequence(play):
                play = candidate
        play_type = play.get("type")
        if isinstance(play_type, dict):
            play_type = play_type.get("text", "")
        clock = play.get("clock")
        if isinstance(clock, dict):
            clock = clock.get("displayValue", "")
        last_play = {
            "text": play.get("text", ""),
            "type": play_type or "",
            "yardage": play.get("statYardage", 0),
            "period": play.get("period"),
            "clock": clock,
        }

    videos = []
    for clip in raw.get("videos") or []:
        source = (clip.get("links") or {}).get("source") or {}
        mp4 = source.get("href")
        if not mp4:
            continue
        videos.append(
            {
                "id": clip.get("id"),
                "headline": clip.get("headline") or clip.get("description") or "",
                "duration": clip.get("duration"),
                "poster": clip.get("thumbnail") or "",
                "mp4": mp4,
            }
        )

    return {"series": series, "lastPlay": last_play, "videos": videos}


@app.get("/api/winprobability/<event_id>")
def winprobability(event_id):
    live = request.args.get("live", default=0, type=int) == 1
    key = ("winprob", event_id, "live" if live else "final")
    ttl = 60 if live else 3600
    stale_ttl = 300 if live else 0

    try:
        entry = winprob_cache.get(
            key,
            ttl=ttl,
            stale_ttl=stale_ttl,
            fetch=lambda: fetch_winprob_payload(event_id),
        )
    except Exception as exc:
        return jsonify({"error": str(exc)}), 502

    return cached_response(entry)


_standings_cache = {}


@app.get("/api/standings")
def standings():
    season = request.args.get("season", type=int)
    cache_key = season or "current"

    if cache_key in _standings_cache:
        return jsonify(_standings_cache[cache_key])

    try:
        raw = api_client.standings(season=season)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 502

    try:
        identity = load_team_identity()
    except Exception:
        identity = {}

    def display_stat(stats, name):
        item = stats.get(name) or {}
        return item.get("displayValue", "")

    conferences = []
    for conference in raw.get("children") or []:
        divisions = []
        for division in conference.get("children") or []:
            entries = []
            for entry in (division.get("standings") or {}).get("entries") or []:
                team = entry.get("team") or {}
                abbr = team.get("abbreviation", "")
                stats = {s.get("name"): s for s in entry.get("stats") or []}
                info = identity.get(abbr, {})
                entries.append(
                    {
                        "abbr": abbr,
                        "name": team.get("displayName", ""),
                        "record": display_stat(stats, "overall"),
                        "wins": display_stat(stats, "wins"),
                        "losses": display_stat(stats, "losses"),
                        "ties": display_stat(stats, "ties"),
                        "color": info.get("color", ""),
                        "alternateColor": info.get("alternateColor", ""),
                        "logo": info.get("logo", ""),
                    }
                )
            divisions.append(
                {
                    "name": division.get("name", ""),
                    "abbreviation": division.get("abbreviation", ""),
                    "teams": entries,
                }
            )
        conferences.append(
            {
                "name": conference.get("name", ""),
                "abbreviation": conference.get("abbreviation", ""),
                "divisions": divisions,
            }
        )

    _standings_cache[cache_key] = conferences
    return jsonify(conferences)


_last_timeouts = {}


def fetch_week_payload(week, seasontype):
    board = Scoreboard.from_raw(api_client.scoreboard(week=week, seasontype=seasontype))
    games = board.to_ticker()

    for game in games:
        situation = game.get("situation") or {}
        if (
            situation.get("homeTimeouts") is not None
            and situation.get("awayTimeouts") is not None
        ):
            _last_timeouts[game["id"]] = {
                "homeTimeouts": situation["homeTimeouts"],
                "awayTimeouts": situation["awayTimeouts"],
            }
        elif game["id"] in _last_timeouts:
            game["timeouts"] = _last_timeouts[game["id"]]

    return {
        "week": board.week,
        "season": board.season,
        "games": games,
        "byeTeams": list(board.bye_teams),
        "lastUpdated": time.time(),
    }


@app.get("/api/week")
def week():
    week = request.args.get("week", type=int)
    seasontype = request.args.get("seasontype", default=2, type=int)
    live = request.args.get("live", default=0, type=int) == 1

    if week is None:
        return jsonify({"error": "week is required"}), 400

    key = ("week", week, seasontype, "live" if live else "history")
    ttl = 10 if live else 600
    stale_ttl = 300 if live else 0

    try:
        entry = week_cache.get(
            key,
            ttl=ttl,
            stale_ttl=stale_ttl,
            fetch=lambda: fetch_week_payload(week, seasontype),
        )
    except Exception as exc:
        return jsonify({"error": str(exc)}), 502

    return cached_response(entry)


@app.get("/api/mock/status")
def mock_status():
    return jsonify({"mock": hasattr(api_client, "reset")})


@app.route("/api/mock/reset", methods=["GET", "POST"])
def mock_reset():
    reset = getattr(api_client, "reset", None)
    if reset is None:
        return jsonify({"error": "not running in mock mode"}), 404
    reset()
    _last_timeouts.clear()
    week_cache.clear()
    winprob_cache.clear()
    return jsonify({"ok": True})


if __name__ == "__main__":
    app.run(debug=True, use_reloader=False)
