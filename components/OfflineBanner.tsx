"use client";
import { useEffect, useRef, useState } from "react";
import { useOnline } from "@/lib/offline";

export default function OfflineBanner() {
  const on = useOnline(); const [back, setBack] = useState(false); const was = useRef(true);
  useEffect(() => {
    if (!on) { was.current = false; setBack(false); return; }
    if (!was.current) { was.current = true; setBack(true); const t = setTimeout(() => setBack(false), 2600); return () => clearTimeout(t); }
  }, [on]);
  if (on && !back) return null;
  return <div className={"netbar " + (on ? "ok" : "off")} role="status">{on ? "✅ Back online" : "📡 You're offline. You can still see your saved menu, orders and token. Ordering and payment need internet."}</div>;
}
