import json
import threading
from contextlib import contextmanager

import pytest
import requests
from werkzeug.serving import make_server
from werkzeug.wrappers import Request, Response

from espn import EspnClient, Scoreboard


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

SCOREBOARD_PATH = "/apis/site/v2/sports/football/nfl/scoreboard"


class FakeEspn:
    def __init__(self, payload=None, status=200):
        self.payload = RAW_SCOREBOARD if payload is None else payload
        self.status = status
        self.requests = []

    def __call__(self, environ, start_response):
        request = Request(environ)
        self.requests.append(
            {"path": request.path, "args": request.args.to_dict()}
        )
        response = Response(
            json.dumps(self.payload),
            status=self.status,
            mimetype="application/json",
        )
        return response(environ, start_response)


@contextmanager
def espn_server(app):
    server = make_server("127.0.0.1", 0, app, threaded=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        thread.join(timeout=5)


def _client(url):
    client = EspnClient(base=f"{url}/apis/site/v2/sports/football/nfl")
    client._session.trust_env = False
    return client


def test_scoreboard_requests_the_expected_path():
    fake = FakeEspn()
    with espn_server(fake) as url:
        _client(url).scoreboard()

    assert fake.requests[-1]["path"] == SCOREBOARD_PATH


def test_scoreboard_forwards_week_and_seasontype():
    fake = FakeEspn()
    with espn_server(fake) as url:
        _client(url).scoreboard(week=6, seasontype=2)

    assert fake.requests[-1]["args"] == {"week": "6", "seasontype": "2"}


def test_scoreboard_without_params_sends_none():
    fake = FakeEspn()
    with espn_server(fake) as url:
        _client(url).scoreboard()

    assert fake.requests[-1]["args"] == {}


def test_scoreboard_response_parses_into_model():
    fake = FakeEspn()
    with espn_server(fake) as url:
        board = Scoreboard.from_raw(_client(url).scoreboard())

    assert board.week == 6
    assert board.season == 2026
    assert [game.id for game in board.games] == ["401872995"]


def test_scoreboard_raises_on_http_error():
    fake = FakeEspn(status=500)
    with espn_server(fake) as url:
        with pytest.raises(requests.HTTPError):
            _client(url).scoreboard()
