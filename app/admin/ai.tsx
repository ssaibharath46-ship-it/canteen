"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const dayName = (d: string) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
const hr = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;

export default function AITab({ canteens }: { canteens: any[] }) {
  const [cid, setCid] = useState(""); const [d, setD] = useState<any>(null);
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  useEffect(() => { if (!cid && canteens[0]) setCid(canteens[0].id); }, [canteens]);
  useEffect(() => {
    if (!cid) return; setLoading(true); setErr("");
    supabase.rpc("ai_dashboard", { p_canteen: cid, p_days: 14 }).then(({ data, error }) => {
      setLoading(false); if (error) setErr(error.message); else setD(data);
    });
  }, [cid]);

  const dates: string[] = d ? Array.from(new Set(d.forecasts.map((f: any) => f.date))) as string[] : [];
  const items: string[] = d ? Array.from(new Set(d.forecasts.map((f: any) => f.item))) as string[] : [];
  const cell = (item: string, date: string) => d.forecasts.find((f: any) => f.item === item && f.date === date);
  const tomorrow = dates[1];
  const maxPeak = Math.max(1, ...(d?.peak_hours || []).map((p: any) => Number(p.avg_orders)));
  const acc = d?.accuracy;

  return (<>
    <select value={cid} onChange={e => setCid(e.target.value)}>{canteens.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    {err && <div className="err">{err}</div>}{loading && <div className="mu">Crunching the numbers…</div>}
    {d && <>
      <h2>Demand forecast — what to prepare</h2>
      <div className="card" style={{ overflowX: "auto" }}><table>
        <thead><tr><th>Item</th>{dates.map(x => <th key={x} style={x === tomorrow ? { color: "var(--g)" } : {}}>{dayName(x)}</th>)}<th>Prep tomorrow</th></tr></thead>
        <tbody>{items.map(it => <tr key={it}><td><b>{it}</b></td>
          {dates.map(x => { const c = cell(it, x); return <td key={x} title={`likely ${c.low}–${c.high}`}>{Math.round(c.predicted)}</td>; })}
          <td><span className="badge">{tomorrow ? cell(it, tomorrow)?.prep : "-"} portions</span></td></tr>)}</tbody></table>
        <div className="mu" style={{ marginTop: 8 }}>Hover a number to see the likely range. "Prep" adds a 5% safety buffer.
          {d.forecasts.some((f: any) => f.method !== "seasonal_blend") && " Some items have too little history, so those use a simple average."}</div></div>

      <h2>How accurate is it?</h2>
      <div className="stats">
        <div className="card stat"><span className="mu">Our model's error (14-day test)</span><b>{acc?.model_wape ?? "–"}%</b></div>
        <div className="card stat"><span className="mu">Simple 7-day average</span><b style={{ color: "var(--mu)" }}>{acc?.baseline_wape ?? "–"}%</b></div>
        <div className="card stat"><span className="mu">Avg miss per item/day</span><b>{acc?.model_mae ?? "–"}</b></div>
      </div>
      <div className="mu" style={{ marginTop: 6 }}>Back-tested on past days using only data available before each day. Lower is better.</div>

      <h2>Food waste (last 14 days)</h2>
      {d.waste.length === 0 ? <div className="card mu">No waste records yet. Kitchen staff record what they prepared at closing time; the system works out what was left over.</div> : <>
        <div className="stats">
          <div className="card stat"><span className="mu">Waste rate</span><b>{d.waste_totals.rate}%</b></div>
          <div className="card stat"><span className="mu">Portions wasted</span><b>{d.waste_totals.wasted}</b></div>
          <div className="card stat"><span className="mu">Value wasted (at menu price)</span><b>₹{Math.round(d.waste_totals.value)}</b></div>
        </div>
        <div className="card" style={{ marginTop: 12, overflowX: "auto" }}><table>
          <thead><tr><th>Item</th><th>Avg prepared</th><th>Sold</th><th>Wasted</th><th>Rate</th><th>Suggestion</th></tr></thead>
          <tbody>{d.waste.map((w: any) => <tr key={w.name}><td>{w.name}</td><td>{w.avg_prepared}/day</td><td>{w.sold}</td><td>{w.wasted}</td>
            <td><span className="badge" style={Number(w.rate) > 10 ? { color: "#fbbf24" } : {}}>{w.rate}%</span></td>
            <td className="mu">{Number(w.rate) > 10 && w.tomorrow_prep ? `Tomorrow prepare ~${w.tomorrow_prep} instead of ${w.avg_prepared}` : "On track"}</td></tr>)}</tbody></table>
          <div className="mu" style={{ marginTop: 8 }}>Suggestions are for the manager to approve. Nothing changes automatically.</div></div></>}

      <h2>Busiest hours (average orders per day)</h2>
      <div className="card">{d.peak_hours.length === 0 ? <span className="mu">Not enough orders yet.</span> :
        <div className="bars">{d.peak_hours.map((p: any) => <div key={p.hour} style={{ flex: 1, textAlign: "center" }}>
          <div className="bar" title={`${p.avg_orders} orders`} style={{ height: `${(Number(p.avg_orders) / maxPeak) * 100}px` }} />
          <div className="mu" style={{ fontSize: 11 }}>{hr(p.hour)}</div></div>)}</div>}</div>
    </>}
  </>);
}
