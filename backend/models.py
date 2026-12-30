from sqlalchemy import Column, Integer, String, Text, Table, ForeignKey
from sqlalchemy.orm import relationship, declarative_base

Base = declarative_base()

character_teams = Table(
    "character_teams",
    Base.metadata,
    Column("character_id", Integer, ForeignKey("characters.id"), primary_key=True),
    Column("team_id", Integer, ForeignKey("teams.id"), primary_key=True),
)

class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    description = Column(Text, nullable=True)
    characters = relationship("Character", secondary=character_teams, back_populates="teams")


class Character(Base):
    __tablename__ = "characters"

    id = Column(Integer, primary_key=True, index=True)
    external_id = Column(Integer, unique=True, index=True)
    name = Column(String, nullable=False, index=True)
    full_name = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    alignment = Column(String, nullable=True)
    first_appearance = Column(String, nullable=True)
    
    intelligence = Column(Integer, default=0)
    strength = Column(Integer, default=0)
    speed = Column(Integer, default=0)
    power = Column(Integer, default=0)

    story_tldr = Column(Text, nullable=True)
    story_deep_dive = Column(Text, nullable=True)

    teams = relationship("Team", secondary=character_teams, back_populates="characters")
    references = relationship("MediaReference", back_populates="character", cascade="all, delete-orphan")


class MediaReference(Base):
    __tablename__ = "media_references"

    id = Column(Integer, primary_key=True, index=True)
    character_id = Column(Integer, ForeignKey("characters.id"), nullable=False)
    media_type = Column(String, nullable=False)
    title = Column(String, nullable=False)
    year = Column(Integer, nullable=True)
    why_read_or_watch = Column(Text, nullable=True)

    character = relationship("Character", back_populates="references")
