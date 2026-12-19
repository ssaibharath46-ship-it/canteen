"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Aurora from "@/components/Aurora";
import CountUp from "@/components/CountUp";

const genPass = () => {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const v = new Uint32Array(10); crypto.getRandomValues(v);
  return Array.from(v, x => a[x % a.length]).join("");
};

const roleLabel = (u: any) => u.is_admin ? "Main admin" : !u.roles ? "No college yet" :
  u.roles.split(", ").map((r: string) => ({ student: "Student", faculty: "Faculty", staff: "Canteen", manager: "Canteen", college_admin: "College admin" } as any)[r] || r).join(", ");

export default function MainAdmin() {
  const r = useRouter();
  const [ov, setOv] = useState<any>(null); const [sel, setSel] = useState<string>(""); const [d, setD] = useState<any>(null);
  const [st, setSt] = useState<any>(null); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const [creds, setCreds] = useState<any>(null);
  const [tab, setTab] = useState("colleges"); const [users, setUsers] = useState<any>(null);
  const [q, setQ] = useState(""); const [uc, setUc] = useState("");
  const [name, setName] = useState(""); const [slug, setSlug] = useState(""); const [dom, setDom] = useState("");

  const loadOv = useCallback(async () => {
    const { data, error } = await supabase.rpc("platform_overview"); if (error) setErr(error.message); else setOv(data);
  }, []);
  const loadD = useCallback(async (id: string) => {
    const { data, error } = await supabase.rpc("admin_college_detail", { p_college: id }); if (error) setErr(error.message); else setD(data);
  }, []);
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return r.push("/login");
      const { data: ok } = await supabase.rpc("is_platform_admin"); if (!ok) return r.push("/login");
      loadOv();
    });
    fetch("/api/payments/status").then(x => x.json()).then(setSt).catch(() => {});
  }, []);
  useEffect(() => { if (sel) loadD(sel); else setD(null); }, [sel]);
  useEffect(() => {
    if (tab !== "users") return;
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("admin_users", { p_college: uc || null, p_search: q || null, p_limit: 300 });
      if (error) setErr(error.message); else setUsers(data);
    }, 250);
    return () => clearTimeout(t);
  }, [tab, q, uc]);

  async function run(fn: string, args: any, ok: string, after?: () => void) {
    setErr(""); setMsg("");
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setErr(error.message); return null; }
    setMsg(ok); loadOv(); if (sel) loadD(sel); after?.(); return data;
  }
  async function createCollege(e: React.FormEvent) {
    e.preventDefault();
    const id = await run("create_college", { p_name: name, p_slug: slug, p_admin_email: null }, "College created");
    if (id && dom.trim()) await supabase.rpc("admin_set_email_domain", { p_college: id, p_domain: dom });
    if (id) { setName(""); setSlug(""); setDom(""); loadOv(); }
  }
  const ready = st?.keys && st?.serverSecret;

  return (
    <div className="wrap">
      <Aurora />
      <header><h1>Canteen<span>AI</span> <span className="mu">· Main admin</span></h1>
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}>Sign out</button></header>
      {err && <div className="err">{err}</div>}{msg && <div className="mu">{msg}</div>}
      {creds && <div className="card" style={{ borderColor: "var(--g)", marginBottom: 14 }}>
        <b>Login created. Give these to the canteen head:</b>
        <div className="mu" style={{ margin: "6px 0" }}>{creds.college} · {creds.canteen}</div>
        <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{`Website: ${window.location.origin}\nEmail: ${creds.email}\nPassword: ${creds.password}`}</pre>
        <div className="row"><button onClick={() => navigator.clipboard.writeText(`Website: ${window.location.origin}\nEmail: ${creds.email}\nPassword: ${creds.password}`)}>Copy</button>
          <button onClick={() => setCreds(null)}>Done</button></div>
        <div className="mu">The password is shown only now. You can reset it later if it's lost.</div></div>}

      {!sel && <div className="tabs">
        <button className={tab === "colleges" ? "on" : ""} onClick={() => setTab("colleges")}>Colleges</button>
        <button className={tab === "users" ? "on" : ""} onClick={() => setTab("users")}>Users</button>
        <button className={tab === "refunds" ? "on" : ""} onClick={() => setTab("refunds")}>Refunds</button></div>}

      {!sel && tab === "refunds" && <Refunds />}

      {!sel && tab === "users" && <>
        <div className="form">
          <input placeholder="Search name, email or student ID" value={q} onChange={e => setQ(e.target.value)} style={{ minWidth: 260 }} />
          <select value={uc} onChange={e => setUc(e.target.value)}>
            <option value="">All colleges</option>{ov?.colleges.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </div>
        <div className="mu" style={{ marginBottom: 8 }}>{users ? `${users.total} user${users.total === 1 ? "" : "s"}${users.users.length < users.total ? ` (showing the newest ${users.users.length})` : ""}` : "Loading…"}</div>
        <div className="card" style={{ overflowX: "auto" }}><table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>College</th><th>Canteen</th><th>Student ID</th><th>Orders</th><th>Joined</th><th>Last login</th></tr></thead>
          <tbody>{users?.users.length === 0 && <tr><td className="mu">No users found</td></tr>}
            {users?.users.map((u: any) => <tr key={u.id}>
              <td>{u.full_name || "—"}</td><td>{u.email}{!u.confirmed && <span className="badge" style={{ color: "#fbbf24", marginLeft: 6 }}>unconfirmed</span>}</td>
              <td><span className="badge">{roleLabel(u)}</span></td><td>{u.colleges || "—"}</td><td>{u.canteens || "—"}</td><td>{u.student_id || "—"}</td>
              <td>{u.orders}</td><td className="mu">{new Date(u.created_at).toLocaleDateString()}</td>
              <td className="mu">{u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString() : "Never"}</td></tr>)}</tbody></table></div>
      </>}

      {!sel && tab === "colleges" && ov && <>
        <div className="stats">
          <div className="card stat"><span className="mu">Colleges</span><b><CountUp to={ov.colleges.length} /></b></div>
          <div className="card stat"><span className="mu">Users</span><b><CountUp to={ov.total_users} /></b></div>
          <div className="card stat"><span className="mu">Orders</span><b><CountUp to={ov.total_orders} /></b></div>
          <div className="card stat"><span className="mu">Revenue</span><b><CountUp to={ov.total_revenue} prefix="₹" /></b></div>
        </div>
        <h2>Colleges</h2>
        <div className="card" style={{ overflowX: "auto" }}><table><thead><tr><th>College</th><th>Canteens</th><th>Users</th><th>Orders</th><th>Revenue</th><th>Status</th><th /></tr></thead><tbody>
          {ov.colleges.map((c: any) => <tr key={c.id}><td><b>{c.name}</b></td><td>{c.canteens}</td><td>{c.members}</td><td>{c.orders}</td><td>₹{c.revenue}</td>
            <td><span className="badge">{c.status}</span></td><td><button className="p" onClick={() => setSel(c.id)}>Manage</button></td></tr>)}</tbody></table></div>
        <h2>Add a college</h2>
        <form className="form card" onSubmit={createCollege}>
          <input placeholder="College name" value={name} onChange={e => setName(e.target.value)} required />
          <input placeholder="short code (e.g. anits)" value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} required pattern="[a-z0-9-]{2,40}" />
          <input placeholder="College email ending (optional, e.g. anits.edu.in)" value={dom} onChange={e => setDom(e.target.value)} style={{ minWidth: 280 }} />
          <button className="p">Add college</button>
        </form>
        <div className="mu">If you set an email ending, only students with that email can sign up to the college.</div>
      </>}

      {sel && d && <>
        <p><button onClick={() => setSel("")}>← All colleges</button></p>
        <h2 style={{ marginTop: 0 }}>{d.name} <span className="badge">{d.status}</span></h2>
        <div className="stats">
          <div className="card stat"><span className="mu">Students</span><b><CountUp to={d.students} /></b></div>
          <div className="card stat"><span className="mu">Canteens</span><b><CountUp to={d.canteens.length} /></b></div>
          <div className="card stat"><span className="mu">Paid online</span><b><CountUp to={d.paid_total} prefix="₹" /></b></div>
        </div>

        <div className="row"><span /><button onClick={() => { setUc(sel); setTab("users"); setSel(""); }}>View this college's users →</button></div>
        <h2>College settings</h2>
        <div className="card">
          <EmailDomain value={d.email_domain} onSave={v => run("admin_set_email_domain", { p_college: sel, p_domain: v }, "Email ending saved")} />
          <div className="row"><span>Online payment (Razorpay)</span>
            <button onClick={() => run("set_payments_enabled", { p_college: sel, p_enabled: !d.payments_enabled }, "Payment setting changed")}>{d.payments_enabled ? "On" : "Off"}</button></div>
          <div className="mu">{ready ? "Razorpay is connected." : "Razorpay is not fully set up yet. Don't switch payments on until it is."}
            {d.awaiting_count > 0 ? ` ${d.awaiting_count} order(s) waiting for payment.` : ""}</div>
          <div className="row"><span>College access</span>
            <button onClick={() => run("set_college_status", { p_college: sel, p_status: d.status === "active" ? "suspended" : "active" }, "College status changed")}>{d.status === "active" ? "Suspend" : "Reactivate"}</button></div>
        </div>

        <h2>Canteens</h2>
        {d.canteens.length === 0 && <div className="card mu">No canteens yet. Add the first one below.</div>}
        {d.canteens.map((k: any) => <Canteen key={k.id} k={k} college={d.name}
          onCreate={async (email, pw, nm) => { const id = await run("admin_create_canteen_account", { p_canteen: k.id, p_email: email, p_password: pw, p_name: nm }, "Canteen login created");
            if (id) setCreds({ college: d.name, canteen: k.name, email: email.trim().toLowerCase(), password: pw }); return !!id; }}
          onReset={async (uid, email) => { const pw = genPass(); const ok = await run("admin_reset_canteen_password", { p_user: uid, p_password: pw }, "Password reset");
            if (ok !== null) setCreds({ college: d.name, canteen: k.name, email, password: pw }); }}
          onRemove={uid => { if (confirm("Remove this canteen login? They will no longer be able to sign in.")) run("admin_remove_canteen_account", { p_user: uid }, "Login removed"); }}
          onToggle={() => run("admin_set_canteen_active", { p_canteen: k.id, p_active: !k.is_active }, "Canteen updated")} />)}
        <AddCanteen onAdd={(n, l) => run("admin_create_canteen", { p_college: sel, p_name: n, p_location: l }, "Canteen added")} />
      </>}
    </div>
  );
}

