"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import InstallApp from "@/components/InstallApp";

export default function Login() {
  const r = useRouter();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [mode, setMode] = useState<"in" | "up" | "reset">("in"); const [name, setName] = useState("");
  const [colleges, setColleges] = useState<any[]>([]); const [college, setCollege] = useState(""); const [sid, setSid] = useState("");
  const [err, setErr] = useState(""); const [info, setInfo] = useState(""); const [busy, setBusy] = useState(false);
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
    e.preventDefault(); setErr(""); setInfo("");
    if (!navigator.onLine) return setErr("You are offline. Connect to the internet to continue.");
    setBusy(true);
    if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      setBusy(false);
      if (error) return setErr(error.message);
      return setInfo("If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.");
    }
    if (mode === "up") {
      const { data: problem } = await supabase.rpc("check_signup", { p_college: college, p_email: email, p_student_id: sid });
      if (problem) { setBusy(false); return setErr(problem); }
    }
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password: pw })
      : await supabase.auth.signUp({ email, password: pw, options: { data: { full_name: name, college_id: college, student_id: sid.trim() } } });
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    if (!res.data.session) return setInfo("Account created. Check your college email for a confirmation link, then sign in.");
    route();
  }

  if (needJoin) return <JoinCollege colleges={colleges} onSignOut={async () => { await supabase.auth.signOut(); setNeedJoin(false); }} onJoined={route} />;
  const picked = colleges.find(c => c.id === college);
  const go = (m: "in" | "up" | "reset") => { setMode(m); setErr(""); setInfo(""); };
  return (
    <div className="auth">
      <div className="aurora" aria-hidden="true"><i /><i /><i /><i /></div>
      <section className="rise">
        <div className="brandline">Canteen<span>AI</span></div>
        <h1 className="hero grad">Order. Pay.<br />Collect.</h1>
        <p className="lead">Pre-order your college canteen food, pay online and pick it up with a token number. Skip the queue.</p>
        <ul className="perks">
          <li>Order from your phone in seconds</li>
          <li>Secure online payment</li>
          <li>Live order status and a ready alert for your token</li>
        </ul>
      </section>
      <div className="rise" style={{ animationDelay: ".12s" }}>
        <form className="glass" onSubmit={submit} style={{ display: "grid", gap: 12 }}>
          <h2>{mode === "in" ? "Welcome back" : mode === "up" ? "Create your student account" : "Reset your password"}</h2>
          <div className="mu" style={{ marginTop: -6 }}>{mode === "in" ? "Sign in to order your food." : mode === "up" ? "Choose your college and sign up with your college email." : "Enter your email and we'll send you a link to choose a new password."}</div>
          {mode === "up" && <>
            <select value={college} onChange={e => setCollege(e.target.value)} required>
              {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <input placeholder="Full name" value={name} onChange={e => setName(e.target.value)} required />
          </>}
          <input type="email" placeholder={mode === "up" ? "College email ID" : "Email"} value={email} onChange={e => setEmail(e.target.value)} required />
          {mode === "up" && picked?.email_domain && <div className="mu" style={{ marginTop: -6 }}>Use your email ending @{picked.email_domain}</div>}
          {mode === "up" && <input placeholder="Student ID number" value={sid} onChange={e => setSid(e.target.value)} required />}
          {mode !== "reset" && <input type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} required minLength={6} />}
          {err && <div className="err">{err}</div>}{info && <div className="ok">{info}</div>}
          <button className="p" disabled={busy} style={{ minHeight: 48 }}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}</button>
          {mode === "in" && <button type="button" className="linkbtn" onClick={() => go("reset")}>Forgot password?</button>}
          <button type="button" onClick={() => go(mode === "in" ? "up" : "in")}>{mode === "in" ? "New student? Sign up" : mode === "up" ? "Have an account? Sign in" : "Back to sign in"}</button>
        </form>
        <InstallApp className="inst" />
        <Link href="/" className="backlink">← Back to home</Link>
      </div>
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
    <div className="auth" style={{ gridTemplateColumns: "1fr", maxWidth: 480 }}>
      <div className="aurora" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="rise">
        <div className="brandline" style={{ marginBottom: 16 }}>Canteen<span>AI</span></div>
        <form className="glass" onSubmit={join} style={{ display: "grid", gap: 12 }}>
          <h2>Join your college</h2>
          <div className="mu" style={{ marginTop: -6 }}>Choose your college and enter your student ID to start ordering.</div>
          <select value={pick} onChange={e => setPick(e.target.value)}>{colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input placeholder="Student ID number" value={sid} onChange={e => setSid(e.target.value)} required />
          {err && <div className="err">{err}</div>}
          <button className="p" disabled={busy || !pick} style={{ minHeight: 48 }}>Join college</button>
        </form>
        <p><button onClick={onSignOut}>Sign out</button></p>
      </div>
    </div>
  );
}
