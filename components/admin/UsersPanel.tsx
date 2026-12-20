"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

const ROLE: Record<string, string> = { student: "Student", faculty: "Faculty", staff: "Canteen", manager: "Canteen", college_admin: "College admin" };
const roleLabel = (u: any) => u.is_admin ? "Main admin" : !u.roles ? "No college yet" : u.roles.split(", ").map((r: string) => ROLE[r] || r).join(", ");

export default function UsersPanel({ colleges, initialCollege = "" }: { colleges: any[]; initialCollege?: string }) {
  const [q, setQ] = useState(""); const [uc, setUc] = useState(initialCollege); const [users, setUsers] = useState<any>(null);
  const [err, setErr] = useState(""); const [msg, setMsg] = useState(""); const [open, setOpen] = useState(""); const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("admin_users", { p_college: uc || null, p_search: q || null, p_limit: 300 });
    if (error) setErr(error.message); else setUsers(data);
  }, [q, uc]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function act(fn: string, args: any, ok: string) {
    setErr(""); setMsg("");
    const { data, error } = await supabase.rpc(fn, args);
    if (error) return setErr(error.message);
    setMsg(typeof data === "string" && data ? `${ok} (${data})` : ok); setOpen(""); load();
  }
  function block(u: any) { const r = window.prompt(`Block ${u.email}?\nThey will be signed out and can't use the app. Reason (optional):`, ""); if (r !== null) act("admin_block_user", { p_user: u.id, p_block: true, p_reason: r }, "Account blocked"); }
  function unblock(u: any) { if (confirm(`Unblock ${u.email}?`)) act("admin_block_user", { p_user: u.id, p_block: false }, "Account unblocked"); }
  function del(u: any) {
    const t = window.prompt(`DELETE ${u.email}?\nThis cannot be undone. Orders and payment records are kept for accounting, but their personal details are removed.\n\nType the email to confirm:`, "");
    if (t) act("admin_delete_user", { p_user: u.id, p_confirm_email: t }, "Account deleted");
  }

  return (<>
    <div className="form">
      <input placeholder="Search name, email or student ID" value={q} onChange={e => setQ(e.target.value)} style={{ minWidth: 260 }} />
      <select value={uc} onChange={e => setUc(e.target.value)}><option value="">All colleges</option>{colleges.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </div>
    {err && <div className="err">{err}</div>}{msg && <div className="ok">{msg}</div>}
    <div className="mu" style={{ marginBottom: 8 }}>{users ? `${users.total} user${users.total === 1 ? "" : "s"}${users.users.length < users.total ? ` (showing the newest ${users.users.length})` : ""}` : "Loading…"}</div>
    <div className="card" style={{ overflowX: "auto" }}><table>
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>College</th><th>Canteen</th><th>Student ID</th><th>Orders</th><th>Joined</th><th>Last login</th><th>Actions</th></tr></thead>
      <tbody>{users?.users.length === 0 && <tr><td className="mu">No users found</td></tr>}
        {users?.users.map((u: any) => <>
          <tr key={u.id}>
            <td>{u.full_name || "—"}</td>
            <td>{u.email}{!u.confirmed && <span className="badge" style={{ color: "#fbbf24", marginLeft: 6 }}>unconfirmed</span>}{u.is_blocked && <span className="badge s-cancelled" style={{ marginLeft: 6 }} title={u.block_reason || ""}>blocked</span>}
              {u.admin_note && <div className="mu" title={u.admin_note}>📝 {u.admin_note.length > 40 ? u.admin_note.slice(0, 40) + "…" : u.admin_note}</div>}</td>
            <td><span className="badge">{roleLabel(u)}</span></td><td>{u.colleges || "—"}</td><td>{u.canteens || "—"}</td><td>{u.student_id || "—"}</td>
            <td>{u.orders}</td><td className="mu">{new Date(u.created_at).toLocaleDateString()}</td><td className="mu">{u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString() : "Never"}</td>
            <td style={{ whiteSpace: "nowrap" }}>{u.is_admin ? <span className="mu">—</span> : <>
              <button style={{ minHeight: 34, padding: "4px 10px" }} onClick={() => { setOpen(open === u.id ? "" : u.id); setNote(u.admin_note || ""); }}>Note</button>{" "}
              {u.is_blocked ? <button style={{ minHeight: 34, padding: "4px 10px" }} onClick={() => unblock(u)}>Unblock</button> : <button style={{ minHeight: 34, padding: "4px 10px" }} onClick={() => block(u)}>Block</button>}{" "}
              <button style={{ minHeight: 34, padding: "4px 10px", color: "var(--bad)" }} onClick={() => del(u)}>Delete</button></>}</td>
          </tr>
          {open === u.id && <tr key={u.id + "n"}><td colSpan={10}><div className="form" style={{ margin: 0 }}>
            <input value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder="Private note about this user (only admins can see it)" style={{ flex: 1, minWidth: 240 }} />
            <button className="p" onClick={() => act("admin_set_user_note", { p_user: u.id, p_note: note }, "Note saved")}>Save note</button>
            <button onClick={() => setOpen("")}>Cancel</button></div>
            {u.block_reason && <div className="mu" style={{ marginTop: 6 }}>Blocked because: {u.block_reason}</div>}</td></tr>}
        </>)}</tbody></table></div>
    <div className="mu" style={{ marginTop: 8 }}>Blocking signs the person out and removes their access straight away. You can unblock later. Delete is permanent. Main-admin accounts and your own account cannot be blocked or deleted.</div>
  </>);
}
