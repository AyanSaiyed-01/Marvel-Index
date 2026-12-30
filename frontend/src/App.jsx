import { useEffect, useState } from "react";
import "./App.css";
import Intro from "./intro";
import { parseQuery } from "./parse";
import { SquadDock, Fusion, CanonDrawer, Redacted, stored } from "./tactics";
import { Versus, Graph, ThemeFx, Hud, yearOf } from "./features";

const THEMES = [
  { id: "stark", label: "STARK" },
  { id: "doom", label: "DOOMSDAY" },
  { id: "asgard", label: "ASGARD" },
  { id: "wakanda", label: "WAKANDA" },
  { id: "ultron", label: "ULTRON" },
];

const API_BASE = "http://127.0.0.1:8000";

const HERO_FEATURES = {
  "Iron Man": { label: "Armored Genius", source: "Iron Man (2008)" },
  "Spider-Man": { label: "Great Responsibility", source: "Amazing Fantasy #15 (1962)" },
  "Captain America": { label: "First Avenger", source: "Captain America: The Winter Soldier (2014)" },
  "Thor": { label: "God of Thunder", source: "Thor: Ragnarok (2017)" },
  "Hulk": { label: "Gamma Force", source: "Planet Hulk (2006)" },
  "Black Panther": { label: "Wakanda Forever", source: "Black Panther (2018)" },
  "Doctor Strange": { label: "Sorcerer Supreme", source: "Doctor Strange (2016)" },
  "Scarlet Witch": { label: "Chaos Magic", source: "WandaVision (2021)" },
  "Deadpool": { label: "Fourth-Wall Breaker", source: "Deadpool (2016)" },
  "Wolverine": { label: "Weapon X", source: "Logan (2017)" },
  "Magneto": { label: "Master of Magnetism", source: "X-Men: First Class (2011)" },
  "Thanos": { label: "Mad Titan", source: "Avengers: Infinity War (2018)" },
  "Daredevil": { label: "Man Without Fear", source: "Daredevil: Born Again (1986)" },
  "Black Widow": { label: "Red Room Operative", source: "Captain America: The Winter Soldier (2014)" },
  "Hawkeye": { label: "Master Archer", source: "Hawkeye: My Life as a Weapon (2012)" },
  "Venom": { label: "Lethal Protector", source: "Venom (2018)" },
  "Doctor Doom": { label: "Sovereign of Latveria", source: "Avengers: Doomsday (2026)" },
};

function getFeature(char) {
  if (HERO_FEATURES[char.name]) return HERO_FEATURES[char.name];
  const ref = char.references && char.references[0];
  const source = ref
    ? `${ref.title}${ref.year ? ` (${ref.year})` : ""}`
    : char.first_appearance || "Marvel Archive";
  if (char.alignment === "bad") return { label: "High-Level Threat", source };
  if (char.alignment === "neutral") return { label: "Wild Card", source };
  return { label: "Active Asset", source };
}

const HERO_GLOWS = {
  "Iron Man": { color: "#f59e0b", secondary: "#ef4444" },
  "Spider-Man": { color: "#ef4444", secondary: "#3b82f6" },
  "Captain America": { color: "#3b82f6", secondary: "#ef4444" },
  "Thor": { color: "#38bdf8", secondary: "#e0f2fe" },
  "Hulk": { color: "#22c55e", secondary: "#4ade80" },
  "Black Panther": { color: "#a855f7", secondary: "#c084fc" },
  "Doctor Strange": { color: "#f97316", secondary: "#facc15" },
  "Scarlet Witch": { color: "#f43f5e", secondary: "#fb7185" },
  "Deadpool": { color: "#e11d48", secondary: "#f43f5e" },
  "Wolverine": { color: "#eab308", secondary: "#38bdf8" },
  "Magneto": { color: "#c026d3", secondary: "#ef4444" },
  "Thanos": { color: "#9333ea", secondary: "#f59e0b" },
  "Daredevil": { color: "#dc2626", secondary: "#991b1b" },
  "Black Widow": { color: "#ef4444", secondary: "#94a3b8" },
  "Hawkeye": { color: "#a855f7", secondary: "#818cf8" },
  "Venom": { color: "#e2e8f0", secondary: "#64748b" },
  "Doctor Doom": { color: "#10b981", secondary: "#d4af37" },
};

