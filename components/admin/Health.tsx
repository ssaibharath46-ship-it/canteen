"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

const Dot = ({ ok }: { ok: boolean | null }) => <i style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", marginRight: 10, background: ok === null ? "#8fb3a3" : ok ? "#34d399" : "#f87171", boxShadow: ok === null ? "none" : `0 0 10px ${ok ? "#34d399" : "#f87171"}` }} />;

export default function Health() {
  const [h, setH] = useState<any>(null); const [srv, setSrv] = useState<any>(null); const [err, setErr] = useState(""); const [loading, setLoading] = useState(false); const [at, setAt] = useState<Date | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setErr("");
    const [a, s] = await Promise.all([supabase.rpc("admin_health"), supabase.auth.getSession()]);
    if (a.error) setErr(a.error.message); else setH(a.data);
    try { const r = await fetch("/api/admin/health", { headers: { Authorization: `Bearer ${s.data.session?.access_token}` }, cache: "no-store" }); setSrv(await r.json()); } catch { setSrv(null); }
    setAt(new Date()); setLoading(false);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);

  const rz = srv?.razorpay;
  const rzOk = rz ? (rz.configured ? !!rz.valid : false) : null;
  const rzText = !rz ? "Checking…" : !rz.configured ? "Not set up: add the Razorpay keys in Vercel" : rz.valid ? `Connected (${rz.mode} mode). The keys are accepted.` : `Razorpay is rejecting the keys: ${rz.message || "check them in Vercel"}`;
  const wh = srv ? (srv.webhookSecret ? (h?.webhook_last ? `Working. Last event ${new Date(h.webhook_last).toLocaleString()}` : "Secret is set. No events received yet") : "Not set up. Payments still complete when the student pays, but failed or closed-window payments are not reported") : "Checking…";
  const whOk = srv ? (srv.webhookSecret ? true : false) : null;

  return (<>
    <div className="row" style={{ marginTop: 0 }}><span className="mu">{at ? `Updated ${at.toLocaleTimeString()}` : ""}</span><button onClick={load} disabled={loading}>{loading ? "Checking…" : "Check again"}</button></div>
    {err && <div className="err">{err}</div>}
    <h2>Services</h2>
    <div className="card">
      <div className="row"><span><Dot ok={rzOk} /><b>Razorpay</b></span><span className="mu" style={{ textAlign: "right" }}>{rzText}</span></div>
      <div className="row"><span><Dot ok={whOk} /><b>Razorpay webhook</b></span><span className="mu" style={{ textAlign: "right" }}>{wh}</span></div>
      <div className="row"><span><Dot ok={srv ? !!srv.serverSecret : null} /><b>Payments server secret</b></span><span className="mu">{srv ? (srv.serverSecret ? "Set" : "Missing. Payments cannot complete") : "Checking…"}</span></div>
      <div className="row"><span><Dot ok={srv ? !!srv.push : null} /><b>Ready alerts (push)</b></span><span className="mu" style={{ textAlign: "right" }}>{srv ? (srv.push ? `${h?.push_subscriptions ?? 0} device(s) subscribed · ${h?.push_ok ?? 0} sent, ${h?.push_bad ?? 0} failed (recent)` : "Keys missing in Vercel") : "Checking…"}</span></div>
      <div className="row"><span><Dot ok={h ? true : null} /><b>Database</b></span><span className="mu">{h ? `Online · ${h.users_total} users · ${h.orders_today} orders today` : "Checking…"}</span></div>
    </div>
    {h && <>
      <h2>Payments, last 24 hours</h2>
      <div className="stats">
        <div className="card stat"><span className="mu">Paid</span><b>{h.paid_24h_count}</b><span className="mu">₹{Number(h.paid_24h_amount).toLocaleString("en-IN")}</span></div>
        <div className="card stat"><span className="mu">Failed payments</span><b style={h.failed_24h > 0 ? { color: "var(--bad)" } : {}}>{h.failed_24h}</b></div>
        <div className="card stat"><span className="mu">Expired unpaid</span><b>{h.expired_24h}</b></div>
        <div className="card stat"><span className="mu">Refunded</span><b>{h.refunded_24h}</b></div>
        <div className="card stat"><span className="mu">Stuck waiting 20+ min</span><b style={h.stuck_awaiting > 0 ? { color: "var(--warn)" } : {}}>{h.stuck_awaiting}</b></div>
      </div>
      <h2>Errors, last 24 hours</h2>
      <div className="card">
        <div className="row"><span><Dot ok={h.errors_24h === 0} /><b>{h.errors_24h === 0 ? "No errors recorded" : `${h.errors_24h} error${h.errors_24h === 1 ? "" : "s"} recorded`}</b></span>
          <span className="mu">{h.errors_by_source.map((s: any) => `${s.source}: ${s.count}`).join(" · ")}</span></div>
        {h.recent_errors.length > 0 && <div style={{ overflowX: "auto" }}><table><thead><tr><th>When</th><th>Where</th><th>What happened</th></tr></thead><tbody>
          {h.recent_errors.map((e: any, i: number) => <tr key={i}><td className="mu">{new Date(e.created_at).toLocaleString()}</td><td><span className="badge s-cancelled">{e.source}</span></td><td>{e.message}</td></tr>)}</tbody></table></div>}
        <div className="mu" style={{ marginTop: 8 }}>Covers payment, refund, webhook and alert problems reported by the server. Page-display errors in a student's browser are not included.</div>
      </div>
    </>}
  </>);
}
