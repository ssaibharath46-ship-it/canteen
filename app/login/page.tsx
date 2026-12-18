"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const r = useRouter();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in"); const [name, setName] = useState("");
  const [colleges, setColleges] = useState<any[]>([]); const [college, setCollege] = useState(""); const [sid, setSid] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [needJoin, setNeedJoin] = useState(false);

  useEffect(() => { if (window.location.hash === "#signup") setMode("up"); }, []);
  useEffect(() => {
    supabase.rpc("list_colleges_public").then(({ data }) => { setColleges(data || []); if (data?.length) setCollege(data[0].id); });
  }, []);

  async function route() {
    const { data: sup } = await supabase.rpc("is_platform_admin");
    if (sup) { r.push("/super"); return; }
    const { data } = await supabase.from("memberships").select("role");
    if (!data || data.length === 0) { setNeedJoin(true); return; }
    const roles = data.map(m => m.role);
    r.push(roles.some(x => x === "staff" || x === "manager") ? "/staff" : "/student");
  }
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) route(); }); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    if (mode === "up") {
      const { data: problem } = await supabase.rpc("check_signup", { p_college: college, p_email: email, p_student_id: sid });
      if (problem) { setBusy(false); return setErr(problem); }
    }
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password: pw })
      : await supabase.auth.signUp({ email, password: pw, options: { data: { full_name: name, college_id: college, student_id: sid.trim() } } });
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    if (!res.data.session) return setErr("Account created. Check your college email for a confirmation link, then sign in.");
    route();
  }

  if (needJoin) return <JoinCollege colleges={colleges} onSignOut={async () => { await supabase.auth.signOut(); setNeedJoin(false); }} onJoined={route} />;
  const picked = colleges.find(c => c.id === college);
  return (
    <div className="wrap" style={{ maxWidth: 420, paddingTop: 60 }}>
      <h1>Canteen<span>AI</span></h1>
      <p className="mu">Smart Food. Zero Queues. Less Waste.</p>
      <form className="card" onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <h2 style={{ margin: 0 }}>{mode === "in" ? "Sign in" : "Student sign up"}</h2>
        {mode === "up" && <>
          <select value={college} onChange={e => setCollege(e.target.value)} required>
            {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input placeholder="Full name" value={name} onChange={e => setName(e.target.value)} required />
        </>}
        <input type="email" placeholder={mode === "up" ? "College email ID" : "Email"} value={email} onChange={e => setEmail(e.target.value)} required />
        {mode === "up" && picked?.email_domain && <div className="mu" style={{ marginTop: -4 }}>Use your email ending @{picked.email_domain}</div>}
        {mode === "up" && <input placeholder="Student ID number" value={sid} onChange={e => setSid(e.target.value)} required />}
        <input type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} required minLength={6} />
        {err && <div className="err">{err}</div>}
        <button className="p" disabled={busy}>{mode === "in" ? "Sign in" : "Create account"}</button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErr(""); }}>{mode === "in" ? "New student? Sign up" : "Have an account? Sign in"}</button>
      </form>
    </div>
  );
}

function JoinCollege({ colleges, onSignOut, onJoined }: { colleges: any[]; onSignOut: () => void; onJoined: () => void }) {
  const [pick, setPick] = useState(colleges[0]?.id || ""); const [sid, setSid] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function join(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabase.rpc("join_college", { p_college: pick, p_student_id: sid });
    setBusy(false); if (error) setErr(error.message); else onJoined();
  }
  return (
    <div className="wrap" style={{ maxWidth: 460, paddingTop: 60 }}>
      <h1>Canteen<span>AI</span></h1>
      <p className="mu">Choose your college and enter your student ID to start ordering.</p>
      <form className="card" onSubmit={join} style={{ display: "grid", gap: 10 }}>
        <select value={pick} onChange={e => setPick(e.target.value)}>{colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <input placeholder="Student ID number" value={sid} onChange={e => setSid(e.target.value)} required />
        {err && <div className="err">{err}</div>}
        <button className="p" disabled={busy || !pick}>Join college</button>
      </form>
      <p><button onClick={onSignOut}>Sign out</button></p>
    </div>
  );
}
