"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(Array.from(r, c => c.charCodeAt(0))); };

export default function EnableAlerts() {
  const [st, setSt] = useState<"loading" | "unsupported" | "ask" | "on" | "denied">("loading");
  const [msg, setMsg] = useState(""); const [inst, setInst] = useState<any>(null); const [ios, setIos] = useState(false);
  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onInst = (e: any) => { e.preventDefault(); setInst(e); };
    window.addEventListener("beforeinstallprompt", onInst);
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window) || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) { setSt("unsupported"); return; }
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        if (Notification.permission === "denied") setSt("denied"); else if (sub && Notification.permission === "granted") setSt("on"); else setSt("ask");
      } catch { setSt("unsupported"); }
    })();
    return () => window.removeEventListener("beforeinstallprompt", onInst);
  }, []);

  async function enable() {
    setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setSt("denied"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!) });
      const j: any = sub.toJSON();
      const { error } = await supabase.rpc("save_push_subscription", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      if (error) throw new Error(error.message);
      setSt("on"); setMsg("Done. You'll get an alert when your food is ready, even if the app is closed.");
    } catch (e: any) { setMsg(e?.message || "Could not turn on alerts"); }
  }
  async function disable() {
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
      if (sub) { await supabase.rpc("remove_push_subscription", { p_endpoint: sub.endpoint }); await sub.unsubscribe(); } setSt("ask"); setMsg("Alerts turned off."); } catch {}
  }
  async function install() { if (!inst) return; inst.prompt(); await inst.userChoice; setInst(null); }

  if (st === "loading") return null;
  return (
    <div className="card alerts">
      {st === "on" ? <div className="row"><span>🔔 Ready alerts are <b>on</b></span><button onClick={disable}>Turn off</button></div>
        : st === "denied" ? <div className="mu">Alerts are blocked in your browser settings. Allow notifications for this site to get a ready alert.</div>
        : st === "unsupported" ? (ios ? <div className="mu">To get ready alerts on iPhone: tap Share, then <b>Add to Home Screen</b>, then open CanteenAI from your home screen and turn on alerts.</div> : null)
        : <div className="row"><span>🔔 Get an alert when your food is ready, even when the app is closed.</span><button className="p" onClick={enable}>Turn on alerts</button></div>}
      {inst && <div className="row" style={{ marginTop: 8 }}><span className="mu">Install CanteenAI on your home screen</span><button onClick={install}>Install app</button></div>}
      {msg && <div className="ok">{msg}</div>}
    </div>
  );
}
