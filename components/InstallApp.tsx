"use client";
import { useEffect, useState } from "react";

// "Install app" button. Android/Chrome: one-tap install. iPhone/iPad: shows the Add to Home Screen steps. Hidden once installed.
export default function InstallApp({ className = "" }: { className?: string }) {
  const [evt, setEvt] = useState<any>(null); const [standalone, setStandalone] = useState(true); const [ios, setIos] = useState(false); const [tips, setTips] = useState(false); const [done, setDone] = useState(false);
  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const on = (e: any) => { e.preventDefault(); setEvt(e); };
    const ok = () => setDone(true);
    window.addEventListener("beforeinstallprompt", on); window.addEventListener("appinstalled", ok);
    return () => { window.removeEventListener("beforeinstallprompt", on); window.removeEventListener("appinstalled", ok); };
  }, []);
  if (standalone || done || (!evt && !ios)) return null;
  async function click() { if (evt) { evt.prompt(); await evt.userChoice; setEvt(null); } else setTips(t => !t); }
  return (
    <div className={className}>
      <button className="ghost" onClick={click} style={{ padding: "12px 20px" }}>📲 Install app</button>
      {tips && <div className="card" style={{ marginTop: 10, textAlign: "left", maxWidth: 360 }}>
        <b>Install on iPhone</b>
        <ol style={{ margin: "8px 0 0", paddingLeft: 20, lineHeight: 1.7 }} className="mu">
          <li>Open this page in <b>Safari</b></li><li>Tap the <b>Share</b> button</li><li>Choose <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol></div>}
    </div>
  );
}
