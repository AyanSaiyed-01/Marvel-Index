from database import SessionLocal
from models import Character, MediaReference

CURATED_MORE = {
    "Thor": {
        "story_tldr": "The Asgardian God of Thunder who wields Mjolnir and learns that true strength comes from humility, not arrogance.",
        "story_deep_dive": "Banished to Earth by Odin to learn compassion, Thor becomes one of Earth's Mightiest Heroes and a foundational pillar of the Avengers, bridging mythic realms and cosmic threats.",
        "references": [
            ("movie", "Thor: Ragnarok", 2017, "Reinvents Thor with great humor, neon visuals, and peak action."),
            ("comic", "Thor: God of Thunder #1-11 (The God Butcher)", 2012, "Arguably the greatest modern Thor story ever written."),
        ],
    },
    "Hulk": {
        "story_tldr": "Scientist Bruce Banner gets blasted by gamma radiation, transforming into an unstoppable green giant whenever his anger takes over.",
        "story_deep_dive": "Constantly hunted by the military and haunted by his own dual personality, Hulk is both a terrifying force of destruction and one of the most tragic founding Avengers.",
        "references": [
            ("movie", "The Avengers", 2012, "Captures the classic Banner-to-Hulk dynamic at its best."),
            ("comic", "Planet Hulk", 2006, "Sends Hulk to an alien gladiator world—epic sci-fi storytelling."),
        ],
    },
    "Black Panther": {
        "story_tldr": "King T'Challa of Wakanda protects his technologically advanced nation using the Heart-Shaped Herb and a vibranium suit.",
        "story_deep_dive": "Balancing his duties as a monarch with his role as a superhero, T'Challa combines genius intellect, martial arts mastery, and Wakanda's vast resources to defend both his people and the world.",
        "references": [
            ("movie", "Black Panther", 2018, "Rich world-building of Wakanda and an unforgettable villain in Killmonger."),
            ("comic", "Black Panther: A Nation Under Our Feet", 2016, "Political thriller written by Ta-Nehisi Coates."),
        ],
    },
    "Doctor Strange": {
        "story_tldr": "Arrogant surgeon Stephen Strange loses the use of his hands, discovers the mystic arts, and becomes Earth's Sorcerer Supreme.",
        "story_deep_dive": "Tasked with defending reality from interdimensional threats like Dormammu, Strange trades scalpels for spells and serves as the Avengers' go-to guide for the supernatural.",
        "references": [
            ("movie", "Doctor Strange", 2016, "Trippy visuals and a sharp origin story."),
            ("comic", "Doctor Strange: The Oath", 2006, "Tight, standalone 5-issue mystery that nails his character."),
        ],
    },
    "Scarlet Witch": {
        "story_tldr": "Wanda Maximoff possesses reality-warping chaos magic—making her one of the most powerful and unpredictable beings in the universe.",
        "story_deep_dive": "Starting out as a villain alongside her twin brother Quicksilver before redeeming herself as an Avenger, Wanda's story is deeply shaped by grief, love, and her staggering power.",
        "references": [
            ("show", "WandaVision", 2021, "A creative, emotional deep dive into Wanda's grief and chaos magic."),
            ("comic", "House of M", 2005, "Shows what happens when Wanda's power reshapes the entire Marvel world."),
        ],
    },
    "Deadpool": {
        "story_tldr": "A wisecracking mercenary with a healing factor who breaks the fourth wall and never shuts up.",
        "story_deep_dive": "Wade Wilson gained regenerative powers from the same Weapon X program as Wolverine—along with severe scarring and an unhinged sense of humor that masks a surprisingly loyal heart.",
        "references": [
            ("movie", "Deadpool", 2016, "Nails the irreverent humor, fourth-wall breaks, and R-rated action."),
            ("comic", "Deadpool: The Good, the Bad and the Ugly", 2013, "Balances laugh-out-loud jokes with genuine tragedy."),
        ],
    },
    "Magneto": {
        "story_tldr": "A Holocaust survivor and mutant master of magnetism willing to go to extreme lengths to protect mutantkind.",
        "story_deep_dive": "Erik Lehnsherr is Professor X's oldest friend and fiercest rival. Unlike Xavier's dream of peaceful coexistence, Magneto believes mutants must seize power before humanity destroys them.",
        "references": [
            ("movie", "X-Men: First Class", 2011, "Shows the compelling brotherhood and split between Erik and Charles."),
            ("comic", "Magneto Testament", 2008, "A devastating, grounded look at his origin."),
        ],
    },
    "Thanos": {
        "story_tldr": "The Mad Titan from Titan obsessed with balancing the universe using the six Infinity Stones.",
        "story_deep_dive": "Brilliantly strategic and physically immense, Thanos has challenged the Avengers, Guardians of the Galaxy, and cosmic gods alike in his relentless quests for ultimate power.",
        "references": [
            ("movie", "Avengers: Infinity War", 2018, "Essentially Thanos's own movie—shows his conviction and threat level."),
            ("comic", "The Infinity Gauntlet", 1991, "The legendary comic event that inspired the MCU Saga."),
        ],
    },
    "Daredevil": {
        "story_tldr": "Blinded as a kid by radioactive waste, Matt Murdock develops superhuman senses and defends Hell's Kitchen as a lawyer by day and vigilante by night.",
        "story_deep_dive": "Driven by Catholic guilt and a fierce sense of justice, Daredevil handles Marvel's grittiest street-level crimes, clashing with Kingpin, Bullseye, and The Hand.",
        "references": [
            ("show", "Daredevil (Season 1)", 2015, "Top-tier hallway fights and grounded crime drama."),
            ("comic", "Daredevil: Born Again", 1986, "Frank Miller's masterpiece breaking Matt down to build him back up."),
        ],
    },
    "Black Widow": {
        "story_tldr": "A former Russian spy trained in the Red Room who defects to become one of S.H.I.E.L.D.'s and the Avengers' deadliest operatives.",
        "story_deep_dive": "Without superpowers, Natasha Romanoff relies on espionage, peak combat skills, and razor-sharp tactical judgment to stand shoulder to shoulder with gods and supersoldiers.",
        "references": [
            ("movie", "Captain America: The Winter Soldier", 2014, "Showcases Natasha's spy craft and loyalty better than anything else."),
            ("comic", "Black Widow: The Finely Woven Thread", 2014, "Sleek, globe-trotting espionage action."),
        ],
    },
    "Hawkeye": {
        "story_tldr": "Clint Barton is a master archer who proves you don't need powers or armor to be a core Avenger.",
        "story_deep_dive": "Starting as a carnival marksman and briefly manipulated into crime, Clint earned his spot on the Avengers through sheer grit, precision, and an underdog attitude.",
        "references": [
            ("show", "Hawkeye", 2021, "Fun, street-level holiday series passing the torch to Kate Bishop."),
            ("comic", "Hawkeye: My Life as a Weapon", 2012, "Matt Fraction's iconic run showing what Clint does off-duty."),
        ],
    },
    "Venom": {
        "story_tldr": "An alien symbiote bonds with disgraced journalist Eddie Brock, creating a lethal dark mirror of Spider-Man.",
        "story_deep_dive": "Born from hatred for Peter Parker, Venom evolved from one of Spider-Man's deadliest villains into a ruthless 'lethal protector' who eats bad guys' brains to save the innocent.",
        "references": [
            ("movie", "Venom", 2018, "Pure buddy-comedy chaos between Eddie and the symbiote."),
            ("comic", "Venom: Lethal Protector", 1993, "The classic mini-series that turned Venom into an anti-hero."),
        ],
    },
}

def main():
    db = SessionLocal()
    updated = 0
    for name, data in CURATED_MORE.items():
        char = db.query(Character).filter(Character.name == name).first()
        if not char:
            continue
        char.story_tldr = data["story_tldr"]
        char.story_deep_dive = data["story_deep_dive"]

        # Avoid duplicate references if script is run twice
        existing_titles = {r.title for r in char.references}
        for m_type, title, year, why in data["references"]:
            if title not in existing_titles:
                char.references.append(
                    MediaReference(
                        media_type=m_type,
                        title=title,
                        year=year,
                        why_read_or_watch=why,
                    )
                )
        updated += 1

    db.commit()
    db.close()
    print(f"Updated {updated} characters with curated stories & references!")

if __name__ == "__main__":
    main()
