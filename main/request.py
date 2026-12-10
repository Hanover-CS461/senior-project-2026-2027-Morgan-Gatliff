import argparse
import time

from espn import EspnClient, Scoreboard

TEAM_IDS = {
    "1": "Atlanta Falcons",
    "2": "Buffalo Bills",
    "3": "Chicago Bears",
    "4": "Cincinnati Bengals",
    "5": "Cleveland Browns",
    "6": "Dallas Cowboys",
    "7": "Denver Broncos",
    "8": "Detroit Lions",
    "9": "Green Bay Packers",
    "10": "Tennessee Titans",
    "11": "Indianapolis Colts",
    "12": "Kansas City Chiefs",
    "13": "Las Vegas Raiders",
    "14": "Los Angeles Rams",
    "15": "Miami Dolphins",
    "16": "Minnesota Vikings",
    "17": "New England Patriots",
    "18": "New Orleans Saints",
    "19": "New York Giants",
    "20": "New York Jets",
    "21": "Philadelphia Eagles",
    "22": "Arizona Cardinals",
    "23": "Pittsburgh Steelers",
    "24": "Los Angeles Chargers",
    "25": "San Francisco 49ers",
    "26": "Seattle Seahawks",
    "27": "Tampa Bay Buccaneers",
    "28": "Washington Commanders",
    "29": "Carolina Panthers",
    "30": "Jacksonville Jaguars",
    "33": "Baltimore Ravens",
    "34": "Houston Texans",
}

def summarize(game) -> str:
    out = [game.name, game.status.label]
    for t in game.teams:
        out.append(f" {t.home_away:>4} {t.abbr:<4} {t.score:>3} ({t.record})")

    if game.situation:
        s = game.situation
        out.append(f"ball: {s.possession_text} {s.down} & {s.distance}")
    
    for cat in game.leaders:
        top = cat.leaders[0] if cat.leaders else None
        if top:
            out.append(f"{cat.name}: {top.name} - {top.display_value}")

    return "\n".join(out)

def show(team_id: str) -> None:
    client = EspnClient()
    board = Scoreboard.from_raw(client.scoreboard())
    game = board.game_for_team(str(team_id))

    if game is None:
        print(f"No game found for team {team_id}.")
        return
    
    print(f"Week {board.week}, {board.season}")
    print(summarize(game))

def main() -> None:
    parser = argparse.ArgumentParser(description="Show an NFL team's game.")
    parser.add_argument("--team", default="9", help="ESPN team id (default 7 = DEN)")
    parser.add_argument("--watch", action="store_true", help="refresh every 30s")
    args = parser.parse_args()

    if args.watch:
        while True:
            show(args.team)
            print("-" * 40)
            time.sleep(30)
    else:
        show(args.team)


if __name__ == "__main__":
    main()