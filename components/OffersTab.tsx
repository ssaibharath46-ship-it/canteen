"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

const time = (s: string) => new Date(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function OffersTab({ canteen }: { canteen: { id: string } }) {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const [sel, setSel] = useState<Record<string, { p: number; m: number }>>({});
  const [mi, setMi] = useState(""); const [mp, setMp] = useState(10); const [mm, setMm] = useState(60);
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("offers_dashboard", { p_canteen: canteen.id });
    if (error) setErr(error.message); else { setD(data); if (data.items?.length && !mi) setMi(data.items[0].id); }
  }, [canteen.id]);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  async function start(item: string, percent: number, minutes: number, label: string) {
    setErr(""); setMsg("");
    const { error } = await supabase.rpc("create_offer", { p_item: item, p_percent: percent, p_minutes: minutes });
    if (error) setErr(error.message); else { setMsg(`${percent}% off ${label} is live for ${minutes >= 60 ? `${minutes / 60} hour${minutes > 60 ? "s" : ""}` : `${minutes} minutes`}.`); load(); }
  }
  async function end(id: string) { const { error } = await supabase.rpc("end_offer", { p_offer: id }); if (error) setErr(error.message); else { setMsg("Offer ended."); load(); } }
  const get = (id: string, sp: number) => sel[id] || { p: sp, m: 60 };

  return (<>
    {err && <div className="err">{err}</div>}{msg && <div className="ok">{msg}</div>}
    <h2>Smart suggestions to cut leftover food</h2>
    {!d ? <div className="mu">Loading…</div> : d.suggestions.length === 0 ?
      <div className="empty">No suggestions right now. When an item keeps being left over (10% or more), it appears here with a ready-made discount.</div> :
      d.suggestions.map((s: any) => { const v = get(s.item_id, s.suggested_percent); return (
        <div className="card" key={s.item_id} style={{ marginBottom: 14 }}>
          <div className="row"><b>{s.name}</b><span className="badge s-awaiting_payment">{s.rate}% left over</span></div>
          <div className="mu">On average about {s.avg_wasted} portion{s.avg_wasted === 1 ? "" : "s"} a day were left over (last 14 days, {s.days} days recorded). A short discount can clear it before it is wasted.</div>
          <div className="actions">
            <select value={v.p} onChange={e => setSel(x => ({ ...x, [s.item_id]: { ...v, p: Number(e.target.value) } }))}>{[5, 10, 15, 20, 25, 30].map(n => <option key={n} value={n}>{n}% off</option>)}</select>
            <select value={v.m} onChange={e => setSel(x => ({ ...x, [s.item_id]: { ...v, m: Number(e.target.value) } }))}>{[30, 60, 120, 180].map(n => <option key={n} value={n}>{n < 60 ? `${n} min` : `${n / 60} hour${n > 60 ? "s" : ""}`}</option>)}</select>
            <button className="p" onClick={() => start(s.item_id, v.p, v.m, s.name)}>Start {v.p}% off · {v.m < 60 ? `${v.m} min` : `${v.m / 60} hr`}</button>
          </div>
        </div>); })}

    <h2>Live offers</h2>
    {d?.active.length === 0 && <div className="empty">No offers are running.</div>}
    {d?.active.map((o: any) => <div className="card row" key={o.id} style={{ marginBottom: 10 }}>
      <span><b>{o.item}</b> <span className="badge">{o.percent}% off</span> <span className="mu">until {time(o.ends_at)}</span></span>
      <button onClick={() => end(o.id)}>End now</button></div>)}

    <h2>Start an offer yourself</h2>
    <div className="card"><div className="form" style={{ margin: 0 }}>
      <select value={mi} onChange={e => setMi(e.target.value)}>{d?.items.map((i: any) => <option key={i.id} value={i.id}>{i.name} (₹{i.price})</option>)}</select>
      <select value={mp} onChange={e => setMp(Number(e.target.value))}>{[5, 10, 15, 20, 25, 30, 40, 50].map(n => <option key={n} value={n}>{n}% off</option>)}</select>
      <select value={mm} onChange={e => setMm(Number(e.target.value))}>{[30, 60, 120, 180, 240].map(n => <option key={n} value={n}>{n < 60 ? `${n} min` : `${n / 60} hour${n > 60 ? "s" : ""}`}</option>)}</select>
      <button className="p" disabled={!mi} onClick={() => start(mi, mp, mm, d?.items.find((i: any) => i.id === mi)?.name || "item")}>Start offer</button></div>
      <div className="mu" style={{ marginTop: 8 }}>Students see the new price straight away and are charged the discounted price. It ends by itself when time is up.</div></div>
  </>);
}
