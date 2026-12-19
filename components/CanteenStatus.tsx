"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export default function CanteenStatus({ canteenId }: { canteenId: string }) {
  const [k, setK] = useState<any>(null); const [err, setErr] = useState(""); const [wait, setWait] = useState(0);
  const load = useCallback(async () => {
    const { data } = await supabase.from("canteens").select("id,name,is_open,busy_minutes").eq("id", canteenId).single();
    setK(data); setWait(data?.busy_minutes || 0);
  }, [canteenId]);
  useEffect(() => { load(); }, [load]);
  async function save(open: boolean, w: number) {
    setErr("");
    const { error } = await supabase.rpc("set_canteen_status", { p_canteen: canteenId, p_open: open, p_wait: open && w > 0 ? w : null });
    if (error) setErr(error.message); else load();
  }
  if (!k) return null;
  return (
    <div className={`card status ${k.is_open ? "open" : "closed"}`} style={{ marginBottom: 16 }}>
      <div className="row">
        <span className="rush-level"><i className="dot" />{k.is_open ? (k.busy_minutes ? `Open · pickup in about ${k.busy_minutes} min` : "Open · taking orders") : "Closed · not taking orders"}</span>
        <span className="tabs" style={{ margin: 0 }}>
          <button className={k.is_open ? "on" : ""} onClick={() => save(true, wait)}>Open</button>
          <button className={!k.is_open ? "on" : ""} onClick={() => save(false, 0)}>Closed</button>
        </span>
      </div>
      {k.is_open && <div className="actions"><span className="mu">Pickup time shown to students:</span>
        <select value={wait} onChange={e => { const w = Number(e.target.value); setWait(w); save(true, w); }}>
          <option value={0}>Don't show</option>{[5, 10, 15, 20, 30, 45, 60, 90].map(n => <option key={n} value={n}>about {n} min</option>)}</select></div>}
      {err && <div className="err">{err}</div>}
    </div>
  );
}
