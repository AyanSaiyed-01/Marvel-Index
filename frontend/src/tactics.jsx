import { useState } from "react";
import "./tactics.css";

const STATS = ["intelligence", "strength", "speed", "power"];
export const stored = (key) => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };

function synergy(squad) {
  const avg = squad.reduce((n, c) => n + STATS.reduce((m, s) => m + (c.stats[s] || 0), 0) / 4, 0) / squad.length;
  const count = {};
  squad.forEach((c) => c.teams.forEach((t) => (count[t] = (count[t] || 0) + 1)));
  const synced = Object.keys(count).filter((t) => count[t] >= 3);
  const bonus = Math.min(synced.length * 15, 30);
  const rivalry = squad.some((c) => c.alignment === "good") && squad.some((c) => c.alignment === "bad");
  return { rating: Math.round(avg * (1 + (bonus - (rivalry ? 10 : 0)) / 100)), bonus, synced, rivalry };
}

export function SquadDock({ squad, onRemove }) {
  const [note, setNote] = useState("");
  if (!squad.length) return null;
  const s = synergy(squad);
  const lines = [`Synergy rating ${s.rating}`, s.bonus ? `+${s.bonus}% Tactical Sync: ${s.synced.slice(0, 2).join(", ")}` : "No team sync yet", s.rivalry ? "Rivalry Warning: -10%" : "No rivalries"];
  const exportCard = () => {
    const cv = Object.assign(document.createElement("canvas"), { width: 900, height: 640 });
    const g = cv.getContext("2d");
    g.fillStyle = "#08101f"; g.fillRect(0, 0, 900, 640);
    g.strokeStyle = "#5fd4ff"; g.strokeRect(20, 20, 860, 600);
    g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.fillText("Tactical squad", 50, 85);
    g.font = "24px sans-serif";
    squad.forEach((c, i) => g.fillText(`${c.name}   ${STATS.map((k) => `${k.slice(0, 3).toUpperCase()} ${c.stats[k] || 0}`).join("  ")}`, 50, 150 + i * 52, 800));
    g.fillStyle = "#5fd4ff";
    lines.forEach((t, i) => g.fillText(t, 50, 500 + i * 40, 800));
    Object.assign(document.createElement("a"), { href: cv.toDataURL(), download: "squad.png" }).click();
  };
  const share = async () => {
    const text = `My squad: ${squad.map((c) => c.name).join(", ")}. ${lines.join(". ")}.`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setNote("Copied"); }
    } catch { setNote("Not shared"); }
  };
  return (
    <aside className="dock">
      {squad.map((c) => (
        <button key={c.id} className="slot" onClick={() => onRemove(c)} title={`Remove ${c.name}`}>
          <img src={c.image_url} alt="" /><span>{c.name}</span>
        </button>
      ))}
      <div className={`synergy ${s.rivalry ? "warn" : ""}`}>{lines.map((t) => <div key={t}>{t}</div>)}</div>
      <button className="pill" onClick={exportCard}>Export card</button>
      <button className="pill" onClick={share}>{note || "Share"}</button>
    </aside>
  );
}

export function Fusion({ pair, glow, onClose }) {
  const [a, b] = pair;
  const part = (n, end) => { const w = n.split(/[\s-]+/); return w.length > 1 ? w[end ? w.length - 1 : 0] : end ? n.slice(Math.floor(n.length / 2)).toLowerCase() : n.slice(0, Math.ceil(n.length / 2)); };
  const name = `${part(a.name)}-${part(b.name, true)}`;
  const first = (c) => (c.story_tldr || `${c.name}'s past is unrecorded`).split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/, "");
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="fusion" style={{ "--g1": glow(a), "--g2": glow(b) }} onClick={(e) => e.stopPropagation()}>
        <div className="halves">{pair.map((c) => <img key={c.id} src={c.image_url} alt={c.name} />)}</div>
        <h2>What if… {name}?</h2>
        <p>In one branch, two files merged. {first(a)}. Elsewhere, {first(b)}. Here both histories belong to {name}.</p>
        {STATS.map((s) => {
          const v = Math.min(100, Math.round(((a.stats[s] || 0) + (b.stats[s] || 0)) * 0.55));
          return <div key={s} className="stat-row"><span>{s.slice(0, 3).toUpperCase()}</span><div className="stat-track"><div className="stat-fill" style={{ width: `${v}%`, background: "linear-gradient(90deg,var(--g1),var(--g2))" }} /></div><span>{v}</span></div>;
        })}
        <button className="pill" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export function CanonDrawer({ all, team, focus, onClose }) {
  const [done, setDone] = useState(() => stored("mi-done"));
  const items = new Map();
  all.filter((c) => !team || c.teams.includes(team)).forEach((c) => (c.references || []).forEach((r) => {
    const key = `${r.type}|${r.title}|${r.year || ""}`;
    if (!items.has(key)) items.set(key, { key, ...r, cast: new Set() });
    items.get(key).cast.add(c.name);
  }));
  const list = [...items.values()].sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.title.localeCompare(b.title));
  const seen = new Set();
  const toggle = (key) => {
    const next = done.includes(key) ? done.filter((k) => k !== key) : [...done, key];
    setDone(next);
    localStorage.setItem("mi-done", JSON.stringify(next));
  };
  return (
    <div className="drawer">
      <button className="pill" onClick={onClose}>Close</button>
      <h3>{team || "Canon"} timeline: {list.filter((i) => done.includes(i.key)).length} of {list.length} done</h3>
      {list.map((i) => {
        const cast = [...i.cast], fresh = cast.filter((n) => !seen.has(n));
        cast.forEach((n) => seen.add(n));
        return (
          <label key={i.key} className={`stop ${i.title === focus ? "focus" : ""}`} ref={i.title === focus ? (el) => el?.scrollIntoView({ block: "center" }) : null}>
            <input type="checkbox" checked={done.includes(i.key)} onChange={() => toggle(i.key)} />
            <div>
              <b>{i.year || "Undated"}: {i.title}</b>
              <small>{i.type === "comic" ? "Read" : "Watch"}</small>
              {fresh.length > 0 && <small>First on this timeline: {fresh.join(", ")}</small>}
              {cast.length > 1 && <small>Crossover: {cast.join(", ")}</small>}
            </div>
          </label>
        );
      })}
    </div>
  );
}

function Bar({ children }) {
  const [open, setOpen] = useState(false);
  const show = () => setOpen(true);
  return <button type="button" className={`redact ${open ? "open" : ""}`} aria-label={open ? undefined : "Classified, reveal"} onClick={show} onPointerEnter={show}>{children}</button>;
}

export function Redacted({ char, all }) {
  const text = char.story_deep_dive || "No extended dossier recorded.";
  const secrets = [char.full_name, ...char.teams, ...all.filter((c) => c.alignment === "bad" && c.id !== char.id).map((c) => c.name)]
    .filter((s) => s && s.length > 2 && s !== char.name)
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const sentences = text.split(/(?<=[.!?])\s+/);
  const twist = sentences.length > 1 ? sentences.pop() : "";
  const re = secrets.length ? new RegExp(`(?<!\\w)(${secrets.join("|")})(?!\\w)`, "g") : null;
  const parts = re ? sentences.join(" ").split(re) : [sentences.join(" ")];
  return <p className="story-text">{parts.map((p, i) => (i % 2 ? <Bar key={i}>{p}</Bar> : p))} {twist && <Bar>{twist}</Bar>}</p>;
}
