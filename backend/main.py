from typing import Optional
from pydantic import BaseModel
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import Character, Team, MediaReference

app = FastAPI(title="Marvel Index API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ReferenceCreate(BaseModel):
    media_type: str  # "movie", "show", or "comic"
    title: str
    year: Optional[int] = None
    why_read_or_watch: Optional[str] = ""

def serialize_character(c: Character):
    return {
        "id": c.id,
        "name": c.name,
        "full_name": c.full_name,
        "image_url": c.image_url,
        "alignment": c.alignment,
        "first_appearance": c.first_appearance,
        "stats": {
            "intelligence": c.intelligence,
            "strength": c.strength,
            "speed": c.speed,
            "power": c.power,
        },
        "teams": [t.name for t in c.teams],
        "story_tldr": c.story_tldr,
        "story_deep_dive": c.story_deep_dive,
        "references": [
            {
                "id": r.id,
                "type": r.media_type,
                "title": r.title,
                "year": r.year,
                "why": r.why_read_or_watch,
            }
            for r in c.references
        ],
    }

@app.get("/")
def root():
    return {"status": "ok", "message": "Marvel Index API is running"}

@app.get("/teams")
def list_teams(limit: int = 24, db: Session = Depends(get_db)):
    teams = db.query(Team).all()
    sorted_teams = sorted(teams, key=lambda t: len(t.characters), reverse=True)
    return [
        {"id": t.id, "name": t.name, "member_count": len(t.characters)}
        for t in sorted_teams[:limit]
    ]

@app.get("/movies")
def list_movies(db: Session = Depends(get_db)):
    refs = (
        db.query(MediaReference)
        .filter(MediaReference.media_type.in_(["movie", "show"]))
        .all()
    )
    counts = {}
    for r in refs:
        key = (r.title, r.year, r.media_type)
        counts[key] = counts.get(key, 0) + 1

    sorted_movies = sorted(counts.items(), key=lambda x: (-x[1], x[0][0]))
    return [
        {"title": title, "year": year, "type": m_type, "character_count": count}
        for (title, year, m_type), count in sorted_movies
    ]

@app.get("/characters")
def list_characters(
    team: Optional[str] = Query(None),
    movie: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    alignment: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),
    limit: int = 400,
    db: Session = Depends(get_db),
):
    query = db.query(Character).options(
        joinedload(Character.teams),
        joinedload(Character.references),
    )

    if team:
        query = query.join(Character.teams).filter(Team.name.ilike(f"%{team}%"))
    if movie:
        query = query.join(Character.references).filter(
            MediaReference.media_type.in_(["movie", "show"]),
            MediaReference.title.ilike(f"%{movie}%"),
        )
    if search:
        query = query.filter(
            (Character.name.ilike(f"%{search}%")) | (Character.full_name.ilike(f"%{search}%"))
        )
    if alignment:
        query = query.filter(Character.alignment == alignment.lower())

    sort_map = {
        "intelligence": Character.intelligence.desc(),
        "strength": Character.strength.desc(),
        "speed": Character.speed.desc(),
        "power": Character.power.desc(),
        "name": Character.name.asc(),
    }
    if sort_by in sort_map:
        query = query.order_by(sort_map[sort_by])

    return [serialize_character(c) for c in query.distinct().limit(limit).all()]

@app.get("/characters/{character_id}")
def get_character(character_id: int, db: Session = Depends(get_db)):
    c = (
        db.query(Character)
        .options(joinedload(Character.teams), joinedload(Character.references))
        .filter(Character.id == character_id)
        .first()
    )
    if not c:
        raise HTTPException(status_code=404, detail="Character not found")
    return serialize_character(c)

@app.post("/characters/{character_id}/references", status_code=201)
def add_reference(
    character_id: int,
    payload: ReferenceCreate,
    db: Session = Depends(get_db),
):
    char = db.query(Character).filter(Character.id == character_id).first()
    if not char:
        raise HTTPException(status_code=404, detail="Character not found")

    m_type = payload.media_type.lower().strip()
    if m_type not in ("movie", "show", "comic"):
        raise HTTPException(status_code=400, detail="media_type must be movie, show, or comic")

    ref = MediaReference(
        character_id=character_id,
        media_type=m_type,
        title=payload.title.strip(),
        year=payload.year,
        why_read_or_watch=(payload.why_read_or_watch or "").strip(),
    )
    db.add(ref)
    db.commit()
    db.refresh(ref)

    return {
        "id": ref.id,
        "type": ref.media_type,
        "title": ref.title,
        "year": ref.year,
        "why": ref.why_read_or_watch,
    }

WEIGHTS = {"power": 0.35, "strength": 0.25, "intelligence": 0.25, "speed": 0.15}

@app.get("/battle")
def battle(a: int, b: int, db: Session = Depends(get_db)):
    fighters = [db.get(Character, a), db.get(Character, b)]
    if not all(fighters):
        raise HTTPException(status_code=404, detail="Character not found")
    x, y = fighters
    scores = [round(sum((getattr(c, k) or 0) * w for k, w in WEIGHTS.items()), 1) for c in fighters]
    teams = sorted({t.name for t in x.teams} & {t.name for t in y.teams})
    media = sorted(
        {r.title for r in x.references if r.media_type != "comic"}
        & {r.title for r in y.references if r.media_type != "comic"}
    )
    if scores[0] == scores[1]:
        winner, readout = None, f"Dead heat: {x.name} and {y.name} are evenly matched."
    else:
        win, lose = (x, y) if scores[0] > scores[1] else (y, x)
        gaps = {k: (getattr(win, k) or 0) - (getattr(lose, k) or 0) for k in WEIGHTS}
        best, worst = max(gaps, key=gaps.get), min(gaps, key=gaps.get)
        readout = f"{win.name} takes it by {abs(scores[0] - scores[1]):.1f} points."
        if gaps[best] > 0:
            readout += f" The biggest edge is {best} (+{gaps[best]})."
        if gaps[worst] < 0:
            readout += f" {lose.name}'s best opening is {worst} (+{-gaps[worst]})."
        brief = (lose.story_tldr or "").split(". ")[0].rstrip(".")
        if brief:
            readout += f" Opponent file: {brief}."
        winner = win.id
    return {"scores": scores, "winner": winner, "shared_teams": teams, "shared_media": media, "readout": readout}
