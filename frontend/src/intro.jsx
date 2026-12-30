import { useEffect, useState } from "react";
import "./intro.css";

const LOG = ["Power core online", "Loading character dossiers", "Mapping team connections", "Calibrating targeting display", "Access granted"];

export default function Intro({ onComplete }) {
  const [pct, setPct] = useState(0);
  const [exiting, setExiting] = useState(false);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => setPct(Math.min(100, Math.round((performance.now() - start) / 40))), 40);
    const key = (e) => (e.key === "Escape" || e.key === " ") && (e.preventDefault(), setExiting(true));
    window.addEventListener("keydown", key);
    return () => { clearInterval(timer); window.removeEventListener("keydown", key); };
  }, []);
  useEffect(() => {
    if (!exiting && pct < 100) return;
    const t = setTimeout(exiting ? onComplete : () => setExiting(true), exiting ? 900 : 1100);
    return () => clearTimeout(t);
  }, [exiting, pct === 100]);
  return (
    <div className={`intro ${exiting ? "exit" : ""}`}>
      <div className="shutter top" /><div className="shutter bottom" />
      <div className="intro-core">
        <svg viewBox="-200 -200 400 400" aria-hidden="true">
          {[[190, "2 9", 40], [170, "120 40 20 40", 12], [150, "1 5", 60], [132, "200 80", 7], [112, "30 10", 20]].map(([r, dash, sec], i) => (
            <circle key={r} r={r} strokeDasharray={dash} style={{ animationDuration: `${sec}s`, animationDirection: i % 2 ? "reverse" : "normal", animationDelay: `${i * 0.18}s, ${i * 0.18}s` }} />
          ))}
          <circle className="progress" r="96" pathLength="100" strokeDasharray={`${pct} 100`} transform="rotate(-90)" />
        </svg>
        <div>
          {pct < 100 ? <b className="pct">{pct}%</b> : <h1>MARVEL<br />INDEX</h1>}
        </div>
      </div>
      <ul className="boot">{LOG.slice(0, Math.floor(pct / 20)).map((l) => <li key={l}>{l}</li>)}</ul>
      <button onClick={() => setExiting(true)}>Skip intro</button>
    </div>
  );
}
