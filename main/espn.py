import requests
from dataclasses import dataclass
from typing import Optional

url = "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?week=6&seasontype=2"

class EspnClient:
    BASE = "https://site.api.espn.com/apis/site/v2/sports/football/nfl"
    CORE_BASE = "https://sports.core.api.espn.com/v2/sports/football/leagues/nfl"
    WEB_BASE = "https://site.web.api.espn.com/apis/v2/sports/football/nfl"
    def __init__(self, base=None) -> None:
        self._session = requests.Session()
        self.base = base or self.BASE
    
    def calendar(self) -> dict:
        r = self._session.get(f"{self.CORE_BASE}/calendar/ondays", timeout=10)
        r.raise_for_status()
        return r.json()

    def teams(self) -> dict:
        r = self._session.get(f"{self.base}/teams", timeout=10)
        r.raise_for_status()
        return r.json()

    def summary(self, event_id: str) -> dict:
        r = self._session.get(
            f"{self.base}/summary", params={"event": event_id}, timeout=10
        )
        r.raise_for_status()
        return r.json()

    def standings(self, season=None) -> dict:
        params = {
            "region": "us",
            "lang": "en",
            "contentorigin": "espn",
            "type": "0",
            "level": "3",
            "sort": "playoffseed:asc",
        }
        if season is not None:
            params["season"] = season

        r = self._session.get(
            f"{self.WEB_BASE}/standings", params=params, timeout=15
        )
        r.raise_for_status()
        return r.json()

    def scoreboard(self, week=None, seasontype=None) -> dict:
        params = {}
        if week: params["week"] = week
        if seasontype: params["seasontype"] = seasontype

        r = self._session.get(f"{self.base}/scoreboard", params=params, timeout=10)

        r.raise_for_status()
        return r.json()


@dataclass(frozen=True)
class GameStatus:
    state: str
    period: int
    display_clock: str
    completed: bool
    detail: str

    @classmethod
    def from_raw(cls, raw: dict) -> "GameStatus":
        t = raw.get("type", {})
        return cls(
            state = t.get("state", "pre"),
            period = raw.get("period", 0),
            display_clock = raw.get("displayClock", "0:00"),
            completed = t.get("completed", False),
            detail = t.get("detail", "")
        )

    @property
    def is_live(self) -> bool:
        return self.state == "in"
    
    @property
    def is_final(self) -> bool:
        return self.state == "post"
    
    @property
    def label(self) -> str:
        if self.is_live: return self.detail
        if self.is_final: return "Final"
        return self.detail
    
    def to_dict(self):
        return {
            "state": self.state,
            "clock": self.display_clock,
            "label": self.label
        }

@dataclass(frozen=True)
class Play:
    id: str
    text: str
    play_type: str
    yardage: int
    team_id: str

    @classmethod
    def from_raw(cls, raw: dict) -> "Play":
        return cls(
            id = raw.get("id", ""),
            text = raw.get("text", ""),
            play_type = raw.get("type", {}).get("text", ""),
            yardage = raw.get("statYardage", 0),
            team_id = raw.get("team", {}).get("id", "")
        )

    def to_dict(self):
        return {
            "id": self.id,
            "text": self.text,
            "type": self.play_type,
            "yardage": self.yardage,
            "teamId": self.team_id
        }

@dataclass(frozen=True)
class Situation:
    possession: str
    down: int
    distance: int
    yard_line: int
    is_red_zone: bool
    possession_text: str
    home_timeouts: int
    away_timeouts: int
    last_play: Optional[Play] = None

    @classmethod
    def from_raw(cls, raw: dict) -> "Situation":
        lp = raw.get("lastPlay")
        return cls(
            possession = raw.get("possession", ""),
            down = raw.get("down", 0),
            distance = raw.get("distance", 0),
            yard_line = raw.get("yardLine", 0),
            is_red_zone = raw.get("isRedZone", False),
            possession_text = raw.get("possessionText", ""),
            home_timeouts = raw.get("homeTimeouts", 0),
            away_timeouts = raw.get("awayTimeouts", 0),
            last_play = Play.from_raw(lp) if lp else None,
        )
    
    def to_dict(self):
        return {
            "possession": self.possession,
            "down": self.down,
            "distance": self.distance,
            "yardLine": self.yard_line,
            "isRedZone": self.is_red_zone,
            "possessionText": self.possession_text,
            "homeTimeouts": self.home_timeouts,
            "awayTimeouts": self.away_timeouts,
            "lastPlay": self.last_play.to_dict() if self.last_play else None,
        }

