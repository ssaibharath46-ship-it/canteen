"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const LEVELS = [{ min: 0, name: "Newbie", emoji: "🌱" }, { min: 3, name: "Regular", emoji: "🍽️" }, { min: 8, name: "Foodie", emoji: "😋" }, { min: 15, name: "Canteen Pro", emoji: "🏅" }, { min: 30, name: "Legend", emoji: "👑" }];

export default function MyStats() {
  const [s, setS] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { supabase.rpc("my_stats").then(({ data, error }) => error ? setErr(error.message) : setS(data)); }, []);
  if (err) return <div className="err">{err}</div>;
  if (!s) return <div className="mu">Loading your stats…</div>;
  const n = Number(s.orders); let li = 0; LEVELS.forEach((l, i) => { if (n >= l.min) li = i; });
  const cur = LEVELS[li]; const next = LEVELS[li + 1]; const pct = next ? (n - cur.min) / (next.min - cur.min) : 1;
  const C = 2 * Math.PI * 52;
  const badges = [
    { e: "🥄", t: "First bite", d: "Place your first order", ok: n >= 1 }, { e: "🎩", t: "Hat-trick", d: "3 orders", ok: n >= 3 },
    { e: "🔟", t: "Ten out of ten", d: "10 orders", ok: n >= 10 }, { e: "🔥", t: "On fire", d: "Order 3 days in a row", ok: Number(s.streak) >= 3 },
    { e: "🧭", t: "Explorer", d: "Try 5 different dishes", ok: Number(s.distinct_items) >= 5 }, { e: "🌅", t: "Early bird", d: "Order before 9 am", ok: !!s.early_bird },
  ];
  return (<>
    <h2>Your food profile</h2>
    <div className="card profile">
      <div className="ring">
        <svg viewBox="0 0 120 120" width="132" height="132"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="9" />
          <circle cx="60" cy="60" r="52" fill="none" stroke="url(#rg)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 60 60)" style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)" }} />
          <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--g2)" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs></svg>
        <span className="lvl-emoji">{cur.emoji}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="tok" style={{ fontSize: 26 }}>{cur.name}</div>
        <div className="mu">{n} order{n === 1 ? "" : "s"}{next ? ` · ${next.min - n} more to reach ${next.name} ${next.emoji}` : " · top level reached!"}</div>
        <div className="pills">
          <span className="pill">🔥 {s.streak} day streak</span>
          {s.favorite_item && <span className="pill">❤️ Most ordered: {s.favorite_item}</span>}
          <span className="pill">🍴 {s.distinct_items} dish{Number(s.distinct_items) === 1 ? "" : "es"} tried</span>
        </div>
      </div>
    </div>
    <h2>Badges</h2>
    <div className="badges">{badges.map(b => (
      <div key={b.t} className={"bdg" + (b.ok ? " on" : "")}><span>{b.ok ? b.e : "🔒"}</span><b>{b.t}</b><small>{b.d}</small></div>))}</div>
    <div className="mu" style={{ marginTop: 12 }}>Levels and badges are just for fun. Keep ordering to unlock them.</div>
  </>);
}
