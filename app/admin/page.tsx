"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AITab from "./ai";
import PaymentsTab from "./payments";

export default function Admin() {
  const r = useRouter();
  const [college, setCollege] = useState<any>(null);
  const [ov, setOv] = useState<any>(null);
  const [canteens, setCanteens] = useState<any[]>([]);
  const [reqs, setReqs] = useState<any[]>([]);
  const [tab, setTab] = useState("overview");
  const [err, setErr] = useState(""); const [msg, setMsg] = useState("");

  const load = useCallback(async (cid: string) => {
    const { data, error } = await supabase.rpc("college_overview", { p_college: cid });
    if (error) setErr(error.message); else setOv(data);
    const { data: cs } = await supabase.from("canteens").select("*").eq("college_id", cid).order("name");
    setCanteens(cs || []);
    const { data: pr } = await supabase.rpc("pending_requests", { p_college: cid }); setReqs(pr || []);
  }, []);

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return r.push("/");
      const { data: m } = await supabase.from("memberships").select("college_id, colleges(id,name)").eq("role", "college_admin");
      if (!m?.length) return r.push("/");
      const c = (m[0] as any).colleges; setCollege(c); load(c.id);
    })();
  }, []);

  async function act(fn: string, args: any, ok: string) {
    setErr(""); setMsg("");
    const { error } = await supabase.rpc(fn, args);
    if (error) setErr(error.message); else { setMsg(ok); load(college.id); }
  }
  const max = Math.max(1, ...(ov?.last7 || []).map((d: any) => Number(d.revenue)));

  return (
    <div className="wrap">
      <header><h1>Canteen<span>AI</span> <span className="mu">· {college?.name} admin</span></h1>
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/"); }}>Sign out</button></header>
      <div className="tabs">{["overview", "ai forecast", "payments", "menu", "canteens", "team"].map(t =>
        <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}{t === "team" && reqs.length > 0 ? ` (${reqs.length} new)` : ""}</button>)}</div>
      {err && <div className="err">{err}</div>}{msg && <div className="mu">{msg}</div>}
      {tab === "overview" && ov && <>
        <div className="stats">
          <div className="card stat"><span className="mu">Orders today</span><b>{ov.today_orders}</b></div>
          <div className="card stat"><span className="mu">Revenue today</span><b>₹{ov.today_revenue}</b></div>
          <div className="card stat"><span className="mu">All orders</span><b>{ov.total_orders}</b></div>
          <div className="card stat"><span className="mu">All revenue</span><b>₹{ov.total_revenue}</b></div>
        </div>
        <h2>Revenue, last 7 days</h2>
        <div className="card"><div className="bars">{ov.last7.map((d: any) =>
          <div key={d.day} style={{ flex: 1, textAlign: "center" }}>
            <div className="bar" title={`₹${d.revenue}`} style={{ height: `${(Number(d.revenue) / max) * 100}px` }} />
            <div className="mu" style={{ fontSize: 11 }}>{d.day.slice(5)}</div></div>)}</div></div>
        <h2>Top items</h2>
        <div className="card"><table><tbody>{ov.top_items.length === 0 && <tr><td className="mu">No sales yet</td></tr>}
          {ov.top_items.map((t: any) => <tr key={t.name}><td>{t.name}</td><td>{t.qty} sold</td><td>₹{t.revenue}</td></tr>)}</tbody></table></div>
        <h2>By canteen</h2>
        <div className="card"><table><tbody>{ov.by_canteen.map((c: any) =>
          <tr key={c.name}><td>{c.name}</td><td>{c.orders} orders</td><td>₹{c.revenue}</td></tr>)}</tbody></table></div>
      </>}
      {tab === "ai forecast" && <AITab canteens={canteens} />}
      {tab === "payments" && college && <PaymentsTab college={college} />}
      {tab === "menu" && <MenuTab canteens={canteens} college={college} />}
      {tab === "canteens" && <CanteenTab canteens={canteens} act={act} college={college} />}
      {tab === "team" && ov && <TeamTab ov={ov} canteens={canteens} act={act} college={college} reqs={reqs} />}
    </div>
  );
}

