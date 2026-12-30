import json
from database import SessionLocal
from models import Character, MediaReference

# Team-based fallback movie/show/comic starter picks
TEAM_RECOMMENDATIONS = {
    "avengers": [
        ("movie", "The Avengers", 2012, "Classic team-up showcasing Earth's Mightiest Heroes."),
        ("comic", "Avengers: Disassembled", 2004, "A pivotal turning point for the modern Avengers era."),
    ],
    "x-men": [
        ("movie", "X-Men: Days of Future Past", 2014, "Brings together the classic and modern X-Men eras."),
        ("comic", "New X-Men by Grant Morrison", 2001, "A bold, beginner-friendly relaunch of mutantkind."),
    ],
    "fantastic four": [
        ("movie", "The Fantastic Four: First Steps", 2025, "Marvel's First Family brought into the modern era."),
        ("comic", "Fantastic Four by Jonathan Hickman", 2009, "Epic cosmic sci-fi and family storytelling."),
    ],
    "guardians of the galaxy": [
        ("movie", "Guardians of the Galaxy", 2014, "Fun, cosmic introduction to the team."),
        ("comic", "Annihilation", 2006, "The modern cosmic event that formed the team."),
    ],
    "defenders": [
        ("show", "The Defenders", 2017, "Street-level crossover in New York City."),
        ("comic", "The Defenders by Bendis & Marquez", 2017, "Tight, gritty street-level run."),
    ],
    "s.h.i.e.l.d.": [
        ("movie", "Captain America: The Winter Soldier", 2014, "Best espionage thriller featuring S.H.I.E.L.D."),
        ("comic", "Secret Warriors", 2009, "High-stakes spy warfare led by Nick Fury."),
    ],
    "x-force": [
        ("movie", "Deadpool 2", 2018, "Introduces the movie version of X-Force."),
        ("comic", "Uncanny X-Force by Rick Remender", 2010, "Dark, acclaimed black-ops mutant series."),
    ],
    "thunderbolts": [
        ("movie", "Thunderbolts*", 2025, "Follows Marvel's misfit team of anti-heroes."),
        ("comic", "Thunderbolts Vol. 1 (Justice, Like Lightning)", 1997, "One of the best twists in Marvel history."),
    ],
    "hydra": [
        ("movie", "Captain America: The Winter Soldier", 2014, "Deep dive into Hydra's infiltration of S.H.I.E.L.D."),
        ("comic", "Secret Warriors", 2009, "Explores Hydra's secret history in the Marvel Universe."),
    ],
    "sinister six": [
        ("movie", "Spider-Man: No Way Home", 2021, "Brings together iconic Spider-Man villains."),
        ("comic", "Superior Foes of Spider-Man", 2013, "Hilarious look at Spider-Man's street-level rogues."),
    ],
    "brotherhood": [
        ("movie", "X-Men: First Class", 2011, "Explores the ideological split behind the Brotherhood."),
        ("comic", "God Loves, Man Kills", 1982, "Essential story about mutant persecution and conflict."),
    ],
    "illuminati": [
        ("movie", "Doctor Strange in the Multiverse of Madness", 2022, "Features an alternate-universe Illuminati."),
        ("comic", "New Avengers: Illuminati", 2006, "Marvel's secret council making impossible choices."),
    ],
    "midnight sons": [
        ("comic", "Rise of the Midnight Sons", 1992, "Supernatural heroes unite against occult threats."),
    ],
    "alpha flight": [
        ("comic", "Alpha Flight by John Byrne", 1983, "The definitive run for Canada's premier super-team."),
    ],
    "inhumans": [
        ("comic", "Inhumans by Paul Jenkins & Jae Lee", 1998, "Atmospheric, political look at the Royal Family."),
    ],
}

def build_overview(char, raw):
    bio = raw.get("biography", {})
    work = raw.get("work", {})
    appearance = raw.get("appearance", {})
    connections = raw.get("connections", {})

    real_name = bio.get("fullName") or char.full_name or char.name
    alignment_word = {
        "good": "hero",
        "bad": "villain",
        "neutral": "anti-hero / wild card",
    }.get((char.alignment or "").lower(), "character")

    team_names = [t.name for t in char.teams]
    team_phrase = f" affiliated with {', '.join(team_names[:2])}" if team_names else ""

    occupation = work.get("occupation", "")
    occ_clean = "" if occupation in ("-", "None", "") else occupation.split(",")[0].strip()

    tldr = f"{char.name} ({real_name}) is a Marvel {alignment_word}{team_phrase}."
    if occ_clean:
        tldr += f" Known outside of battle as: {occ_clean}."

    deep_parts = []
    race = appearance.get("race")
    if race and race != "null":
        deep_parts.append(f"Species/Origin: {race}.")
    pob = bio.get("placeOfBirth")
    if pob and pob not in ("-", "None"):
        deep_parts.append(f"Born in {pob}.")
    base = work.get("base")
    if base and base not in ("-", "None"):
        deep_parts.append(f"Primary base of operations: {base}.")
    aliases = [a for a in bio.get("aliases", []) if a and a != "-"]
    if aliases:
        deep_parts.append(f"Also known as: {', '.join(aliases[:4])}.")
    first_app = bio.get("firstAppearance")
    if first_app and first_app not in ("-", "None"):
        deep_parts.append(f"Debuted in {first_app}.")
    raw_affil = connections.get("groupAffiliation")
    if raw_affil and raw_affil not in ("-", "None"):
        deep_parts.append(f"Notable affiliations include {raw_affil}.")

    deep_dive = " ".join(deep_parts) if deep_parts else f"Detailed archive entry for {char.name}."
    return tldr, deep_dive

def main():
    db = SessionLocal()
    with open("marvel_raw.json", "r", encoding="utf-8") as f:
        raw_by_id = {h["id"]: h for h in json.load(f)}

    chars = db.query(Character).all()
    updated_stories = 0
    added_refs = 0

    for c in chars:
        raw = raw_by_id.get(c.external_id, {})

        # Fill missing overview (never overwrite curated ones)
        if not c.story_tldr or not c.story_deep_dive:
            tldr, deep = build_overview(c, raw)
            if not c.story_tldr:
                c.story_tldr = tldr
            if not c.story_deep_dive:
                c.story_deep_dive = deep
            updated_stories += 1

        # Add team + first-appearance references if character has none yet
        if len(c.references) == 0:
            existing_titles = set()

            # 1. Always reference their debut comic if known
            first_app = (raw.get("biography", {}).get("firstAppearance") or "").strip()
            if first_app and first_app not in ("-", "None", "Unknown"):
                c.references.append(
                    MediaReference(
                        media_type="comic",
                        title=first_app,
                        year=None,
                        why_read_or_watch=f"First comic appearance of {c.name}.",
                    )
                )
                existing_titles.add(first_app)
                added_refs += 1

            # 2. Match team recommendations
            raw_teams_lower = " ".join([t.name.lower() for t in c.teams])
            matched = 0
            for key, recs in TEAM_RECOMMENDATIONS.items():
                if key in raw_teams_lower:
                    for m_type, title, year, why in recs:
                        if title not in existing_titles:
                            c.references.append(
                                MediaReference(
                                    media_type=m_type,
                                    title=title,
                                    year=year,
                                    why_read_or_watch=why,
                                )
                            )
                            existing_titles.add(title)
                            added_refs += 1
                            matched += 1
                    if matched >= 2:
                        break

    db.commit()
    db.close()
    print(f"Done! Updated {updated_stories} character overviews and added {added_refs} movie/show/comic references across {len(chars)} characters.")

if __name__ == "__main__":
    main()
