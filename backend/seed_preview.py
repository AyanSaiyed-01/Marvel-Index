import json
import urllib.request

URL = "https://akabab.github.io/superhero-api/api/all.json"

def main():
    print("Fetching character catalog...")
    with urllib.request.urlopen(URL) as response:
        all_heroes = json.loads(response.read().decode())

    marvel_heroes = [
        h for h in all_heroes
        if (h.get("biography", {}).get("publisher") or "").strip().lower() == "marvel comics"
    ]

    print(f"Found {len(marvel_heroes)} Marvel characters!")

    with open("marvel_raw.json", "w", encoding="utf-8") as f:
        json.dump(marvel_heroes, f, indent=2)

    for hero in marvel_heroes[:5]:
        teams = hero.get("connections", {}).get("groupAffiliation", "None")
        print(f"- {hero['name']} ({hero['biography'].get('fullName')}) | Teams: {teams}")

if __name__ == "__main__":
    main()
