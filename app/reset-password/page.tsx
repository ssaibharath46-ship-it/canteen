"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Aurora from "@/components/Aurora";

export default function ResetPassword() {
  const r = useRouter();
  const [ready, setReady] = useState(false); const [late, setLate] = useState(false); const [done, setDone] = useState(false);
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY" || ev === "SIGNED_IN") setReady(true); });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    const t = setTimeout(() => setLate(true), 4000);
    return () => { sub.subscription.unsubscribe(); clearTimeout(t); };
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (pw.length < 8) return setErr("Use at least 8 characters");
    if (pw !== pw2) return setErr("The two passwords do not match");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    setDone(true); await supabase.auth.signOut(); setTimeout(() => r.push("/login"), 2200);
  }
  return (
    <div className="auth" style={{ gridTemplateColumns: "1fr", maxWidth: 480 }}>
      <Aurora />
      <div className="rise">
        <div className="brandline" style={{ marginBottom: 16 }}>Canteen<span>AI</span></div>
        <div className="glass" style={{ display: "grid", gap: 12 }}>
          {done ? <><h2>Password changed</h2><div className="ok">Taking you to sign in…</div></> :
           ready ? <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
              <h2>Choose a new password</h2>
              <input type="password" placeholder="New password (8+ characters)" value={pw} onChange={e => setPw(e.target.value)} required minLength={8} />
              <input type="password" placeholder="Repeat new password" value={pw2} onChange={e => setPw2(e.target.value)} required minLength={8} />
              {err && <div className="err">{err}</div>}
              <button className="p" disabled={busy} style={{ minHeight: 48 }}>{busy ? "Saving…" : "Save new password"}</button></form> :
           late ? <><h2>Link not valid</h2><div className="mu">This reset link is invalid or has expired. Request a new one from the sign-in page.</div><Link href="/login"><button className="p" style={{ width: "100%" }}>Back to sign in</button></Link></> :
           <div className="mu">Checking your link…</div>}
        </div>
      </div>
    </div>
  );
}
