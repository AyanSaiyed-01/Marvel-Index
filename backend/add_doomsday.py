from database import SessionLocal
from models import Character, MediaReference

MOVIE_TITLE = "Avengers: Doomsday"
MOVIE_YEAR = 2026

# Characters to link (script matches whatever exists in your marvel.db)
DOOMSDAY_CAST = {
    "Doctor Doom": "Central antagonist — Victor von Doom takes center stage in the Multiverse Saga.",
    "Thor": "Returning Avenger facing a multiverse-level threat.",
    "Captain America": "Leads the new era of Earth's Mightiest Heroes against Doom.",
    "Spider-Man": "Street-level hero pulled into the multiversal showdown.",
    "Black Panther": "Wakanda's defender joins the alliance against Doom.",
    "Loki": "Key multiversal figure tied to the fate of the timelines.",
    "Ant-Man": "Brings quantum realm experience to the Avengers roster.",
    "Wolverine": "Mutant crossover icon entering the Doomsday conflict.",
    "Professor X": "Leads the X-Men side of the multiverse crossover.",
    "Magneto": "Master of magnetism caught in the battle for survival.",
    "Cyclops": "X-Men field leader stepping into the multiverse event.",
    "Mystique": "Shapeshifter navigating the shifting alliances of the event.",
    "Gambit": "Joins the mutant roster in the crossover.",
    "Nightcrawler": "Teleporter supporting the X-Men team-up.",
    "Mister Fantastic": "Reed Richards brings his intellect and rivalry with Doctor Doom.",
    "Invisible Woman": "Core member of the Fantastic Four facing Doom.",
    "Human Torch": "Brings firepower to the Fantastic Four's fight.",
    "Thing": "Heavy hitter of the Fantastic Four.",
    "Shang-Chi": "Brings the Ten Rings into the Avengers crossover.",
    "Bucky Barnes": "Thunderbolts* / Winter Soldier veteran joining the fight.",
    "Winter Soldier": "Thunderbolts* veteran joining the fight.",
    "Yelena Belova": "Key operative from the Thunderbolts* roster.",
    "Sentry": "One of the most powerful wild cards in the lineup.",
}

def main():
    db = SessionLocal()
    linked = []

    for name, note in DOOMSDAY_CAST.items():
        char = db.query(Character).filter(Character.name.ilike(name)).first()
        if not char:
            continue

        exists = (
            db.query(MediaReference)
            .filter(
                MediaReference.character_id == char.id,
                MediaReference.title == MOVIE_TITLE,
            )
            .first()
        )
        if exists:
            continue

        char.references.append(
            MediaReference(
                media_type="movie",
                title=MOVIE_TITLE,
                year=MOVIE_YEAR,
                why_read_or_watch=note,
            )
        )
        linked.append(char.name)

    db.commit()
    db.close()

    print(f"Added '{MOVIE_TITLE} ({MOVIE_YEAR})' to {len(linked)} characters:")
    for n in linked:
        print(f"  - {n}")

if __name__ == "__main__":
    main()
