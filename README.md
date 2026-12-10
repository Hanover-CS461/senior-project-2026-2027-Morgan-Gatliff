# Live NFL Football Display

One-line description: a live, passive NFL scoreboard for one favorite team.

## Features
- Featured-game scoreboard (score, quarter, clock)
- Football field graphic with ball position, down & distance
- Win-probability readout for each team
- Top player stats (passing / rushing / receiving yards)
- Ticker of all other games with live scores
- Pick a favorite team; data auto-updates

## Architecture
- `frontend/` — React + Vite display; calls the API at relative `/api/*`
- `main/` — Flask server that fetches/parses ESPN's public API
- No database: live data from ESPN, in-memory TTL cache in the backend,
  favorite team stored in the browser's localStorage

## Requirements
- Python 3.12+
- Node.js 22+

## Run it

### Backend
    pip install -r requirements.txt
    python main/flask_server.py
    # serves at http://127.0.0.1:5000

### Frontend
    cd frontend
    npm install
    npm run dev
    # opens Vite dev server; /api is proxied to :5000

## Tests
    cd frontend && npm test          # Vitest + React Testing Library
    python -m pytest -m "not network"   # backend tests

## Continuous Integration
`.github/workflows/ci.yml` runs on every push/PR:
frontend — format check (Prettier), lint (ESLint), tests, build;
backend — format check (Ruff), tests (pytest).
`.github/workflows/deploy.yml` publishes the project docs to GitHub Pages.