function MenuTab({ canteens, college }: any) {
  const [cid, setCid] = useState(""); const [items, setItems] = useState<any[]>([]);
  const [n, setN] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  useEffect(() => { if (!cid && canteens[0]) setCid(canteens[0].id); }, [canteens]);
  const load = useCallback(async () => {
    if (!cid) return;
    const { data } = await supabase.from("menu_items").select("*").eq("canteen_id", cid).order("name"); setItems(data || []);
  }, [cid]);
  useEffect(() => { load(); }, [load]);
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const { error } = await supabase.from("menu_items").insert({ college_id: college.id, canteen_id: cid, name: n, price: Number(p) });
    if (error) setErr(error.message); else { setN(""); setP(""); load(); }
  }
  async function upd(id: string, patch: any) {
    const { error } = await supabase.from("menu_items").update(patch).eq("id", id);
    if (error) setErr(error.message); else load();
  }
  return (<>
    <select value={cid} onChange={e => setCid(e.target.value)}>{canteens.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    {err && <div className="err">{err}</div>}
    <form className="form" onSubmit={add}>
      <input placeholder="Item name" value={n} onChange={e => setN(e.target.value)} required />
      <input placeholder="Price ₹" type="number" min="0" step="0.5" value={p} onChange={e => setP(e.target.value)} required style={{ width: 110 }} />
      <button className="p">Add item</button></form>
    <div className="card"><table><tbody>{items.map(i => <tr key={i.id}>
      <td>{i.name}</td>
      <td><input type="number" defaultValue={i.price} style={{ width: 90 }} onBlur={e => Number(e.target.value) !== Number(i.price) && upd(i.id, { price: Number(e.target.value) })} /></td>
      <td><button onClick={() => upd(i.id, { is_available: !i.is_available })}>{i.is_available ? "Available" : "Unavailable"}</button></td>
    </tr>)}</tbody></table></div></>);
}

function CanteenTab({ canteens, act, college }: any) {
  const [n, setN] = useState(""); const [l, setL] = useState("");
  return (<>
    <form className="form" onSubmit={e => { e.preventDefault(); act("create_canteen", { p_college: college.id, p_name: n, p_location: l }, "Canteen created"); setN(""); setL(""); }}>
      <input placeholder="Canteen name" value={n} onChange={e => setN(e.target.value)} required />
      <input placeholder="Location" value={l} onChange={e => setL(e.target.value)} />
      <button className="p">Add canteen</button></form>
    <div className="card"><table><tbody>{canteens.map((c: any) => <tr key={c.id}><td>{c.name}</td><td className="mu">{c.location}</td></tr>)}</tbody></table></div></>);
}

function TeamTab({ ov, canteens, act, college, reqs }: any) {
  const [email, setEmail] = useState(""); const [role, setRole] = useState("staff"); const [cid, setCid] = useState("");
  const needs = role === "staff" || role === "manager";
  return (<>
    {reqs?.length > 0 && <>
      <h2>Access requests</h2>
      <div className="card" style={{ marginBottom: 14 }}><table><tbody>{reqs.map((q: any) => <tr key={q.id}>
        <td>{q.name}</td><td className="mu">{q.email}</td>
        <td><button className="p" onClick={() => act("decide_join", { p_request: q.id, p_approve: true, p_role: "student" }, "Approved as student")}>Approve student</button>{" "}
          <button onClick={() => act("decide_join", { p_request: q.id, p_approve: true, p_role: "faculty" }, "Approved as faculty")}>Faculty</button>{" "}
          <button onClick={() => act("decide_join", { p_request: q.id, p_approve: false }, "Request rejected")}>Reject</button></td></tr>)}</tbody></table></div></>}
    <form className="form" onSubmit={e => { e.preventDefault();
      act("add_member", { p_college: college.id, p_email: email, p_role: role, p_canteen: needs ? (cid || canteens[0]?.id) : null }, "Member added"); setEmail(""); }}>
      <input type="email" placeholder="Member email (must have signed up)" value={email} onChange={e => setEmail(e.target.value)} required style={{ minWidth: 260 }} />
      <select value={role} onChange={e => setRole(e.target.value)}>{["student", "faculty", "staff", "manager", "college_admin"].map(x => <option key={x}>{x}</option>)}</select>
      {needs && <select value={cid || canteens[0]?.id} onChange={e => setCid(e.target.value)}>{canteens.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      <button className="p">Add</button></form>
    <div className="card"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Canteen</th><th /></tr></thead><tbody>
      {ov.members.map((m: any) => <tr key={m.id}><td>{m.name}</td><td>{m.email}</td><td><span className="badge">{m.role}</span></td><td>{m.canteen}</td>
        <td><button onClick={() => act("remove_member", { p_membership: m.id }, "Member removed")}>Remove</button></td></tr>)}</tbody></table></div></>);
}
