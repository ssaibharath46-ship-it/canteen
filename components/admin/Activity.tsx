"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const LABEL: Record<string, string> = {
  college_created: "Added college", college_suspended: "Suspended college", college_reactivated: "Reactivated college",
  payments_switched_on: "Switched online payment ON", payments_switched_off: "Switched online payment OFF", college_email_ending_changed: "Changed college email ending",
  canteen_created: "Added canteen", canteen_hidden: "Hid canteen", canteen_shown: "Showed canteen",
  canteen_login_created: "Created canteen login", canteen_login_removed: "Removed canteen login", password_reset: "Reset password",
  user_blocked: "Blocked user", user_unblocked: "Unblocked user", user_deleted: "Deleted user", note_updated: "Edited admin note", refund_issued: "Refunded an order",
};
const BAD = ["college_suspended", "user_blocked", "user_deleted", "canteen_login_removed", "payments_switched_off", "refund_issued"];

export default function Activity() {
  const [rows, setRows] = useState<any[] | null>(null); const [q, setQ] = useState(""); const [err, setErr] = useState("");
  useEffect(() => {
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("admin_audit_list", { p_limit: 300, p_search: q || null });
      if (error) setErr(error.message); else setRows(data);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  return (<>
    <div className="form"><input placeholder="Search by who, what or which account" value={q} onChange={e => setQ(e.target.value)} style={{ minWidth: 280 }} /></div>
    {err && <div className="err">{err}</div>}
    <div className="card" style={{ overflowX: "auto" }}><table>
      <thead><tr><th>When</th><th>Who</th><th>What</th><th>On</th><th>Details</th></tr></thead>
      <tbody>{rows && rows.length === 0 && <tr><td className="mu">No activity recorded yet</td></tr>}
        {rows?.map((a, i) => <tr key={i}><td className="mu">{new Date(a.created_at).toLocaleString()}</td><td>{a.actor_email || "—"}</td>
          <td><span className={`badge ${BAD.includes(a.action) ? "s-cancelled" : ""}`}>{LABEL[a.action] || a.action}</span></td>
          <td>{a.target_label || "—"}</td><td className="mu">{a.detail || ""}</td></tr>)}</tbody></table>
      <div className="mu" style={{ marginTop: 8 }}>Shows actions taken by main admins from this dashboard. Records cannot be edited or deleted here.</div></div>
  </>);
}
