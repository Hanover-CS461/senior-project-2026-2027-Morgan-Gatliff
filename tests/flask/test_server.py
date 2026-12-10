import threading
from contextlib import contextmanager

import requests
from werkzeug.serving import make_server

import flask_server
from cache import TTLCache


RAW_SCOREBOARD = {
    "season": {"year": 2026},
    "week": {"number": 6},
    "events": [
        {
            "id": "401872995",
            "name": "Seattle Seahawks at Denver Broncos",
            "date": "2026-10-16T00:15Z",
            "competitions": [
                {
                    "status": {
                        "period": 0,
                        "displayClock": "0:00",
                        "type": {
                            "state": "pre",
                            "completed": False,
                            "detail": "scheduled",
                        },
                    },
                    "competitors": [
                        {
                            "id": "7",
                            "homeAway": "home",
                            "score": "0",
                            "team": {"id": "7", "abbreviation": "DEN"},
                        },
                        {
                            "id": "26",
                            "homeAway": "away",
                            "score": "0",
                            "team": {"id": "26", "abbreviation": "SEA"},
                        },
                    ],
                }
            ],
        }
    ],
}

RAW_SUMMARY = {
    "winprobability": [
        {"homeWinPercentage": 0.6, "tiePercentage": 0.0, "playId": "p1"},
        {"homeWinPercentage": 0.7, "tiePercentage": 0.0, "playId": "p2"},
    ],
    "drives": {
        "previous": [
            {
                "plays": [
                    {
                        "sequenceNumber": 1,
                        "text": "Kneel",
                        "type": {"text": "Rush"},
                        "statYardage": 0,
                        "period": 4,
                        "clock": {"displayValue": "0:00"},
                    }
                ]
            }
        ]
    },
}


class FakeClient:
    def __init__(self):
        self.scoreboard_calls = 0
        self.summary_calls = 0

    def scoreboard(self, week=None, seasontype=None):
        self.scoreboard_calls += 1
        return RAW_SCOREBOARD

    def summary(self, event_id):
        self.summary_calls += 1
        return RAW_SUMMARY


def _session():
    session = requests.Session()
    session.trust_env = False
    return session


@contextmanager
def serve(monkeypatch):
    client = FakeClient()
    monkeypatch.setattr(flask_server, "api_client", client)
    monkeypatch.setattr(flask_server, "week_cache", TTLCache())
    monkeypatch.setattr(flask_server, "winprob_cache", TTLCache())

    server = make_server("127.0.0.1", 0, flask_server.app, threaded=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}", client
    finally:
        server.shutdown()
        thread.join(timeout=5)


def test_week_returns_games(monkeypatch):
    with serve(monkeypatch) as (base, client):
        response = _session().get(
            f"{base}/api/week?week=6&seasontype=2&live=1", timeout=5
        )

    assert response.status_code == 200
    body = response.json()
    assert body["week"] == 6
    assert len(body["games"]) == 1
    assert client.scoreboard_calls == 1


def test_week_is_cached(monkeypatch):
    with serve(monkeypatch) as (base, client):
        session = _session()
        first = session.get(
            f"{base}/api/week?week=6&seasontype=2&live=1", timeout=5
        )
        second = session.get(
            f"{base}/api/week?week=6&seasontype=2&live=1", timeout=5
        )

    assert first.status_code == 200
    assert second.status_code == 200
    assert client.scoreboard_calls == 1


def test_week_etag_returns_304(monkeypatch):
    with serve(monkeypatch) as (base, client):
        session = _session()
        first = session.get(
            f"{base}/api/week?week=6&seasontype=2&live=1", timeout=5
        )
        etag = first.headers["ETag"]
        second = session.get(
            f"{base}/api/week?week=6&seasontype=2&live=1",
            headers={"If-None-Match": etag},
            timeout=5,
        )

    assert second.status_code == 304
    assert client.scoreboard_calls == 1


def test_week_requires_week(monkeypatch):
    with serve(monkeypatch) as (base, _):
        response = _session().get(f"{base}/api/week", timeout=5)

    assert response.status_code == 400


def test_winprobability_is_cached(monkeypatch):
    with serve(monkeypatch) as (base, client):
        session = _session()
        first = session.get(
            f"{base}/api/winprobability/401872995?live=1", timeout=5
        )
        second = session.get(
            f"{base}/api/winprobability/401872995?live=1", timeout=5
        )

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["series"]
    assert client.summary_calls == 1


def test_winprobability_etag_returns_304(monkeypatch):
    with serve(monkeypatch) as (base, _):
        session = _session()
        first = session.get(
            f"{base}/api/winprobability/401872995?live=1", timeout=5
        )
        etag = first.headers["ETag"]
        second = session.get(
            f"{base}/api/winprobability/401872995?live=1",
            headers={"If-None-Match": etag},
            timeout=5,
        )

    assert second.status_code == 304
