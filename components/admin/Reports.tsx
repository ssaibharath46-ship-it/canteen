"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { downloadCSV, downloadXLSX } from "@/lib/download";

const ist = (d: Date) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export default function Reports({ colleges }: { colleges: any[] }) {
  const today = new Date();
  const [from, setFrom] = useState(ist(new Date(today.getTime() - 29 * 86400000))); const [to, setTo] = useState(ist(today));
  const [college, setCollege] = useState(""); const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(""); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");

  async function run(kind: "users" | "orders" | "sales", fmt: "csv" | "xlsx") {
    setErr(""); setMsg(""); setBusy(kind + fmt);
    const args: any = kind === "users" ? { p_college: college || null } : { p_from: from, p_to: to, p_college: college || null, p_demo: demo };
    const { data, error } = await supabase.rpc(`admin_export_${kind}`, args);
    if (error) { setBusy(""); return setErr(error.message); }
    const rows = (data as any[]) || [];
    if (!rows.length) { setBusy(""); return setMsg("Nothing to download for these filters."); }
    const label = `canteenai-${kind}-${kind === "users" ? ist(new Date()) : `${from}_to_${to}`}`;
    try { fmt === "csv" ? downloadCSV(label, rows) : await downloadXLSX(label, rows); setMsg(`Downloaded ${rows.length.toLocaleString("en-IN")} row${rows.length === 1 ? "" : "s"}.`); }
    catch (e: any) { setErr(e?.message || "Download failed"); }
    setBusy("");
  }
  const Card = ({ k, title, text, dates }: { k: "users" | "orders" | "sales"; title: string; text: string; dates: boolean }) => (
    <div className="card"><b>{title}</b><div className="mu" style={{ margin: "6px 0 12px" }}>{text}</div>
      <div className="actions">
        <button className="p" disabled={!!busy} onClick={() => run(k, "xlsx")}>{busy === k + "xlsx" ? "Preparing…" : "Excel (.xlsx)"}</button>
        <button disabled={!!busy} onClick={() => run(k, "csv")}>{busy === k + "csv" ? "Preparing…" : "CSV"}</button>
      </div>{!dates && <div className="mu" style={{ marginTop: 8 }}>Date range is not used for this one.</div>}</div>
  );
  return (<>
    <h2 style={{ marginTop: 0 }}>Filters</h2>
    <div className="card"><div className="form" style={{ margin: 0 }}>
      <label className="mu">From<br /><input type="date" value={from} max={to} onChange={e => setFrom(e.target.value)} /></label>
      <label className="mu">To<br /><input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} /></label>
      <label className="mu">College<br /><select value={college} onChange={e => setCollege(e.target.value)}><option value="">All colleges</option>{colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="mu" style={{ alignSelf: "end", display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={demo} onChange={e => setDemo(e.target.checked)} style={{ minHeight: "auto" }} />Include demo data</label></div></div>
    {err && <div className="err">{err}</div>}{msg && <div className="ok">{msg}</div>}
    <h2>Downloads</h2>
    <div className="grid">
      <Card k="users" title="Users" text="Name, email, role, college, canteen, student ID, orders, status and your notes." dates={false} />
      <Card k="orders" title="Orders" text="Every order: date, student, items, amount, payment status, payment and refund reference." dates />
      <Card k="sales" title="Sales summary" text="Daily totals per college and canteen: orders, items sold, revenue, paid online, refunded." dates />
    </div>
    <div className="mu" style={{ marginTop: 12 }}>Dates are India time. Reports exclude demo data unless you tick the box. Exports are capped at 20,000 rows.</div>
  </>);
}
