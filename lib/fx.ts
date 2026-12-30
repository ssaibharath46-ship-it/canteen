// Small "delight" effects: confetti, sounds, vibration. All respect the user's sound setting and reduced-motion.
export const soundOn = () => { try { return localStorage.getItem("ca-sound") !== "off"; } catch { return true; } };
export const setSound = (on: boolean) => { try { localStorage.setItem("ca-sound", on ? "on" : "off"); } catch {} };
export function haptic(p: number | number[] = 12) { try { if (soundOn() && navigator.vibrate) navigator.vibrate(p); } catch {} }

export function chime(kind: "ready" | "ok" = "ok") {
  if (!soundOn()) return;
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext; const ctx = new AC();
    const seq: [number, number][] = kind === "ready" ? [[880, 0], [1100, 0.18], [1320, 0.36]] : [[660, 0], [880, 0.12]];
    seq.forEach(([f, t]) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3);
      o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.32);
    });
    setTimeout(() => ctx.close(), 1400);
  } catch {}
}

export function confetti(count = 150) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.width = window.innerWidth; c.height = window.innerHeight;
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999"; document.body.appendChild(c);
  const ctx = c.getContext("2d")!; const css = getComputedStyle(document.documentElement);
  const colors = [css.getPropertyValue("--g").trim() || "#10b981", css.getPropertyValue("--g2").trim() || "#34d399", "#fbbf24", "#f472b6", "#60a5fa", "#ffffff"];
  const ps = Array.from({ length: count }, () => ({ x: c.width / 2 + (Math.random() - 0.5) * 120, y: c.height * 0.62, vx: (Math.random() - 0.5) * 16, vy: -(Math.random() * 13 + 5),
    s: Math.random() * 7 + 5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35, col: colors[Math.floor(Math.random() * colors.length)] }));
  const start = performance.now();
  (function frame(now: number) {
    const t = now - start; ctx.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.vy += 0.36; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - t / 3200); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    if (t < 3200) requestAnimationFrame(frame); else c.remove();
  })(start);
}