function EmailDomain({ value, onSave }: { value: string | null; onSave: (v: string) => void }) {
  const [v, setV] = useState(value || "");
  return <div className="form"><input placeholder="Student email ending, e.g. college.edu.in" value={v} onChange={e => setV(e.target.value)} style={{ minWidth: 260 }} />
    <button onClick={() => onSave(v)}>Save email ending</button></div>;
}

function AddCanteen({ onAdd }: { onAdd: (n: string, l: string) => void }) {
  const [n, setN] = useState(""); const [l, setL] = useState("");
  return <><h2>Add a canteen</h2><form className="form card" onSubmit={e => { e.preventDefault(); onAdd(n, l); setN(""); setL(""); }}>
    <input placeholder="Canteen name" value={n} onChange={e => setN(e.target.value)} required />
    <input placeholder="Location (optional)" value={l} onChange={e => setL(e.target.value)} />
    <button className="p">Add canteen</button></form></>;
}

function Canteen({ k, college, onCreate, onReset, onRemove, onToggle }: any) {
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [nm, setNm] = useState(""); const [open, setOpen] = useState(false);
  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <div className="row"><span><b>{k.name}</b> <span className="mu">{k.location}</span></span>
        <span className="mu">{k.orders} orders · ₹{k.revenue}</span></div>
      <div className="row"><span className="badge" style={k.is_active ? {} : { color: "#fbbf24" }}>{k.is_active ? "Open" : "Hidden from students"}</span>
        <button onClick={onToggle}>{k.is_active ? "Hide" : "Show"}</button></div>
      <h2 style={{ margin: "12px 0 6px" }}>Logins for this canteen</h2>
      {k.accounts.length === 0 && <div className="mu">No login yet. Create one and give it to the canteen head.</div>}
      {k.accounts.map((a: any) => <div className="row" key={a.user_id}><span>{a.email}</span>
        <span><button onClick={() => onReset(a.user_id, a.email)}>New password</button> <button onClick={() => onRemove(a.user_id)}>Remove</button></span></div>)}
      {!open ? <button className="p" onClick={() => { setOpen(true); setPw(genPass()); }}>Create canteen login</button> :
        <form className="form" onSubmit={async e => { e.preventDefault(); if (await onCreate(email, pw, nm)) { setOpen(false); setEmail(""); setNm(""); } }}>
          <input type="email" placeholder="Canteen head's email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input placeholder="Name (optional)" value={nm} onChange={e => setNm(e.target.value)} />
          <input value={pw} onChange={e => setPw(e.target.value)} minLength={8} required style={{ width: 150 }} />
          <button type="button" onClick={() => setPw(genPass())}>New random</button>
          <button className="p">Create</button> <button type="button" onClick={() => setOpen(false)}>Cancel</button></form>}
    </div>
  );
}

