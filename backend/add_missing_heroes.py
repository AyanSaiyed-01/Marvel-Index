from database import SessionLocal
from models import Character, Team, MediaReference

def get_or_create_team(db, name):
    t = db.query(Team).filter(Team.name.ilike(name)).first()
    if not t:
        t = Team(name=name)
        db.add(t)
        db.flush()
    return t

CUSTOM_CHARACTERS = [
    {
        "name": "Jeff the Land Shark",
        "full_name": "Jeffrey",
        "alignment": "good",
        "intelligence": 55,
        "strength": 45,
        "speed": 65,
        "power": 50,
        "first_appearance": "West Coast Avengers #6 (2018)",
        "image_url": "",
        "story_tldr": "Jeff the Land Shark is a fan-favorite baby land shark adopted by Gwenpool, Kate Bishop, and Deadpool who fights alongside the West Coast Avengers.",
        "story_deep_dive": "Created by M.O.D.O.K. during a bizarre experiment, Jeff quickly charmed the heroes of the West Coast Avengers and became their mascot and loyal companion. Despite being a small land shark with legs, he regularly joins high-stakes battles, teams up with Deadpool and Kate Bishop, and headlines his own slice-of-life comic series 'It's Jeff!'.",
        "teams": ["West Coast Avengers", "Avengers"],
        "references": [
            ("comic", "It's Jeff!", 2021, "Charming, hilarious solo series following Jeff's everyday adventures."),
            ("comic", "West Coast Avengers (Kelly Thompson)", 2018, "Where Jeff first debuted and won over Marvel fans."),
        ],
    },
    {
        "name": "Devil Dinosaur",
        "full_name": "Devil Dinosaur",
        "alignment": "good",
        "intelligence": 35,
        "strength": 95,
        "speed": 60,
        "power": 75,
        "first_appearance": "Devil Dinosaur #1 (1978)",
        "image_url": "",
        "story_tldr": "Devil Dinosaur is a towering, bright-red Tyrannosaurus rex from Dinosaur World who now protects New York's Lower East Side alongside Moon Girl.",
        "story_deep_dive": "Originally partnered with Moon-Boy on a prehistoric Earth-78411, Devil Dinosaur was eventually pulled into the main Marvel Universe where he bonded with child genius Lunella Lafayette (Moon Girl). Together they form one of Marvel's most iconic brains-and-brawn duos, defending the city from villains and cosmic threats.",
        "teams": ["Avengers", "S.H.I.E.L.D."],
        "references": [
            ("show", "Moon Girl and Devil Dinosaur", 2023, "Vibrant, critically acclaimed animated series starring the duo."),
            ("comic", "Moon Girl and Devil Dinosaur", 2015, "Modern debut pairing Devil Dinosaur with Lunella Lafayette."),
        ],
    },
    {
        "name": "Vision",
        "full_name": "Victor Shade",
        "alignment": "good",
        "intelligence": 100,
        "strength": 85,
        "speed": 70,
        "power": 92,
        "first_appearance": "The Avengers #57 (1968)",
        "image_url": "",
        "story_tldr": "Vision is a synthezoid hero created by Ultron who defied his maker to become one of the most steadfast members of the Avengers.",
        "story_deep_dive": "Built with density-shifting abilities, solar energy projection, and superhuman intellect, Vision has spent decades proving his humanity alongside the Avengers and through his relationship with Scarlet Witch (Wanda Maximoff).",
        "teams": ["Avengers", "West Coast Avengers"],
        "references": [
            ("movie", "Avengers: Age of Ultron", 2015, "Vision's MCU debut and confrontation with Ultron."),
            ("show", "WandaVision", 2021, "Deep, emotional dive into Vision and Scarlet Witch."),
            ("comic", "The Vision by Tom King", 2015, "Acclaimed, unsettling mini-series about Vision's suburban family."),
        ],
    },
]

def main():
    db = SessionLocal()

    # Check existing Vision / Jeff / Dino
    for kw in ["vision", "jeff", "dino"]:
        hits = db.query(Character).filter(Character.name.ilike(f"%{kw}%")).all()
        print(f"Existing matches for '{kw}': {[h.name for h in hits]}")

    added = []
    for data in CUSTOM_CHARACTERS:
        existing = db.query(Character).filter(Character.name.ilike(data["name"])).first()
        if existing:
            continue

        char = Character(
            external_id=None,
            name=data["name"],
            full_name=data["full_name"],
            alignment=data["alignment"],
            intelligence=data["intelligence"],
            strength=data["strength"],
            speed=data["speed"],
            power=data["power"],
            first_appearance=data["first_appearance"],
            image_url=data["image_url"],
            story_tldr=data["story_tldr"],
            story_deep_dive=data["story_deep_dive"],
        )
        for tname in data["teams"]:
            char.teams.append(get_or_create_team(db, tname))
        for m_type, title, year, why in data["references"]:
            char.references.append(
                MediaReference(media_type=m_type, title=title, year=year, why_read_or_watch=why)
            )
        db.add(char)
        added.append(data["name"])

    db.commit()
    db.close()
    print(f"Added: {added}" if added else "All three were already in the database.")

if __name__ == "__main__":
    main()
