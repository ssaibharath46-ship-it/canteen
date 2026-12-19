"use client";
import { useEffect, useRef, useState } from "react";

// Counts a number up smoothly when it first appears or changes.
export default function CountUp({ to, prefix = "", ms = 900 }: { to: number | string; prefix?: string; ms?: number }) {
  const target = Number(to) || 0;
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(target); from.current = target; return; }
    const start = performance.now(); const a = from.current; let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms); const e = 1 - Math.pow(1 - p, 3);
      setV(a + (target - a) * e);
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  const shown = Number.isInteger(target) ? Math.round(v) : Math.round(v * 100) / 100;
  return <>{prefix}{shown.toLocaleString("en-IN")}</>;
}
