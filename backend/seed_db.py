import json
import re
from database import engine, SessionLocal
from models import Base, Character, Team, MediaReference

Base.metadata.create_all(bind=engine)

CURATED_DATA = {
    "Iron Man": {
        "story_tldr": "Billionaire genius Tony Stark builds a powered armor suit to escape captivity, then uses his tech to protect the world as an Avenger.",
        "story_deep_dive": "After a shrapnel injury forces him to build a miniature arc reactor in his chest, Tony transforms Stark Industries from a weapons manufacturer into a force for good.",
        "references": [
            ("movie", "Iron Man", 2008, "The definitive origin story that kicked off the MCU."),
            ("comic", "Extremis (Iron Man #1-6)", 2005, "Modernizes Tony's origin and upgrades the armor."),
        ],
    },
    "Spider-Man": {
        "story_tldr": "Bitten by a radioactive spider, teenager Peter Parker learns that with great power there must also come great responsibility.",
        "story_deep_dive": "Balancing high school/college, rent, and saving New York City, Peter is Marvel's most relatable hero—and frequently crosses paths with the Avengers and Fantastic Four.",
        "references": [
            ("movie", "Spider-Man: Homecoming", 2017, "Great modern, street-level intro to Peter Parker."),
            ("comic", "Ultimate Spider-Man Vol. 1", 2000, "Best beginner-friendly retelling of his origin."),
        ],
    },
    "Wolverine": {
        "story_tldr": "A mutant with a healing factor, razor-sharp claws, and an adamantium skeleton trying to outrun a violent past.",
        "story_deep_dive": "Subjected to the Weapon X program, Logan has lived for over a century before finding a home with the X-Men—and occasionally the Avengers.",
        "references": [
            ("movie", "Logan", 2017, "A gritty, emotional send-off that showcases the character's depth."),
            ("comic", "Weapon X", 1991, "Classic dark story of how he got his adamantium skeleton."),
        ],
    },
    "Captain America": {
        "story_tldr": "A frail kid from Brooklyn receives the Super Soldier Serum in WWII, gets frozen in ice, and wakes up to lead the Avengers.",
        "story_deep_dive": "Steve Rogers represents unwavering moral integrity, fighting both Hydra and modern political corruption with his iconic vibranium shield.",
        "references": [
            ("movie", "Captain America: The Winter Soldier", 2014, "Arguably the best thriller in the MCU."),
            ("comic", "The Winter Soldier (Cap #1-14)", 2005, "Brings Bucky back and reshapes Cap's modern era."),
        ],
    },
}

def parse_teams(raw_affiliation: str) -> list[str]:
    if not raw_affiliation or raw_affiliation.strip() in ("-", "None"):
        return []
    parts = re.split(r"[,;]", raw_affiliation)
    teams = []
    for p in parts:
        cleaned = re.sub(r"\(.*?\)", "", p).strip()
        if 2 < len(cleaned) <= 35 and not cleaned.lower().startswith("formerly"):
            teams.append(cleaned)
    return list(dict.fromkeys(teams))[:5]

def main():
    db = SessionLocal()
    with open("marvel_raw.json", "r", encoding="utf-8") as f:
        heroes = json.load(f)

    team_cache = {t.name: t for t in db.query(Team).all()}
    added = 0

    for h in heroes:
        ext_id = h.get("id")
        if db.query(Character).filter_by(external_id=ext_id).first():
            continue

        bio = h.get("biography", {})
        stats = h.get("powerstats", {})
        images = h.get("images", {})
        name = h.get("name", "Unknown")

        curated = CURATED_DATA.get(name, {})

        char = Character(
            external_id=ext_id,
            name=name,
            full_name=bio.get("fullName") or name,
            image_url=images.get("md") or images.get("sm"),
            alignment=bio.get("alignment", "neutral"),
            first_appearance=bio.get("firstAppearance") or "Unknown",
            intelligence=stats.get("intelligence") or 0,
            strength=stats.get("strength") or 0,
            speed=stats.get("speed") or 0,
            power=stats.get("power") or 0,
            story_tldr=curated.get("story_tldr"),
            story_deep_dive=curated.get("story_deep_dive"),
        )

        raw_affil = h.get("connections", {}).get("groupAffiliation", "")
        for t_name in parse_teams(raw_affil):
            if t_name not in team_cache:
                team_obj = Team(name=t_name)
                db.add(team_obj)
                db.flush()
                team_cache[t_name] = team_obj
            char.teams.append(team_cache[t_name])

        for m_type, title, year, why in curated.get("references", []):
            char.references.append(
                MediaReference(
                    media_type=m_type,
                    title=title,
                    year=year,
                    why_read_or_watch=why,
                )
            )

        db.add(char)
        added += 1

    db.commit()
    db.close()
    print(f"Seeded {added} Marvel characters and {len(team_cache)} teams into marvel.db!")

if __name__ == "__main__":
    main()
