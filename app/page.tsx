"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const r = useRouter();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [mode, setMode] = useState<"in"|"up">("in"); const [name, setName] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function route() {
    const { data: sup } = await supabase.rpc("is_platform_admin");
    if (sup) { r.push("/super"); return; }
    const { data } = await supabase.from("memberships").select("role");
    if (!data || data.length === 0) { setErr("Your account isn't linked to a college yet. Ask your college admin to add you."); return; }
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