function Refunds() {
  const [rows, setRows] = useState<any[] | null>(null); const [q, setQ] = useState(""); const [err, setErr] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("admin_recent_payments", { p_limit: 200 }); if (error) setErr(error.message); else setRows(data);
  }, []);
  useEffect(() => { load(); }, [load]);
  async function refund(o: any) {
    if (!confirm(`Refund ₹${o.total} to ${o.student_name || "this student"} (token #${o.token_number})? This sends the money back through Razorpay and cannot be undone.`)) return;
    setErr(""); setMsg(""); setBusy(o.order_id);
    const { data: s } = await supabase.auth.getSession();
    const res = await fetch("/api/admin/refund", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token}` }, body: JSON.stringify({ orderId: o.order_id }) });
    const j = await res.json().catch(() => ({})); setBusy("");
    if (!res.ok) return setErr(j.error || "Refund failed");
    setMsg(j.note || `Refund started${j.refund_id ? ` (${j.refund_id})` : ""}. The student usually receives it in 5-7 working days.`); load();
  }
  const f = (rows || []).filter(o => !q || [o.student_name, o.student_id, o.college, o.canteen, String(o.token_number)].join(" ").toLowerCase().includes(q.toLowerCase()));
  return (<>
    <div className="form"><input placeholder="Search by student name, ID, college or token" value={q} onChange={e => setQ(e.target.value)} style={{ minWidth: 280 }} /></div>
    {err && <div className="err">{err}</div>}{msg && <div className="ok">{msg}</div>}
    <div className="card" style={{ overflowX: "auto" }}><table>
      <thead><tr><th>Token</th><th>Student</th><th>College · Canteen</th><th>Amount</th><th>Payment</th><th>Time</th><th /></tr></thead>
      <tbody>{rows && f.length === 0 && <tr><td className="mu">No paid orders found</td></tr>}
        {f.map(o => <tr key={o.order_id}><td>#{o.token_number}</td><td>{o.student_name || "—"}<div className="mu">{o.student_id || ""}</div></td><td>{o.college} · {o.canteen}</td><td>₹{o.total}</td>
          <td><span className={`badge ${o.payment_status === "refunded" ? "s-cancelled" : ""}`}>{o.payment_status}</span></td>
          <td className="mu">{new Date(o.created_at).toLocaleString()}</td>
          <td>{o.payment_status === "paid" && <button disabled={busy === o.order_id} onClick={() => refund(o)}>{busy === o.order_id ? "Refunding…" : "Refund"}</button>}</td></tr>)}</tbody></table>
      <div className="mu" style={{ marginTop: 8 }}>Refunds return the full amount to the student's original payment method through Razorpay. Demo orders are not listed.</div></div></>);
}
