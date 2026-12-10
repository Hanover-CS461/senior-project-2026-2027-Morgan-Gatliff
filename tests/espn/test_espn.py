"""
Tests for the ESPN model layer.
Run:  pytest -v test_models.py
Deps: pip install pytest
"""

from unittest.mock import Mock, patch

import pytest
from espn import (
    EspnClient,
    Game,
    GameStatus,
    Leader,
    LeaderCategory,
    Play,
    Scoreboard,
    Situation,
    Team,
)


# ============================================================
# Fixtures — raw JSON shaped exactly like the API returns
# ============================================================
@pytest.fixture
def status_pre():
    return {
        "clock": 0.0,
        "displayClock": "0:00",
        "period": 0,
        "type": {
            "state": "pre",
            "completed": False,
            "detail": "Thu, October 22nd at 8:15 PM EDT",
        },
    }


@pytest.fixture
def status_live():
    return {
        "clock": 191.0,
        "displayClock": "3:11",
        "period": 1,
        "type": {"state": "in", "completed": False, "detail": "3:11 - 1st Quarter"},
    }


@pytest.fixture
def status_final():
    return {
        "clock": 0.0,
        "displayClock": "0:00",
        "period": 5,
        "type": {"state": "post", "completed": True, "detail": "Final/OT"},
    }


@pytest.fixture
def situation_raw():
    return {
        "down": 2,
        "distance": 8,
        "yardLine": 60,
        "possessionText": "SEA 40",
        "isRedZone": False,
        "possession": "7",
        "homeTimeouts": 3,
        "awayTimeouts": 2,
    }


@pytest.fixture
def leader_raw():
    return {
        "displayValue": "27/51, 278 YDS, 2 INT",
        "value": 278.0,
        "athlete": {"id": "3912547", "fullName": "Sam Darnold"},
        "team": {"id": "26"},
    }


@pytest.fixture
def leader_cat_raw():
    return {
        "name": "passingYards",
        "leaders": [
            {
                "displayValue": "27/51, 278 YDS, 2 INT",
                "value": 278.0,
                "athlete": {"id": "3912547", "fullName": "Sam Darnold"},
            }
        ],
    }


@pytest.fixture
def team_raw():
    return {
        "id": "7",
        "homeAway": "home",
        "score": "17",
        "winner": True,
        "team": {"abbreviation": "DEN", "displayName": "Denver Broncos"},
        "records": [{"name": "overall", "summary": "4-2"}],
    }


@pytest.fixture
def event_raw(status_final, team_raw, leader_cat_raw):
    away = {
        "id": "26",
        "homeAway": "away",
        "score": "14",
        "winner": False,
        "team": {"abbreviation": "SEA", "displayName": "Seattle Seahawks"},
        "records": [{"name": "overall", "summary": "3-3"}],
    }
    return {
        "id": "401872995",
        "name": "Seattle Seahawks at Denver Broncos",
        "date": "2026-10-16T00:15Z",
        "competitions": [
            {
                "id": "401872995",
                "status": status_final,
                "competitors": [team_raw, away],
                "leaders": [leader_cat_raw],
            }
        ],
    }


@pytest.fixture
def scoreboard_raw(event_raw):
    return {
        "season": {"type": 2, "year": 2026},
        "week": {"number": 6},
        "events": [event_raw],
    }


# ============================================================
# GameStatus
# ============================================================
class TestGameStatus:
    def test_pre(self, status_pre):
        s = GameStatus.from_raw(status_pre)
        assert s.state == "pre"
        assert s.is_live is False and s.is_final is False
        assert s.display_clock == "0:00" and s.period == 0

    def test_live(self, status_live):
        s = GameStatus.from_raw(status_live)
        assert s.is_live is True
        assert s.display_clock == "3:11" and s.period == 1
        assert s.label == "3:11 - 1st Quarter"

    def test_final(self, status_final):
        s = GameStatus.from_raw(status_final)
        assert s.is_final is True and s.completed is True

    def test_missing_type_defaults(self):
        s = GameStatus.from_raw({})
        assert s.state == "pre" and s.period == 0 and s.display_clock == "0:00"


# ============================================================
# Situation
# ============================================================
class TestSituation:
    def test_parse(self, situation_raw):
        s = Situation.from_raw(situation_raw)
        assert s.possession == "7" and s.down == 2 and s.distance == 8
        assert s.yard_line == 60 and s.possession_text == "SEA 40"
        assert s.is_red_zone is False

    def test_absent_returns_none(self, event_raw):
        assert Game.from_raw(event_raw).situation is None


# ============================================================
# Leader / LeaderCategory
# ============================================================
class TestLeader:
    def test_parse(self, leader_raw):
        l = Leader.from_raw(leader_raw)
        assert l.athlete_id == "3912547"
        assert l.name == "Sam Darnold"
        assert l.display_value == "27/51, 278 YDS, 2 INT"

    def test_missing_athlete(self):
        l = Leader.from_raw({"displayValue": "5 YDS"})
        assert l.athlete_id == "" and l.name == "" and l.display_value == "5 YDS"


