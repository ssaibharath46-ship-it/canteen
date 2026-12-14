"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const r = useRouter();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [mode, setMode] = useState<"in"|"up">("in"); const [name, setName] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [needAccess, setNeedAccess] = useState(false);

  async function route() {
    const { data: sup } = await supabase.rpc("is_platform_admin");
    if (sup) { r.push("/super"); return; }
    const { data } = await supabase.from("memberships").select("role");
    if (!data || data.length === 0) { setNeedAccess(true); return; }
    const roles = data.map(m => m.role);
    r.push(roles.includes("college_admin") ? "/admin" : roles.some(x => x === "staff" || x === "manager") ? "/staff" : "/student");
  }
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) route(); }); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password: pw })
      : await supabase.auth.signUp({ email, password: pw, options: { data: { full_name: name } } });
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    if (!res.data.session) return setErr("Check your email to confirm, then sign in.");
    route();
  }
  if (needAccess) return <RequestAccess onSignOut={async () => { await supabase.auth.signOut(); setNeedAccess(false); }} onApproved={route} />;
  return (
    <div className="wrap" style={{ maxWidth: 420, paddingTop: 80 }}>
      <h1>Canteen<span>AI</span></h1>
      <p className="mu">Smart Food. Zero Queues. Less Waste.</p>
      <form className="card" onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        {mode === "up" && <input placeholder="Full name" value={name} onChange={e => setName(e.target.value)} required />}
        <input type="email" placeholder="College email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} required minLength={6} />
        {err && <div className="err">{err}</div>}
        <button className="p" disabled={busy}>{mode === "in" ? "Sign in" : "Create account"}</button>
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")}>{mode === "in" ? "New here? Create account" : "Have an account? Sign in"}</button>
      </form>
    </div>
  );
}

function RequestAccess({ onSignOut, onApproved }: { onSignOut: () => void; onApproved: () => void }) {
  const [colleges, setColleges] = useState<any[]>([]); const [pick, setPick] = useState("");
  const [reqs, setReqs] = useState<any[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function load() {
    const { data: c } = await supabase.rpc("list_open_colleges"); setColleges(c || []);
    if (c?.length && !pick) setPick(c[0].id);
    const { data: r } = await supabase.rpc("my_requests"); setReqs(r || []);
    if ((r || []).some((x: any) => x.status === "approved")) onApproved();
  }
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);
  async function send() {
    setBusy(true); setErr("");
    const { error } = await supabase.rpc("request_join", { p_college: pick });
    setBusy(false); if (error) setErr(error.message); else load();
  }
  return (
    <div className="wrap" style={{ maxWidth: 460, paddingTop: 80 }}>
      <h1>Canteen<span>AI</span></h1>
      <p className="mu">Your account is ready. Choose your college and request access. Your college admin will approve it.</p>
      <div className="card" style={{ display: "grid", gap: 10 }}>
        <select value={pick} onChange={e => setPick(e.target.value)}>{colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        {err && <div className="err">{err}</div>}
        <button className="p" disabled={busy || !pick} onClick={send}>Request access</button>
      </div>
      {reqs.length > 0 && <>
        <h2>Your requests</h2>
        {reqs.map(r => <div className="card row" key={r.id} style={{ marginBottom: 8 }}>
          <span>{r.college}</span>
          <span className="badge" style={r.status === "rejected" ? { color: "#f87171" } : {}}>{r.status === "pending" ? "Waiting for approval" : r.status}</span></div>)}
        <div className="mu">This page checks for approval automatically.</div></>}
      <p><button onClick={onSignOut}>Sign out</button></p>
    </div>
  );
}
