"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Super() {
  const r = useRouter();
  const [ov, setOv] = useState<any>(null);
  const [name, setName] = useState(""); const [slug, setSlug] = useState(""); const [email, setEmail] = useState("");
  const [err, setErr] = useState(""); const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("platform_overview");
    if (error) { setErr(error.message); return; } setOv(data);
  }, []);
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return r.push("/");
      const { data: ok } = await supabase.rpc("is_platform_admin");
      if (!ok) return r.push("/"); load();
    });
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setMsg("");
    const { error } = await supabase.rpc("create_college", { p_name: name, p_slug: slug, p_admin_email: email });
    if (error) return setErr(error.message);
    setMsg("College created"); setName(""); setSlug(""); setEmail(""); load();
  }
  async function togglePay(c: any) {
    setErr("");
    const { error } = await supabase.rpc("set_payments_enabled", { p_college: c.id, p_enabled: !c.payments_enabled });
    if (error) setErr(error.message); else load();
  }
  async function toggle(c: any) {
    setErr("");
    const { error } = await supabase.rpc("set_college_status", { p_college: c.id, p_status: c.status === "active" ? "suspended" : "active" });
    if (error) setErr(error.message); else load();
  }
  return (
    <div className="wrap">
      <header><h1>Canteen<span>AI</span> <span className="mu">· Platform admin</span></h1>
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/"); }}>Sign out</button></header>
      {err && <div className="err">{err}</div>}{msg && <div className="mu">{msg}</div>}
      {ov && <>
        <div className="stats">
          <div className="card stat"><span className="mu">Colleges</span><b>{ov.colleges.length}</b></div>
          <div className="card stat"><span className="mu">Users</span><b>{ov.total_users}</b></div>
          <div className="card stat"><span className="mu">Orders</span><b>{ov.total_orders}</b></div>
          <div className="card stat"><span className="mu">Revenue</span><b>₹{ov.total_revenue}</b></div>
        </div>
        <h2>Colleges</h2>
        <div className="card"><table><thead><tr><th>College</th><th>Canteens</th><th>Members</th><th>Orders</th><th>Revenue</th><th>Status</th><th>Payments</th><th /></tr></thead><tbody>
          {ov.colleges.map((c: any) => <tr key={c.id}><td><b>{c.name}</b> <span className="mu">/{c.slug}</span></td>
            <td>{c.canteens}</td><td>{c.members}</td><td>{c.orders}</td><td>₹{c.revenue}</td>
            <td><span className="badge">{c.status}</span></td>
            <td><button onClick={() => togglePay(c)}>{c.payments_enabled ? "On" : "Off"}</button></td>
            <td><button onClick={() => toggle(c)}>{c.status === "active" ? "Suspend" : "Reactivate"}</button></td></tr>)}</tbody></table></div>
      </>}
      <h2>Onboard a college</h2>
      <form className="form card" onSubmit={create}>
        <input placeholder="College name" value={name} onChange={e => setName(e.target.value)} required />
        <input placeholder="slug (e.g. anits)" value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} required pattern="[a-z0-9-]{2,40}" />
        <input type="email" placeholder="College admin email (must have signed up)" value={email} onChange={e => setEmail(e.target.value)} style={{ minWidth: 260 }} />
        <button className="p">Create college</button>
      </form>
    </div>
  );
}