class TestLeaderCategory:
    def test_parse(self, leader_cat_raw):
        c = LeaderCategory.from_raw(leader_cat_raw)
        assert c.name == "passingYards"
        assert c.leaders[0].name == "Sam Darnold"

    def test_picks_top_of_many(self):
        raw = {
            "name": "rushingYards",
            "leaders": [
                {"displayValue": "17 CAR", "athlete": {"id": "1", "fullName": "Top"}},
                {"displayValue": "6 CAR", "athlete": {"id": "2", "fullName": "Second"}},
            ],
        }
        assert LeaderCategory.from_raw(raw).leaders[0].name == "Top"

    def test_empty(self):
        d = LeaderCategory.from_raw({"name": "sacks", "leaders": []}).to_dict()
        assert d["player"] is None and d["value"] is None


# ============================================================
# Team
# ============================================================
class TestTeam:
    def test_parse(self, team_raw):
        t = Team.from_raw(team_raw)
        assert t.id == "7" and t.abbr == "DEN" and t.name == "Denver Broncos"
        assert t.score == "17" and t.home_away == "home" and t.record == "4-2"

    def test_defaults(self):
        t = Team.from_raw({"id": "1", "team": {"abbreviation": "X"}})
        assert t.record == "" and t.score == "0"


@pytest.fixture
def play_raw():
    return {
        "id": "401872995754",
        "text": "(Shotgun) J.Dobbins right guard to SEA 40 for 2 yards.",
        "type": {"text": "Rush", "abbreviation": "RUSH"},
        "statYardage": 2,
        "team": {"id": "7"},
    }


class TestPlay:
    def test_parse(self, play_raw):
        p = Play.from_raw(play_raw)
        assert p.id == "401872995754"
        assert p.play_type == "Rush"
        assert p.yardage == 2
        assert p.team_id == "7"
        assert "Dobbins" in p.text

    def test_to_dict(self, play_raw):
        d = Play.from_raw(play_raw).to_dict()
        assert d["type"] == "Rush"
        assert d["teamId"] == "7"

    def test_situation_with_last_play(self, situation_raw, play_raw):
        s = Situation.from_raw(dict(situation_raw, lastPlay=play_raw))
        assert s.last_play is not None
        assert s.last_play.play_type == "Rush"

    def test_situation_without_last_play(self, situation_raw):
        assert Situation.from_raw(situation_raw).last_play is None


# ============================================================
# Game
# ============================================================
class TestGame:
    def test_parse(self, event_raw):
        g = Game.from_raw(event_raw)
        assert g.id == "401872995"
        assert g.status.is_final is True
        assert [t.abbr for t in g.teams] == ["DEN", "SEA"]
        assert g.situation is None  # no situation in fixture
        assert len(g.leaders) == 1

    def test_team_by_id(self, event_raw):
        g = Game.from_raw(event_raw)
        assert g.team_by_id("7").abbr == "DEN"
        assert g.team_by_id("999") is None


# ============================================================
# Scoreboard
# ============================================================
class TestScoreboard:
    def test_parse(self, scoreboard_raw):
        b = Scoreboard.from_raw(scoreboard_raw)
        assert b.week == 6 and b.season == 2026 and len(b.games) == 1

    def test_game_for_team(self, scoreboard_raw):
        b = Scoreboard.from_raw(scoreboard_raw)
        assert b.game_for_team("7").name == "Seattle Seahawks at Denver Broncos"
        assert b.game_for_team("99") is None

    def test_live_games_empty_when_all_final(self, scoreboard_raw):
        assert Scoreboard.from_raw(scoreboard_raw).live_games() == []

    def test_empty_response(self):
        b = Scoreboard.from_raw({})
        assert b.games == () and b.week is None and b.season is None


# ============================================================
# EspnClient (mocked — no network)
# ============================================================
class TestEspnClient:
    def test_builds_url_and_params(self):
        client = EspnClient()
        fake = Mock()
        fake.json.return_value = {"events": []}
        with patch.object(client._session, "get", return_value=fake) as m:
            result = client.scoreboard(week=6, seasontype=2)
        args, kwargs = m.call_args
        assert (
            args[0]
            == "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard"
        )
        assert kwargs["params"] == {"week": 6, "seasontype": 2}
        assert result == {"events": []}

    def test_no_params_sends_empty(self):
        client = EspnClient()
        fake = Mock()
        fake.json.return_value = {}
        with patch.object(client._session, "get", return_value=fake) as m:
            client.scoreboard()
        assert m.call_args.kwargs["params"] == {}


# ============================================================
# Optional live smoke test:  pytest -v -m network
# ============================================================
@pytest.mark.network
def test_live_smoke():
    raw = EspnClient().scoreboard()
    assert "events" in raw
    assert isinstance(Scoreboard.from_raw(raw).games, tuple)
