import { useEffect, useMemo, useState } from "react";
import "./features.css";

export const yearOf = (c) => Number(c.first_appearance?.match(/\b(19|20)\d\d\b/)?.[0]) || null;
const STATS = ["intelligence", "strength", "speed", "power"];

export function Versus({ api, pair, onClose }) {
  const [a, b] = pair;
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch(`${api}/battle?a=${a.id}&b=${b.id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRes)
      .catch(() => setErr("Battle readout unavailable. Restart the FastAPI backend and try again."));
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="versus" onClick={(e) => e.stopPropagation()}>
        {pair.map((c, i) => (
          <div key={c.id} className={`fighter f${i} ${res?.winner === c.id ? "winner" : ""}`}>
            <img src={c.image_url} alt={c.name} />
            <h2>{c.name}</h2>
            <p>{res ? `Score ${res.scores[i]}${res.winner === c.id ? ", wins" : ""}` : ""}</p>
          </div>
        ))}
        <div className="clash">VS</div>
        <div className="duel">
          {STATS.map((s) => (
            <div key={s} className="duel-row">
              <b>{a.stats[s] || 0}</b>
              <i><u style={{ width: `${a.stats[s] || 0}%` }} /></i>
              <span>{s.slice(0, 3).toUpperCase()}</span>
              <i><u style={{ width: `${b.stats[s] || 0}%` }} /></i>
              <b>{b.stats[s] || 0}</b>
            </div>
          ))}
          {res && <p>Shared: {[...res.shared_teams, ...res.shared_media].join(", ") || "no teams or titles"}</p>}
          <p>{res?.readout || err || "Analyzing dossiers..."}</p>
          <button className="pill" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

const linksOf = (c) => [...c.teams, ...(c.references || []).filter((r) => r.type !== "comic").map((r) => r.title)];

function shortestPath(all, groups, from, to) {
  const prev = new Map([[from, null]]);
  const queue = [from];
  const byId = new Map(all.map((c) => [c.id, c]));
  for (let i = 0; i < queue.length; i++) {
    for (const g of linksOf(byId.get(queue[i]))) {
      for (const id of groups.get(g)) {
        if (prev.has(id)) continue;
        prev.set(id, [queue[i], g]);
        queue.push(id);
      }
    }
  }
  if (!prev.has(to)) return null;
  const steps = [{ id: to }];
  for (let p = prev.get(to); p; p = prev.get(p[0])) steps.unshift({ id: p[0], via: p[1] });
  return steps;
}

export function Graph({ api }) {
  const [all, setAll] = useState([]);
  const [sel, setSel] = useState([]);
  useEffect(() => {
    fetch(`${api}/characters?limit=400`).then((r) => r.json()).then(setAll).catch(() => {});
  }, []);
  const { groups, pos, edges } = useMemo(() => {
    const groups = new Map();
    const sorted = [...all].sort((x, y) => (x.teams[0] || "~").localeCompare(y.teams[0] || "~"));
    sorted.forEach((c) => linksOf(c).forEach((g) => groups.set(g, [...(groups.get(g) || []), c.id])));
    const pos = new Map(sorted.map((c, i) => {
      const r = 29 * Math.sqrt(i + 1), t = i * 2.39996;
      return [c.id, [500 + r * Math.cos(t), 500 + r * Math.sin(t)]];
    }));
    const edges = [...groups.values()].flatMap((ids) => ids.slice(1).map((id, i) => [ids[i], id]));
    return { groups, pos, edges };
  }, [all]);
  const path = sel.length === 2 ? shortestPath(all, groups, ...sel) : null;
  const name = (id) => all.find((c) => c.id === id)?.name;
  const pick = (id) => setSel((s) => (s.length === 1 && s[0] !== id ? [s[0], id] : [id]));
  const lit = new Set(path ? path.map((p) => p.id) : sel);
  const who = (id) => all.find((c) => c.id === id);
  const isTeam = (g) => all.some((c) => c.teams.includes(g));
  const near = new Map();
  if (sel.length === 1 && who(sel[0])) {
    linksOf(who(sel[0])).forEach((g) => groups.get(g).forEach((id) => id !== sel[0] && near.set(id, [...new Set([...(near.get(id) || []), g])])));
  }
  near.forEach((_, id) => lit.add(id));
  let box = "0 0 1000 1000";
  if (path) {
    const xs = path.map((p) => pos.get(p.id)[0]), ys = path.map((p) => pos.get(p.id)[1]);
    const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 260) + 240;
    box = `${(Math.max(...xs) + Math.min(...xs) - size) / 2} ${(Math.max(...ys) + Math.min(...ys) - size) / 2} ${size} ${size}`;
  }
  const line = (x, y, cls, key) => <line key={key} className={cls} x1={pos.get(x)[0]} y1={pos.get(x)[1]} x2={pos.get(y)[0]} y2={pos.get(y)[1]} />;
  return (
    <section className="graph">
      <div className="graph-picks">
        {[0, 1].map((i) => (
          <select key={i} className="sort-select" value={sel[i] || ""} disabled={i === 1 && !sel[0]}
            onChange={(e) => setSel(i ? [sel[0], +e.target.value] : [+e.target.value, ...sel.slice(1)])}>
            <option value="" disabled>{i ? "To character" : "From character"}</option>
            {[...all].sort((x, y) => x.name.localeCompare(y.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        ))}
      </div>
      {!sel.length && <p>Click one node to see its connections, or pick two to see how they link.</p>}
      {sel.length === 2 && !path && <p>No link between these two in the database.</p>}
      {path && (
        <div className="links">
          <p>{path.length - 1} step{path.length === 2 ? "" : "s"} apart</p>
          {path.map((p) => (
            <div key={p.id} className="links">
              <div className="who"><img src={who(p.id).image_url} alt="" /><b>{who(p.id).name}</b></div>
              {p.via && <div className="why">{isTeam(p.via) ? "Teammates in" : "Both appear in"} <b>{p.via}</b></div>}
            </div>
          ))}
        </div>
      )}
      {sel.length === 1 && (
        <>
          <p>{name(sel[0])} has {near.size} direct connections. Click another node to trace a path.</p>
          <ul className="near">
            {[...near].map(([id, via]) => <li key={id}><b>{name(id)}</b>: {via.join(", ")}</li>)}
          </ul>
        </>
      )}
      <svg viewBox={box}>
        {edges.map(([x, y], i) => line(x, y, "edge", i))}
        {[...near.keys()].map((id) => line(sel[0], id, "edge near-edge", `n${id}`))}
        {path?.slice(1).map((p, i) => line(path[i].id, p.id, "edge path", `p${p.id}`))}
        {all.map((c) => (
          <g key={c.id} className={`node ${lit.has(c.id) ? "lit" : ""}`} onClick={() => pick(c.id)}>
            <circle cx={pos.get(c.id)[0]} cy={pos.get(c.id)[1]} r={lit.has(c.id) ? 11 : 6}><title>{c.name}</title></circle>
            {lit.has(c.id) && <text x={pos.get(c.id)[0] + 14} y={pos.get(c.id)[1] + 5}>{c.name}</text>}
          </g>
        ))}
        {path?.slice(1).map((p, i) => (
          <text key={`t${p.id}`} className="via" x={(pos.get(path[i].id)[0] + pos.get(p.id)[0]) / 2} y={(pos.get(path[i].id)[1] + pos.get(p.id)[1]) / 2}>{path[i].via}</text>
        ))}
      </svg>
    </section>
  );
}

export function ThemeFx({ theme }) {
  const [mouse, setMouse] = useState(null);
  const [ripples, setRipples] = useState([]);
  const [bolt, setBolt] = useState(0);
  useEffect(() => {
    const move = (e) => theme === "stark" && setMouse([e.clientX, e.clientY]);
    const click = (e) => theme === "wakanda" && setRipples((r) => [...r.slice(-5), { x: e.clientX, y: e.clientY, k: e.timeStamp }]);
    const flash = (e) => theme === "asgard" && e.target.matches?.('[aria-label="Sort"]') && setBolt((n) => n + 1);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", click, true);
    window.addEventListener("pointerdown", flash, true);
    if (theme === "asgard") setBolt((n) => n + 1);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", click, true);
      window.removeEventListener("pointerdown", flash, true);
      setRipples([]);
    };
  }, [theme]);
  return (
    <div className="fx" aria-hidden="true">
      {theme === "stark" && mouse && (
        <span className="coords" style={{ left: mouse[0] + 14, top: mouse[1] + 14 }}>X {mouse[0]} / Y {mouse[1]}</span>
      )}
      {theme === "doom" && <><div className="glitch" />{Array.from({ length: 18 }, (_, i) => (
        <span key={i} className="ember" style={{ left: `${(i * 37) % 100}%`, animationDelay: `-${i * 0.7}s` }} />
      ))}</>}
      {theme === "asgard" && bolt > 0 && (
        <svg key={bolt} className="bolt" viewBox="0 0 100 20" preserveAspectRatio="none">
          <path d="M0 6 L18 11 L27 5 L45 14 L52 8 L70 12 L81 4 L100 10" />
        </svg>
      )}
      {ripples.map((r) => <span key={r.k} className="ripple" style={{ left: r.x, top: r.y }} />)}
    </div>
  );
}

export function Hud({ list }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const total = list.length || 1;
  const share = (a) => Math.round((list.filter((c) => c.alignment === a).length / total) * 100);
  const power = Math.round(list.reduce((n, c) => n + (c.stats.power || 0), 0) / total);
  return (
    <div className="hud-panel">
      {[["Heroes", share("good"), "%"], ["Villains", share("bad"), "%"], ["Average power", power, ""]].map(([label, v, unit]) => (
        <div key={label} className="gauge">
          <div style={{ "--v": v }}><b>{v}{unit}</b></div>
          <span>{label}</span>
        </div>
      ))}
      <div className="clock"><b>{now.toLocaleTimeString()}</b><span>{list.length} characters on screen</span></div>
      <div className="wave" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `-${(i * 7) % 11 / 10}s` }} />)}</div>
    </div>
  );
}