@dataclass(frozen=True)
class Leader:
    athlete_id: int
    name: str
    display_value: str
    headshot: str = ""
    position: str = ""
    jersey: str = ""

    @classmethod
    def from_raw(cls, raw:dict) -> "Leader":
        a = raw.get("athlete", {})
        headshot = a.get("headshot", "")
        if isinstance(headshot, dict):
            headshot = headshot.get("href", "")
        return cls(
            athlete_id = a.get("id", ""),
            name = a.get("fullName", "") or a.get("displayName", ""),
            display_value = raw.get("displayValue", ""),
            headshot = headshot,
            position = a.get("position", {}).get("abbreviation", ""),
            jersey = a.get("jersey", "")
        )

    def to_dict(self):
        return {
            "id": self.athlete_id,
            "name": self.name,
            "value": self.display_value,
            "headshot": self.headshot,
            "position": self.position,
            "jersey": self.jersey
        }

@dataclass(frozen=True)
class LeaderCategory:
    name: str
    leaders: tuple

    @classmethod
    def from_raw(cls, raw: dict) -> "LeaderCategory":
        return cls(
            name=raw.get("name", ""),
            leaders = tuple(Leader.from_raw(l) for l in raw.get("leaders", [])),
        )
    
    def to_dict(self):
        top = self.leaders[0] if self.leaders else None
        return {
            "category": self.name,
            "player": top.name if top else None,
            "value": top.display_value if top else None,
            "headshot": top.headshot if top else None,
            "position": top.position if top else None,
            "jersey": top.jersey if top else None
        }

@dataclass(frozen=True)
class Team:
    id: int
    abbr: str
    name: str
    score: str
    home_away: str
    record: str
    winner: bool
    logo: str = ""
    color: str = ""
    alt_color: str = ""

    @classmethod
    def from_raw(cls, raw: dict) -> "Team":
        t = raw.get("team", {})
        recs = raw.get("records", [])
        overall = next(
            (r.get("summary", "") for r in recs if r.get("name") == "overall"),
            recs[0]["summary"] if recs else ""
        )
        return cls(
            id = raw.get("id", ""),
            abbr = t.get("abbreviation", ""),
            name = t.get("displayName", ""),
            score = raw.get("score", "0"),
            home_away = raw.get("homeAway", ""),
            record = overall,
            winner = raw.get("winner", False),
            logo = t.get("logo", ""),
            color = t.get("color", ""),
            alt_color = t.get("alternateColor", "")
        )

    def to_dict(self):
        return {
            "id": self.id,
            "abbr": self.abbr,
            "name": self.name,
            "score": self.score,
            "homeAway": self.home_away,
            "record": self.record,
            "winner": self.winner,
            "logo": self.logo,
            "color": self.color,
            "alternateColor": self.alt_color
        }

@dataclass(frozen=True)
class Game:
    id: str
    name: str
    date: str
    status: GameStatus
    teams: tuple
    situation: Optional[Situation]
    leaders: tuple

    @classmethod
    def from_raw(cls, raw: dict) -> "Game":
        comp = raw["competitions"][0]
        sit = comp.get("situation")
        return cls(
            id = raw.get("id", ""),
            name = raw.get("name", ""),
            date = raw.get("date", ""),
            status = GameStatus.from_raw(comp["status"]),
            teams = tuple(Team.from_raw(c) for c in comp.get("competitors", [])),
            situation = Situation.from_raw(sit) if sit else None,
            leaders = tuple(LeaderCategory.from_raw(c) for c in comp.get("leaders", []))
        )
    
    def team_by_id(self, team_id: str) -> Optional[Team]:
        return next((t for t in self.teams if t.id == team_id), None)
    
    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "date": self.date,
            "status": self.status.to_dict(),
            "teams": [t.to_dict() for t in self.teams],
            "situation": self.situation.to_dict() if self.situation else None,
            "leaders": [c.to_dict() for c in self.leaders],
        }

@dataclass(frozen=True)
class Scoreboard:
    games: tuple
    week: Optional[int]
    season: Optional[int]
    bye_teams: tuple = ()

    @classmethod
    def from_raw(cls, raw: dict) -> "Scoreboard":
        week = raw.get("week", {})
        return cls(
            games = tuple(Game.from_raw(e) for e in raw.get("events", [])),
            week = week.get("number"),
            season = raw.get("season", {}).get("year"),
            bye_teams = tuple(team.get("abbreviation", "") for team in week.get("teamsOnBye", []))
        )
    
    def game_for_team(self, team_id: str) -> Optional[Game]:
        for g in self.games:
            if g.team_by_id(team_id):
                return g
        return None

    def live_games(self):
        return [g for g in self.games if g.status.is_live]
    
    def to_ticker(self):
        return [g.to_dict() for g in self.games]
    
