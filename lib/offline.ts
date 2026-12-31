"use client";
import { useEffect, useState } from "react";

// Saves the last things a student saw (menu, orders, token) on their own phone so the app still opens without internet.
// Cleared on sign out, and replaced automatically if a different person signs in on the same phone.
const P = "ca:";
export function cacheGet<T = any>(k: string): { v: T; t: number } | null {
  try { const raw = localStorage.getItem(P + k); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export function cacheSet(k: string, v: unknown) { try { localStorage.setItem(P + k, JSON.stringify({ v, t: Date.now() })); } catch {} }
export function clearCache() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(P)) keys.push(k); }
    keys.forEach(k => localStorage.removeItem(k));
  } catch {}
}
export function claimCache(uid: string) {
  try { const o = localStorage.getItem(P + "owner"); if (o && o !== uid) clearCache(); localStorage.setItem(P + "owner", uid); } catch {}
}
export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(navigator.onLine);
    const up = () => setOn(true), down = () => setOn(false);
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  return on;
}
// Loads from the server and, only if that worked, shows it and saves it. A failed (offline) load never wipes saved data.
export async function fresh<T>(key: string, p: PromiseLike<{ data: T | null; error: any }>, set: (v: T) => void): Promise<boolean> {
  try { const { data, error } = await p; if (!error && data !== null && data !== undefined) { set(data); cacheSet(key, data); return true; } } catch {}
  return false;
}
export function ago(t: number) {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : `${Math.round(m / 1440)} day(s) ago`;
}
