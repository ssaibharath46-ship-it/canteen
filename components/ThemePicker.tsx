"use client";
import { useEffect, useState } from "react";

const THEMES: [string, string, string][] = [["emerald", "#10b981", "Emerald"], ["sunset", "#f97316", "Sunset"], ["ocean", "#0ea5e9", "Ocean"], ["grape", "#a855f7", "Grape"]];

export default function ThemePicker() {
  const [open, setOpen] = useState(false); const [theme, setTheme] = useState("emerald");
  useEffect(() => { try { const t = localStorage.getItem("ca-theme"); if (t && THEMES.some(x => x[0] === t)) setTheme(t); } catch {} }, []);
  function pick(t: string) { setTheme(t); document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("ca-theme", t); } catch {} setOpen(false); }
  return (
    <div className="themepick">
      {open && <div className="themepanel" role="menu">{THEMES.map(([id, col, label]) => (
        <button key={id} role="menuitem" className={theme === id ? "on" : ""} onClick={() => pick(id)} title={label}><i style={{ background: col }} />{label}</button>))}</div>}
      <button className="themebtn" onClick={() => setOpen(o => !o)} aria-label="Change colour theme" title="Change colour theme">🎨</button>
    </div>
  );
}