function getGlowStyle(char) {
  const custom = HERO_GLOWS[char.name];
  if (custom) return { "--glow": custom.color, "--glow-2": custom.secondary };
  if (char.alignment === "bad") return { "--glow": "#ef4444", "--glow-2": "#991b1b" };
  if (char.alignment === "neutral") return { "--glow": "#facc15", "--glow-2": "#f97316" };
  return { "--glow": "#00e5ff", "--glow-2": "#3b82f6" };
}

function StatBar({ label, value, color }) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <div className="stat-track">
        <div
          className="stat-fill"
          style={{
            width: `${value || 0}%`,
            backgroundColor: color,
            boxShadow: `0 0 10px ${color}`,
          }}
        />
      </div>
      <span className="stat-value">{value || 0}</span>
    </div>
  );
}

export default function App() {
  const [characters, setCharacters] = useState([]);
  const [teams, setTeams] = useState([]);
  const [movies, setMovies] = useState([]);
  const [filterMode, setFilterMode] = useState("movies");
  const [selectedTeam, setSelectedTeam] = useState("");
  const [selectedMovie, setSelectedMovie] = useState("");
  const [alignment, setAlignment] = useState("");
  const [sortBy, setSortBy] = useState("power");
  const [search, setSearch] = useState("");
  const [activeChar, setActiveChar] = useState(null);
  const [storyTab, setStoryTab] = useState("tldr");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refType, setRefType] = useState("movie");
  const [refTitle, setRefTitle] = useState("");
  const [refYear, setRefYear] = useState("");
  const [refWhy, setRefWhy] = useState("");
  const [savingRef, setSavingRef] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem("mi-theme") || "stark");

  useEffect(() => {
    localStorage.setItem("mi-theme", theme);
  }, [theme]);

  const loadMovies = () => {
    fetch(`${API_BASE}/movies`)
      .then((r) => r.json())
      .then(setMovies)
      .catch(() => {});
  };

  useEffect(() => {
    fetch(`${API_BASE}/teams?limit=18`)
      .then((r) => r.json())
      .then(setTeams)
      .catch(() => {});
    loadMovies();
  }, []);

  const [all, setAll] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [squad, setSquad] = useState(() => stored("mi-squad"));
  const [fusePicks, setFusePicks] = useState([]);
  const [drawer, setDrawer] = useState(false);
  const cmd = parseQuery(search, allTeams, all);

  const loadAll = () => fetch(`${API_BASE}/characters?limit=400`).then((r) => r.json()).then(setAll).catch(() => {});
  useEffect(() => {
    loadAll();
    fetch(`${API_BASE}/teams?limit=1000`).then((r) => r.json()).then(setAllTeams).catch(() => {});
  }, []);
  useEffect(() => localStorage.setItem("mi-squad", JSON.stringify(squad)), [squad]);

  const toggleSquad = (char) =>
    setSquad((q) => (q.some((c) => c.id === char.id) ? q.filter((c) => c.id !== char.id) : q.length < 6 ? [...q, char] : q));
  const toggleFuse = (char) =>
    setFusePicks((p) => (p.some((c) => c.id === char.id) ? p.filter((c) => c.id !== char.id) : [...p, char].slice(-2)));

  const listen = () => {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return alert("Voice input is not supported in this browser.");
    const rec = new Speech();
    rec.lang = "en-US";
    rec.onresult = (e) => handleSearch(e.results[0][0].transcript.replace(/[.?!]$/, ""));
    rec.onerror = () => alert("Could not hear you. Check microphone permission and try again.");
    rec.start();
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const params = new URLSearchParams();
    params.set("limit", "400");
    if (selectedTeam) params.set("team", selectedTeam);
    if (selectedMovie) params.set("movie", selectedMovie);
    if (search.trim() && !cmd) params.set("search", search.trim());
    if (alignment) params.set("alignment", alignment);
    if (sortBy) params.set("sort_by", sortBy);

    if (cmd) Object.entries(cmd.params).forEach(([k, v]) => params.set(k, v));

    fetch(`${API_BASE}/characters?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error("API error");
        return r.json();
      })
      .then((data) => {
        setCharacters(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError("UPLINK LOST // Could not reach FastAPI backend at 127.0.0.1:8000.");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedTeam, selectedMovie, search, alignment, sortBy, all, allTeams]);

  useEffect(() => {
    if (!activeChar) return;
    const onKey = (e) => e.key === "Escape" && setActiveChar(null);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [activeChar]);

  const [picks, setPicks] = useState([]);
  const [graphView, setGraphView] = useState(false);
  const [year, setYear] = useState(2026);
  const [snapped, setSnapped] = useState(() => new Set());
  const [symbiote, setSymbiote] = useState(false);
  const [doomPin, setDoomPin] = useState(false);

  useEffect(() => {
    if (!symbiote) return;
    const t = setTimeout(() => setSymbiote(false), 15000);
    return () => clearTimeout(t);
  }, [symbiote]);

  const matched = characters.filter((c) => {
    const k = cmd?.params.sort_by, y = yearOf(c);
    if (cmd?.than && !((c.stats[k] || 0) > (cmd.than.stats[k] || 0))) return false;
    if (!cmd?.era) return true;
    const [word, n] = cmd.era;
    return y !== null && (word === "before" ? y < n : word === "after" ? y > n : y >= n);
  });
  const inEra = year === 2026 ? matched : matched.filter((c) => yearOf(c) && yearOf(c) <= year);
  const shown = doomPin
    ? [...inEra].sort((a, b) => (b.name === "Doctor Doom") - (a.name === "Doctor Doom"))
    : inEra;

  const handleSearch = (value) => {
    if (!["SNAP", "SYMBIOTE", "DOOM"].includes(value)) return setSearch(value);
    setSearch("");
    if (value === "SNAP") {
      const ids = shown.map((c) => c.id).sort(() => Math.random() - 0.5);
      setSnapped(new Set(ids.slice(0, Math.floor(ids.length / 2))));
    }
    if (value === "SYMBIOTE") setSymbiote(true);
    if (value === "DOOM") {
      clearAllFilters();
      setTheme("doom");
      setDoomPin(true);
    }
  };

  const toggleVersus = (char) =>
    setPicks((p) => (p.some((c) => c.id === char.id) ? p.filter((c) => c.id !== char.id) : [...p, char].slice(-2)));

  const handleCardMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = (y / rect.height - 0.5) * -14;
    const ry = (x / rect.width - 0.5) * 14;
    card.style.setProperty("--mx", `${x}px`);
    card.style.setProperty("--my", `${y}px`);
    card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  };

  const handleCardLeave = (e) => {
    const card = e.currentTarget;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  };

  const openModal = (char) => {
    setStoryTab("tldr");
    setActiveChar(char);
    setRefTitle("");
    setRefYear("");
    setRefWhy("");
  };

  const handleAddReference = async (e) => {
    e.preventDefault();
    if (!refTitle.trim() || !activeChar) return;
    setSavingRef(true);

    try {
      const res = await fetch(`${API_BASE}/characters/${activeChar.id}/references`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          media_type: refType,
          title: refTitle.trim(),
          year: refYear ? Number(refYear) : null,
          why_read_or_watch: refWhy.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const newRef = await res.json();

      const updatedChar = {
        ...activeChar,
        references: [...(activeChar.references || []), newRef],
      };
      setActiveChar(updatedChar);
      setCharacters((prev) =>
        prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
      );
      if (refType === "movie" || refType === "show") loadMovies();

      setRefTitle("");
      setRefYear("");
      setRefWhy("");
    } catch {
      alert("Could not save reference. Check backend terminal.");
    } finally {
      setSavingRef(false);
    }
  };

  const clearAllFilters = () => {
    setSelectedMovie("");
    setSelectedTeam("");
    setAlignment("");
    setSearch("");
    setYear(2026);
    setSnapped(new Set());
    setSymbiote(false);
    setDoomPin(false);
  };

  return (
    <div className={`hud-shell ${symbiote ? "symbiote" : ""}`} data-theme={theme}>
      <ThemeFx theme={theme} />
      {showIntro && <Intro onComplete={() => setShowIntro(false)} />}
      <div className="hud-grid-bg" />
      <div className="hud-scanlines" />

      <div className="app">
        <div className="telemetry-bar">
          <span>
            <span className="status-dot" /> SYS.ONLINE // MARVEL INDEX v2.6
          </span>
          <button className="theme-btn" onClick={() => setShowIntro(true)}>
            ▶ INTRO
          </button>
          <div className="theme-switcher">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`theme-btn ${theme === t.id ? "active" : ""}`}
                onClick={() => setTheme(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span>
            ENTITIES INDEXED: <strong>{characters.length}</strong> | MOVIES/SHOWS:{" "}
            <strong>{movies.length}</strong>
          </span>
        </div>

        <header className="hero-header">
          <div>
            <p className="eyebrow">Tactical Multiverse Database</p>
            <h1 className="brand-title">
              MARVEL<span>INDEX</span>
            </h1>
          </div>
          <div className="orbit" aria-hidden="true" />
          <div className="search-wrap">
            <input
              type="text"
              placeholder="QUERY // hero, alias, or real name..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="search-input"
            />
            <button className="mic" onClick={listen}>Voice command</button>
            {search && (
              <button className="clear-btn" onClick={() => setSearch("")}>
                ×
              </button>
            )}
          </div>
        </header>

        <Hud list={shown} />

        <div className="controls-row">
          <div className="align-filters">
            {[
              { label: "ALL", value: "" },
              { label: "HEROES", value: "good" },
              { label: "VILLAINS", value: "bad" },
              { label: "NEUTRAL", value: "neutral" },
            ].map((opt) => (
              <button
                key={opt.label}
                className={`pill ${alignment === opt.value ? "active" : ""}`}
                onClick={() => setAlignment(opt.value)}
              >
                {opt.label}
              </button>
            ))}

            {(selectedMovie || selectedTeam || alignment || search || year < 2026 || snapped.size > 0 || symbiote || doomPin) && (
              <button className="pill reset-pill" onClick={clearAllFilters}>
                ✕ RESET
              </button>
            )}
          </div>

          <div className="right-controls">
            <button className={`mode-btn ${graphView ? "active" : ""}`} onClick={() => setGraphView(!graphView)}>
              {graphView ? "Show grid" : "Show network"}
            </button>
            <div className="mode-switch">
              <button
                className={`mode-btn ${filterMode === "movies" ? "active" : ""}`}
                onClick={() => setFilterMode("movies")}
              >
                MOVIES & SHOWS
              </button>
              <button
                className={`mode-btn ${filterMode === "teams" ? "active" : ""}`}
                onClick={() => setFilterMode("teams")}
              >
                TEAMS
              </button>
            </div>

            <select
              className="sort-select"
              aria-label="Sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="">SORT // DEFAULT</option>
              <option value="power">SORT // POWER LEVEL</option>
              <option value="strength">SORT // STRENGTH</option>
              <option value="intelligence">SORT // INTELLIGENCE</option>
              <option value="speed">SORT // SPEED</option>
              <option value="name">SORT // A → Z</option>
            </select>
          </div>
        </div>

        <section className="filter-panel">
          {filterMode === "movies" ? (
            <div className="chip-bar">
              <button
                className={`chip movie-chip ${selectedMovie === "" ? "active" : ""}`}
                onClick={() => setSelectedMovie("")}
              >
                ALL MOVIES & SHOWS
              </button>
              {movies.map((m) => (
                <button
                  key={`${m.title}-${m.year}`}
                  className={`chip movie-chip ${selectedMovie === m.title ? "active" : ""}`}
                  onClick={() =>
                    setSelectedMovie(selectedMovie === m.title ? "" : m.title)
                  }
                >
                  <span className={`chip-dot ${m.type}`} />
                  {m.title}
                  {m.year ? <span className="chip-year">{m.year}</span> : null}
                  <span className="pill-count">{m.character_count}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="chip-bar">
              <button
                className={`chip ${selectedTeam === "" ? "active" : ""}`}
                onClick={() => setSelectedTeam("")}
              >
                ALL TEAMS
              </button>
              {teams.map((t) => (
                <button
                  key={t.id}
                  className={`chip ${selectedTeam === t.name ? "active" : ""}`}
                  onClick={() =>
                    setSelectedTeam(selectedTeam === t.name ? "" : t.name)
                  }
                >
                  {t.name} <span className="pill-count">{t.member_count}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {(selectedMovie || selectedTeam) && (
          <div className="active-banner">
            <span>
              ACTIVE FILTER //{" "}
              {selectedMovie && <strong>🎬 {selectedMovie}</strong>}
              {selectedMovie && selectedTeam && " • "}
              {selectedTeam && <strong>🛡️ {selectedTeam}</strong>}
            </span>
            <span className="banner-count">{characters.length} MATCHED</span>
          </div>
        )}

        {error && <div className="banner-error">{error}</div>}

        {cmd && <div className="command">Parsed command: {cmd.said.join(", ")}</div>}
        <button className="pill" onClick={() => { loadAll(); setDrawer(true); }}>Watch and read order</button>

        {!graphView && (
          <label className="timeline">
            <span>{year === 2026 ? "All eras" : `Debuted by ${year}: ${inEra.length} dated characters`}</span>
            <input type="range" min="1960" max="2026" value={year} onChange={(e) => setYear(+e.target.value)} />
          </label>
        )}

        {graphView ? (
          <Graph api={API_BASE} />
        ) : loading ? (
          <div className="status-text">SCANNING ARCHIVE...</div>
        ) : shown.length === 0 ? (
          <div className="status-text">NO ENTITIES MATCH CURRENT PARAMETERS.</div>
        ) : (
          <main className="grid">
            {shown.map((c, idx) => (
              <article
                key={c.id}
                className={`card ${snapped.has(c.id) ? "snapped" : ""}`}
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && openModal(c)}
                style={{
                  ...getGlowStyle(c),
                  animationDelay: `${Math.min(idx * 22, 480)}ms`,
                }}
                onMouseMove={handleCardMove}
                onMouseLeave={handleCardLeave}
                onClick={() => openModal(c)}
              >
                <div className="card-aura" />
                <div className="card-img-wrap">
                  {c.image_url ? (
                    <img src={c.image_url} alt={c.name} loading="lazy" />
                  ) : (
                    <div className="img-fallback">{c.name[0]}</div>
                  )}
                  <div className="card-img-gradient" />
                  <span className={`align-badge ${c.alignment || "neutral"}`}>
                    {c.alignment || "neutral"}
                  </span>
                  <span className="power-chip">PWR {c.stats?.power || 0}</span>
                </div>
                <div className="card-body">
                  <h3>{c.name}</h3>
                  <p className="real-name">{c.full_name || "IDENTITY CLASSIFIED"}</p>
                  <div className="card-feature">
                    <span className="card-feature-label">{getFeature(c).label}</span>
                    <span className="card-feature-source">{getFeature(c).source}</span>
                  </div>
                  <div className="tag-row">
                    {c.teams.slice(0, 2).map((t) => (
                      <span key={t} className="team-tag">
                        {t}
                      </span>
                    ))}
                    {c.teams.length > 2 && (
                      <span className="team-tag muted">
                        +{c.teams.length - 2}
                      </span>
                    )}
                  </div>
                  <button
                    className={`vs-btn ${picks.some((p) => p.id === c.id) ? "active" : ""}`}
                    onClick={(e) => { e.stopPropagation(); toggleVersus(c); }}
                  >
                    {picks.some((p) => p.id === c.id) ? "Locked in" : "Versus"}
                  </button>
                  <button className={`vs-btn ${fusePicks.some((p) => p.id === c.id) ? "active" : ""}`} onClick={(e) => { e.stopPropagation(); toggleFuse(c); }}>
                    Fuse
                  </button>
                  <button
                    className={`vs-btn ${squad.some((p) => p.id === c.id) ? "active" : ""}`}
                    disabled={squad.length >= 6 && !squad.some((p) => p.id === c.id)}
                    onClick={(e) => { e.stopPropagation(); toggleSquad(c); }}
                  >
                    {squad.some((p) => p.id === c.id) ? "In squad" : "Squad"}
                  </button>
                </div>
              </article>
            ))}
          </main>
        )}

        {picks.length === 2 && <Versus api={API_BASE} pair={picks} onClose={() => setPicks([])} />}

        <SquadDock squad={squad} onRemove={toggleSquad} />
        {fusePicks.length === 2 && <Fusion pair={fusePicks} glow={(c) => getGlowStyle(c)["--glow"]} onClose={() => setFusePicks([])} />}
        {drawer && <CanonDrawer all={all} team={selectedTeam} focus={selectedMovie} onClose={() => setDrawer(false)} />}

        {activeChar && (
          <div className="modal-backdrop" onClick={() => setActiveChar(null)}>
            <div
              className="modal"
              style={getGlowStyle(activeChar)}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="modal-close"
                onClick={() => setActiveChar(null)}
                aria-label="Close"
              >
                ×
              </button>

              <div className="modal-left">
                <img
                  src={activeChar.image_url}
                  alt={activeChar.name}
                  className="modal-img"
                />
                <div className="stats-box">
                  <h4>COMBAT TELEMETRY</h4>
                  <StatBar label="INT" value={activeChar.stats?.intelligence} color="#00e5ff" />
                  <StatBar label="STR" value={activeChar.stats?.strength} color="#ff4757" />
                  <StatBar label="SPD" value={activeChar.stats?.speed} color="#facc15" />
                  <StatBar label="PWR" value={activeChar.stats?.power} color="#c084fc" />
                </div>
              </div>

              <div className="modal-right">
                <div className="modal-meta">
                  <span className={`align-badge inline ${activeChar.alignment}`}>
                    {activeChar.alignment}
                  </span>
                  <span className="first-app">
                    FIRST APPEARANCE // {activeChar.first_appearance || "UNKNOWN"}
                  </span>
                </div>

                <h2>{activeChar.name}</h2>
                {storyTab === "tldr" && <p className="modal-real">{activeChar.full_name}</p>}
                <div className="char-feature">
                  <span className="char-feature-label">“{getFeature(activeChar).label}”</span>
                  <span className="char-feature-source">— {getFeature(activeChar).source}</span>
                </div>

                <div className="tag-row modal-tags">
                  {activeChar.teams.map((t) => (
                    <span
                      key={t}
                      className="team-tag clickable"
                      onClick={() => {
                        setSelectedTeam(t);
                        setFilterMode("teams");
                        setActiveChar(null);
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="section">
                  <div className="tabs">
                    <button
                      className={`tab ${storyTab === "tldr" ? "active" : ""}`}
                      onClick={() => setStoryTab("tldr")}
                    >
                      BRIEFING
                    </button>
                    <button
                      className={`tab ${storyTab === "deep" ? "active" : ""}`}
                      onClick={() => setStoryTab("deep")}
                    >
                      FULL DOSSIER
                    </button>
                  </div>
                  {storyTab === "tldr" ? (
                    <p className="story-text">{activeChar.story_tldr || "No briefing recorded."}</p>
                  ) : (
                    <Redacted key={activeChar.id} char={activeChar} all={all} />
                  )}
                </div>

                <div className="section">
                  <h4>FEATURED MOVIES, SHOWS & COMICS</h4>
                  {activeChar.references && activeChar.references.length > 0 ? (
                    <ul className="ref-list">
                      {activeChar.references.map((ref, idx) => (
                        <li
                          key={idx}
                          className={`ref-item ${ref.type !== "comic" ? "clickable" : ""}`}
                          onClick={() => {
                            if (ref.type === "movie" || ref.type === "show") {
                              setSelectedMovie(ref.title);
                              setFilterMode("movies");
                              setActiveChar(null);
                            }
                          }}
                        >
                          <span className={`ref-type ${ref.type}`}>
                            {ref.type}
                          </span>
                          <div>
                            <strong>
                              {ref.title} {ref.year ? `(${ref.year})` : ""}
                            </strong>
                            <p>{ref.why}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="story-text muted">
                      No references logged for {activeChar.name}.
                    </p>
                  )}

                  <form className="ref-form" onSubmit={handleAddReference}>
                    <div className="ref-form-row">
                      <select
                        value={refType}
                        onChange={(e) => setRefType(e.target.value)}
                        className="ref-input"
                      >
                        <option value="movie">Movie</option>
                        <option value="show">Show</option>
                        <option value="comic">Comic</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Title (e.g. Avengers: Doomsday)"
                        value={refTitle}
                        onChange={(e) => setRefTitle(e.target.value)}
                        className="ref-input flex-1"
                        required
                      />
                      <input
                        type="number"
                        placeholder="Year"
                        value={refYear}
                        onChange={(e) => setRefYear(e.target.value)}
                        className="ref-input year-input"
                      />
                    </div>
                    <div className="ref-form-row">
                      <input
                        type="text"
                        placeholder="Brief tactical note / why watch or read?"
                        value={refWhy}
                        onChange={(e) => setRefWhy(e.target.value)}
                        className="ref-input flex-1"
                      />
                      <button type="submit" className="add-btn" disabled={savingRef}>
                        {savingRef ? "SYNCING..." : "+ LOG"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
