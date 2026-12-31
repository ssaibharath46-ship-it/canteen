"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Aurora from "@/components/Aurora";
import Assistant from "@/components/Assistant";
import RushBanner from "@/components/RushBanner";
import VegMark from "@/components/VegMark";
import EnableAlerts from "@/components/EnableAlerts";
import MyStats from "@/components/MyStats";
import { confetti, haptic, chime, soundOn, setSound } from "@/lib/fx";
import { emojiFor } from "@/lib/emoji";
import { cacheGet, cacheSet, claimCache, clearCache, fresh, useOnline, ago } from "@/lib/offline";

const PCT: Record<string, number> = { awaiting_payment: 12, placed: 30, accepted: 50, preparing: 75, ready: 100, completed: 100 };
const STATUS: Record<string, string> = {
  awaiting_payment: "Waiting for payment", placed: "Paid · sent to kitchen", accepted: "Accepted", preparing: "Being prepared",
  ready: "READY — collect now", completed: "Collected", cancelled: "Cancelled", rejected: "Rejected",
};
export default function Student() {
  const r = useRouter();
  const online = useOnline(); const [ready, setReady] = useState(false);
  const [college, setCollege] = useState<any>(null);
  const [canteens, setCanteens] = useState<any[]>([]);
  const [canteen, setCanteen] = useState("");
  const [menu, setMenu] = useState<any[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orders, setOrders] = useState<any[]>([]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [payMsg, setPayMsg] = useState(""); const [rush, setRush] = useState<any>(null); const [view, setView] = useState<"menu" | "orders" | "me">("menu");
  const [name, setName] = useState(""); const [favs, setFavs] = useState<Set<string>>(new Set()); const [q, setQ] = useState(""); const [chip, setChip] = useState("all");
  const [picked, setPicked] = useState(""); const [toast, setToast] = useState<{ text: string; item?: string } | null>(null); const [again, setAgain] = useState<any>(null);
  const [menuFor, setMenuFor] = useState(""); const [sound, setSoundState] = useState(true); const [hour, setHour] = useState(-1);

  const seen = useRef<Record<string, string>>({});
  function alertReady(tok: number) {
    chime("ready"); haptic([200, 100, 200, 100, 300]); confetti(190);
    try { if ("Notification" in window && Notification.permission === "granted") new Notification("Your food is ready!", { body: `Token #${tok} - please collect it now.` }); } catch {}
  }
  const loadOrders = useCallback(async () => {
    let data: any[] | null = null;
    try { const res = await supabase.from("orders").select("*, order_items(*), canteens(name)").order("created_at", { ascending: false }).limit(10); if (res.error) return; data = res.data; } catch { return; }
    const list = data || [];
    list.forEach((o: any) => {
      if (seen.current[o.id] && seen.current[o.id] !== "ready" && o.status === "ready") alertReady(o.token_number);
      seen.current[o.id] = o.status;
    });
    setOrders(list); cacheSet("orders", list);
  }, []);
  useEffect(() => { try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch {} setSoundState(soundOn()); setHour(new Date().getHours()); }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      fresh<any[]>("college", supabase.from("colleges").select("*").limit(1), d => setCollege(d[0])),
      fresh<any[]>("name", supabase.from("profiles").select("full_name").limit(1), d => setName(((d[0]?.full_name as string) || "").split(" ")[0])),
      fresh<any[]>("favs", supabase.from("favorites").select("menu_item_id"), d => setFavs(new Set(d.map((x: any) => x.menu_item_id)))),
      fresh<any[]>("canteens", supabase.from("canteens").select("*").eq("is_active", true), d => { setCanteens(d); setCanteen(prev => prev || d[0]?.id || ""); }),
      loadOrders(),
    ]);
  }, [loadOrders]);

  useEffect(() => {
    (async () => {
      let uid: string | undefined;
      try { const { data: s } = await supabase.auth.getSession(); uid = s.session?.user.id; } catch {}
      if (!uid && navigator.onLine) return r.push("/login");
      if (uid) claimCache(uid);
      // 1) show what was saved last time straight away (works with no internet)
      const cc = cacheGet<any[]>("college"); if (cc) setCollege(cc.v[0]);
      const cn = cacheGet<any[]>("name"); if (cn) setName(((cn.v[0]?.full_name as string) || "").split(" ")[0]);
      const cf = cacheGet<any[]>("favs"); if (cf) setFavs(new Set(cf.v.map((x: any) => x.menu_item_id)));
      const ccs = cacheGet<any[]>("canteens"); if (ccs?.v.length) { setCanteens(ccs.v); setCanteen(prev => prev || ccs.v[0].id); }
      const co = cacheGet<any[]>("orders"); if (co) setOrders(co.v);
      setReady(true);
    })();
    const ch = supabase.channel("my-orders").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, loadOrders).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  useEffect(() => { if (ready && online) refreshAll(); }, [ready, online, refreshAll]);

  useEffect(() => {
    if (!canteen) return; setCart({});
    const cm = cacheGet<any[]>("menu:" + canteen); if (cm) { setMenu(cm.v); setMenuFor(canteen); }
    const cr = cacheGet<any>("rush:" + canteen); setRush(cr ? cr.v : null);
  }, [canteen]);
  useEffect(() => {
    if (!canteen || !online) return;
    fresh<any[]>("menu:" + canteen, supabase.rpc("menu_with_offers", { p_canteen: canteen }), d => { setMenu(d); setMenuFor(canteen); });
    fresh<any>("rush:" + canteen, supabase.rpc("rush_forecast", { p_canteen: canteen }), d => setRush(d));
  }, [canteen, online]);

  useEffect(() => {
    const t = setInterval(async () => { if (!navigator.onLine) return; const { data } = await supabase.from("canteens").select("*").eq("is_active", true); if (data) { setCanteens(data); cacheSet("canteens", data); } }, 30000);
    return () => clearInterval(t);
  }, []);
  const cur = canteens.find(c => c.id === canteen);
  const closed = !!cur && cur.is_open === false;

  const lines = menu.filter(m => cart[m.id] > 0);
  const total = lines.reduce((t, m) => t + Number(m.effective_price ?? m.price) * cart[m.id], 0);
  const add = (id: string, d: number) => { if (d > 0) haptic(8); setCart(c => ({ ...c, [id]: Math.max(0, Math.min(20, (c[id] || 0) + d)) })); };

  async function pay(orderId: string) {
    setPayMsg("");
    const { data: sess } = await supabase.auth.getSession();
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token}` };
    const res = await fetch("/api/payments/create-order", { method: "POST", headers, body: JSON.stringify({ orderId }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setPayMsg(j.error || "Could not start payment"); return; }
    await new Promise<void>((ok, bad) => {
      if ((window as any).Razorpay) return ok();
      const sc = document.createElement("script"); sc.src = "https://checkout.razorpay.com/v1/checkout.js";
      sc.onload = () => ok(); sc.onerror = () => bad(); document.body.appendChild(sc);
    }).catch(() => setPayMsg("Could not load the payment window. Check your connection."));
    if (!(window as any).Razorpay) return;
    const rz = new (window as any).Razorpay({
      key: j.keyId, amount: j.amount, currency: "INR", order_id: j.razorpayOrderId, name: "CanteenAI",
      handler: async (resp: any) => {
        const v = await fetch("/api/payments/verify", { method: "POST", headers, body: JSON.stringify(resp) });
        if (!v.ok) { const e = await v.json().catch(() => ({})); setPayMsg(e.error || "Payment could not be verified. If money was deducted, contact the canteen."); } else { confetti(); chime("ok"); haptic([30, 40, 30]); }
        loadOrders();
      },
      modal: { ondismiss: () => setPayMsg("Payment cancelled. Your order is held for 15 minutes. Tap Pay now to try again.") },
      theme: { color: "#10b981" },
    });
    rz.on("payment.failed", (r: any) => setPayMsg(`Payment failed: ${r?.error?.description || "please try again"}`));
    rz.open();
  }

  async function cancel(id: string) {
    if (!confirm("Cancel this order? You have not paid yet, so nothing will be charged.")) return;
    setPayMsg("");
    const { error } = await supabase.rpc("cancel_order", { p_order: id });
    if (error) setPayMsg(error.message); else { setPayMsg("Order cancelled."); loadOrders(); }
  }

  async function checkout() {
    setBusy(true); setErr("");
    const items = lines.map(m => ({ menu_item_id: m.id, quantity: cart[m.id] }));
    const { data: orderId, error } = await supabase.rpc("place_order", { p_canteen: canteen, p_items: items, p_key: crypto.randomUUID() });
    setBusy(false);
    if (error) return setErr(error.message);
    setCart({}); await loadOrders(); setView("orders");
    if (college?.payments_enabled) pay(orderId as string);
  }

  const shown = menu.filter(m => {
    const t = q.trim().toLowerCase();
    if (t && !(m.name.toLowerCase().includes(t) || (m.description || "").toLowerCase().includes(t))) return false;
    if (chip === "veg") return m.is_veg === true;
    if (chip === "nonveg") return m.is_veg === false;
    if (chip === "offers") return !!m.offer_percent;
    if (chip === "favs") return favs.has(m.id);
    return true;
  });
  async function toggleFav(id: string) {
    haptic(10);
    setFavs(f => { const n = new Set(f); n.has(id) ? n.delete(id) : n.add(id); return n; });
    const { error } = await supabase.rpc("toggle_favorite", { p_item: id });
    if (error) { setFavs(f => { const n = new Set(f); n.has(id) ? n.delete(id) : n.add(id); return n; }); setToast({ text: navigator.onLine ? "Could not save your favourite. Please try again." : "You are offline. Favourites need internet." }); }
  }
  function surprise() {
    const pool = menu.filter(m => m.is_available);
    if (!pool.length) { setToast({ text: "Nothing is available right now." }); return; }
    const m = pool[Math.floor(Math.random() * pool.length)];
    haptic([15, 30, 15]); setView("menu"); setChip("all"); setQ(""); setPicked(m.id);
    setToast({ text: `How about ${m.name}? ${emojiFor(m.name)}`, item: m.id });
    setTimeout(() => document.getElementById("item-" + m.id)?.scrollIntoView({ behavior: "smooth", block: "center" }), 120);
    setTimeout(() => setPicked(""), 3800);
  }
  function orderAgain(o: any) {
    const items = (o.order_items || []).map((i: any) => ({ id: i.menu_item_id, q: i.quantity }));
    if (!items.length) return;
    setAgain({ canteen: o.canteen_id, items });
    if (o.canteen_id !== canteen) setCanteen(o.canteen_id);
  }
  useEffect(() => {
    if (!again || canteen !== again.canteen || menuFor !== again.canteen || menu.length === 0) return;
    let added = 0, skipped = 0; const next: Record<string, number> = {};
    again.items.forEach((it: any) => { const m = menu.find((x: any) => x.id === it.id); if (m && m.is_available) { next[m.id] = Math.min(20, it.q); added++; } else skipped++; });
    setCart(next); setAgain(null); setView("menu");
    setToast({ text: added ? `Added ${added} item${added > 1 ? "s" : ""} to your cart${skipped ? ` (${skipped} no longer available)` : ""}.` : "Those items are not available right now." });
  }, [again, menu, menuFor, canteen]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6500); return () => clearTimeout(t); }, [toast]);
  const greeting = hour < 0 ? "Hello" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const ACTIVE = ["awaiting_payment", "placed", "accepted", "preparing", "ready"];
  const activeCount = orders.filter(o => ACTIVE.includes(o.status)).length;
  const itemCount = lines.reduce((t, m) => t + cart[m.id], 0);
  const canCancel = (o: any) => o.payment_status !== "paid" && (o.status === "awaiting_payment" || o.status === "placed");

  return (
    <div className="wrap">
      <Aurora />
      <header>
        <h1>Canteen<span>AI</span> <span className="mu">· {college?.name}</span></h1>
        <span className="hbtns">
          <button className="iconbtn" aria-label={sound ? "Turn sounds off" : "Turn sounds on"} title="Sounds and vibration" onClick={() => { const v = !sound; setSound(v); setSoundState(v); if (v) chime("ok"); }}>{sound ? "🔊" : "🔇"}</button>
          <button onClick={async () => { clearCache(); await supabase.auth.signOut(); r.push("/login"); }}>Sign out</button>
        </span>
      </header>

      <div className="greet rise"><b>{greeting}{name ? `, ${name}` : ""} <span className="wave">👋</span></b><div className="mu">What are we eating today?</div></div>

      {orders.filter(o => o.status === "ready").map(o => (
        <div className="card ready" key={"r" + o.id}>
          <div className="tok">🔔 Token #{o.token_number} is ready</div>
          <div>Please collect your food from <b>{o.canteens?.name}</b>.</div>
          {o.order_items?.map((i: any) => <div className="mu" key={i.id}>{i.item_name} × {i.quantity}</div>)}
        </div>))}

      {!online && <div className="card offnote">📡 You are viewing saved information{cacheGet("orders") ? ` (orders saved ${ago(cacheGet("orders")!.t)})` : ""}. <b>Your token numbers still work: just show them at the counter.</b> Menu prices and availability may have changed.</div>}
      <EnableAlerts />
      <div className="tabs">
        <button className={view === "menu" ? "on" : ""} onClick={() => setView("menu")}>Menu</button>
        <button className={view === "orders" ? "on" : ""} onClick={() => setView("orders")}>My orders{activeCount > 0 ? ` (${activeCount})` : ""}</button>
        <button className={view === "me" ? "on" : ""} onClick={() => setView("me")}>Me ✨</button>
      </div>
      {payMsg && <div className={payMsg === "Order cancelled." ? "ok" : "err"}>{payMsg}</div>}

      {view === "menu" && <div className="swap">
        <select value={canteen} onChange={e => setCanteen(e.target.value)} style={{ width: "100%" }}>
          {canteens.map(c => <option key={c.id} value={c.id}>{c.name}{c.location ? ` — ${c.location}` : ""}{c.is_open === false ? " (closed)" : ""}</option>)}
        </select>
        {cur && <div className={`card status ${cur.is_open === false ? "closed" : "open"}`}>
          <span className="rush-level"><i className="dot" />{cur.is_open === false ? "Closed right now. Orders can't be placed." : cur.busy_minutes ? `Open · pickup in about ${cur.busy_minutes} min` : "Open · taking orders"}</span></div>}
        <RushBanner r={rush} />
        <div className="searchrow">
          <input placeholder="🔎 Search food" value={q} onChange={e => setQ(e.target.value)} aria-label="Search food" />
          <button className="surprise" onClick={surprise}>🎲 Surprise me</button>
        </div>
        <div className="chips">{[["all", "All"], ["veg", "🟢 Veg"], ["nonveg", "🔴 Non-veg"], ["offers", "🏷️ Offers"], ["favs", "❤️ Favourites"]].map(([k, l]) =>
          <button key={k} className={"chip2" + (chip === k ? " on" : "")} onClick={() => setChip(k)}>{l}</button>)}</div>
        <h2>Menu</h2>
        {menu.length > 0 && shown.length === 0 && <div className="empty">{chip === "favs" ? "No favourites yet. Tap the heart on a dish to save it." : "Nothing matches. Try another filter or search."}</div>}
        {menu.length === 0 && <div className="empty">This canteen has not added any items yet.</div>}
        <div className="grid">
          {shown.map(m => (
            <div id={"item-" + m.id} className={"card item" + (m.is_available ? "" : " off") + (picked === m.id ? " picked" : "")} key={m.id}>
              <button className={"heart" + (favs.has(m.id) ? " on" : "")} aria-label={favs.has(m.id) ? "Remove from favourites" : "Add to favourites"} onClick={() => toggleFav(m.id)}>{favs.has(m.id) ? "❤️" : "🤍"}</button>
              {m.image_url ? <img className="dish" src={m.image_url} alt={m.name} loading="lazy" /> : <div className="dish ph" aria-hidden="true"><span>{emojiFor(m.name)}</span></div>}
              {m.offer_percent ? <div className="offtag">{m.offer_percent}% OFF{m.offer_ends_at ? ` · until ${new Date(m.offer_ends_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</div> : null}<b><VegMark v={m.is_veg} />{m.name}</b>{m.description && <div className="mu">{m.description}</div>}
              <div className="row" style={{ marginTop: 14 }}><span>{m.offer_percent ? <><span className="was">₹{m.price}</span><span className="price">₹{m.effective_price}</span></> : <span className="price">₹{m.price}</span>}</span>
                {m.is_available
                  ? <span className="stepper"><button className="step" aria-label={`Remove one ${m.name}`} onClick={() => add(m.id, -1)}>−</button><span className="qty" key={cart[m.id] || 0}>{cart[m.id] || 0}</span><button className="step" aria-label={`Add one ${m.name}`} onClick={() => add(m.id, 1)}>+</button></span>
                  : <span className="badge s-cancelled">Sold out</span>}
              </div>
            </div>))}
        </div>
        {lines.length > 0 && (
          <div className="card cartbar">
            <div className="row"><b>{itemCount} item{itemCount > 1 ? "s" : ""}</b><b className="price">₹{total}</b></div>
            <div className="mu" style={{ margin: "0 0 10px" }}>{lines.map(m => `${m.name} × ${cart[m.id]}`).join(", ")}</div>
            {err && <div className="err">{err}</div>}
            <button className="p" style={{ width: "100%" }} disabled={busy || closed || !online} onClick={checkout}>
              {!online ? "Needs internet to order" : closed ? "Canteen is closed" : busy ? "Placing order…" : college?.payments_enabled ? "Place order and pay" : "Place order (pay at counter)"}</button>
            <div className="mu" style={{ marginTop: 8, textAlign: "center" }}>The final price is confirmed when you order. You can cancel before you pay.</div>
          </div>)}
      </div>}

      {view === "orders" && <div className="swap">
        <h2>My orders</h2>
        {orders.length === 0 && <div className="empty">No orders yet. Pick something from the menu to get started.</div>}
        {orders.map(o => (
          <div className="card" key={o.id} style={{ marginBottom: 14 }}>
            <div className="row"><span className="tok">{o.token_number ? `#${o.token_number}` : "Token after payment"}</span><span className={`badge s-${o.status}`}>{STATUS[o.status] || o.status}</span></div>
            {PCT[o.status] && <div className="prog"><i className={`s-${o.status}`} style={{ width: `${PCT[o.status]}%` }} /></div>}
            {o.order_items?.map((i: any) => <div className="mu" key={i.id}>{i.item_name} × {i.quantity}</div>)}
            <div className="row" style={{ marginTop: 10 }}><span className="mu">{new Date(o.created_at).toLocaleString()}</span><b className="price">₹{o.total}</b></div>
            {(o.status === "awaiting_payment" || canCancel(o)) && <div className="actions">
              {o.status === "awaiting_payment" && <button className="p" disabled={!online} onClick={() => pay(o.id)}>{online ? "Pay now" : "Needs internet"}</button>}
              {canCancel(o) && <button disabled={!online} onClick={() => cancel(o.id)}>Cancel order</button>}
              {o.status === "awaiting_payment" && <span className="mu">Held for 15 minutes</span>}
            </div>}
            {o.status !== "awaiting_payment" && o.order_items?.length > 0 && <div className="actions"><button onClick={() => orderAgain(o)}>🔁 Order again</button></div>}
          </div>))}
      </div>}
      {view === "me" && <div className="swap"><MyStats /></div>}
      {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.item && <button className="p" onClick={() => { add(toast.item!, 1); setToast(null); }}>Add it</button>}<button onClick={() => setToast(null)} aria-label="Dismiss">✕</button></div>}
      <Assistant status={cur ? { is_open: cur.is_open !== false, busy_minutes: cur.busy_minutes } : undefined} canteenId={canteen} canteenName={canteens.find(c => c.id === canteen)?.name || "the canteen"} menu={menu} rush={rush} orders={orders}
        onAdd={(id) => { add(id, 1); setView("menu"); }} />
    </div>
  );
}
