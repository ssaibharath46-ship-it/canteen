"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Aurora from "@/components/Aurora";
import Assistant from "@/components/Assistant";
import RushBanner from "@/components/RushBanner";
import VegMark from "@/components/VegMark";
import EnableAlerts from "@/components/EnableAlerts";

const PCT: Record<string, number> = { awaiting_payment: 12, placed: 30, accepted: 50, preparing: 75, ready: 100, completed: 100 };
const STATUS: Record<string, string> = {
  awaiting_payment: "Waiting for payment", placed: "Paid · sent to kitchen", accepted: "Accepted", preparing: "Being prepared",
  ready: "READY — collect now", completed: "Collected", cancelled: "Cancelled", rejected: "Rejected",
};
export default function Student() {
  const r = useRouter();
  const [college, setCollege] = useState<any>(null);
  const [canteens, setCanteens] = useState<any[]>([]);
  const [canteen, setCanteen] = useState("");
  const [menu, setMenu] = useState<any[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orders, setOrders] = useState<any[]>([]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [payMsg, setPayMsg] = useState(""); const [rush, setRush] = useState<any>(null); const [view, setView] = useState<"menu" | "orders">("menu");

  const seen = useRef<Record<string, string>>({});
  function alertReady(tok: number) {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      [0, 0.25, 0.5].forEach(t => { const o = ctx.createOscillator(); o.frequency.value = 880; o.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15); });
    } catch {}
    try { if ("Notification" in window && Notification.permission === "granted") new Notification("Your food is ready!", { body: `Token #${tok} - please collect it now.` }); } catch {}
  }
  const loadOrders = useCallback(async () => {
    const { data } = await supabase.from("orders").select("*, order_items(*), canteens(name)").order("created_at", { ascending: false }).limit(10);
    const list = data || [];
    list.forEach((o: any) => {
      if (seen.current[o.id] && seen.current[o.id] !== "ready" && o.status === "ready") alertReady(o.token_number);
      seen.current[o.id] = o.status;
    });
    setOrders(list);
  }, []);
  useEffect(() => { try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch {} }, []);

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return r.push("/login");
      const { data: c } = await supabase.from("colleges").select("*").limit(1);
      setCollege(c?.[0]);
      const { data: cs } = await supabase.from("canteens").select("*").eq("is_active", true);
      setCanteens(cs || []); if (cs?.length) setCanteen(cs[0].id);
      loadOrders();
    })();
    const ch = supabase.channel("my-orders").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, loadOrders).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  useEffect(() => {
    if (!canteen) return; setCart({});
    supabase.rpc("menu_with_offers", { p_canteen: canteen }).then(({ data }) => setMenu(data || []));
    supabase.rpc("rush_forecast", { p_canteen: canteen }).then(({ data }) => setRush(data || null));
  }, [canteen]);

  useEffect(() => {
    const t = setInterval(async () => { const { data } = await supabase.from("canteens").select("*").eq("is_active", true); if (data) setCanteens(data); }, 30000);
    return () => clearInterval(t);
  }, []);
  const cur = canteens.find(c => c.id === canteen);
  const closed = !!cur && cur.is_open === false;

  const lines = menu.filter(m => cart[m.id] > 0);
  const total = lines.reduce((t, m) => t + Number(m.effective_price ?? m.price) * cart[m.id], 0);
  const add = (id: string, d: number) => setCart(c => ({ ...c, [id]: Math.max(0, Math.min(20, (c[id] || 0) + d)) }));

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
        if (!v.ok) { const e = await v.json().catch(() => ({})); setPayMsg(e.error || "Payment could not be verified. If money was deducted, contact the canteen."); }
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

  const ACTIVE = ["awaiting_payment", "placed", "accepted", "preparing", "ready"];
  const activeCount = orders.filter(o => ACTIVE.includes(o.status)).length;
  const itemCount = lines.reduce((t, m) => t + cart[m.id], 0);
  const canCancel = (o: any) => o.payment_status !== "paid" && (o.status === "awaiting_payment" || o.status === "placed");

  return (
    <div className="wrap">
      <Aurora />
      <header>
        <h1>Canteen<span>AI</span> <span className="mu">· {college?.name}</span></h1>
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}>Sign out</button>
      </header>

      {orders.filter(o => o.status === "ready").map(o => (
        <div className="card ready" key={"r" + o.id}>
          <div className="tok">🔔 Token #{o.token_number} is ready</div>
          <div>Please collect your food from <b>{o.canteens?.name}</b>.</div>
          {o.order_items?.map((i: any) => <div className="mu" key={i.id}>{i.item_name} × {i.quantity}</div>)}
        </div>))}

      <EnableAlerts />
      <div className="tabs">
        <button className={view === "menu" ? "on" : ""} onClick={() => setView("menu")}>Menu</button>
        <button className={view === "orders" ? "on" : ""} onClick={() => setView("orders")}>My orders{activeCount > 0 ? ` (${activeCount})` : ""}</button>
      </div>
      {payMsg && <div className={payMsg === "Order cancelled." ? "ok" : "err"}>{payMsg}</div>}

      {view === "menu" && <div className="swap">
        <select value={canteen} onChange={e => setCanteen(e.target.value)} style={{ width: "100%" }}>
          {canteens.map(c => <option key={c.id} value={c.id}>{c.name}{c.location ? ` — ${c.location}` : ""}{c.is_open === false ? " (closed)" : ""}</option>)}
        </select>
        {cur && <div className={`card status ${cur.is_open === false ? "closed" : "open"}`}>
          <span className="rush-level"><i className="dot" />{cur.is_open === false ? "Closed right now. Orders can't be placed." : cur.busy_minutes ? `Open · pickup in about ${cur.busy_minutes} min` : "Open · taking orders"}</span></div>}
        <RushBanner r={rush} />
        <h2>Menu</h2>
        {menu.length === 0 && <div className="empty">This canteen has not added any items yet.</div>}
        <div className="grid">
          {menu.map(m => (
            <div className={"card item" + (m.is_available ? "" : " off")} key={m.id}>
              {m.image_url && <img className="dish" src={m.image_url} alt={m.name} loading="lazy" />}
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
            <button className="p" style={{ width: "100%" }} disabled={busy || closed} onClick={checkout}>
              {closed ? "Canteen is closed" : busy ? "Placing order…" : college?.payments_enabled ? "Place order and pay" : "Place order (pay at counter)"}</button>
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
              {o.status === "awaiting_payment" && <button className="p" onClick={() => pay(o.id)}>Pay now</button>}
              {canCancel(o) && <button onClick={() => cancel(o.id)}>Cancel order</button>}
              {o.status === "awaiting_payment" && <span className="mu">Held for 15 minutes</span>}
            </div>}
          </div>))}
      </div>}
      <Assistant status={cur ? { is_open: cur.is_open !== false, busy_minutes: cur.busy_minutes } : undefined} canteenId={canteen} canteenName={canteens.find(c => c.id === canteen)?.name || "the canteen"} menu={menu} rush={rush} orders={orders}
        onAdd={(id) => { add(id, 1); setView("menu"); }} />
    </div>
  );
}
