"use client";
import { useEffect } from "react";
// Registers the app's service worker on every page so the site can be installed and shows an offline screen.
export default function ServiceWorkerRegister() {
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  return null;
}
