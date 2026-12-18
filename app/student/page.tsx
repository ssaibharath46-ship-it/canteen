"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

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
  const [payMsg, setPayMsg] = useState("");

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
    supabase.from("menu_items").select("*").eq("canteen_id", canteen).order("name").then(({ data }) => setMenu(data || []));
  }, [canteen]);

  const lines = menu.filter(m => cart[m.id] > 0);
  const total = lines.reduce((t, m) => t + m.price * cart[m.id], 0);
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

  async function checkout() {
    setBusy(true); setErr("");
    const items = lines.map(m => ({ menu_item_id: m.id, quantity: cart[m.id] }));
    const { data: orderId, error } = await supabase.rpc("place_order", { p_canteen: canteen, p_items: items, p_key: crypto.randomUUID() });
    setBusy(false);
    if (error) return setErr(error.message);
    setCart({}); await loadOrders();
    if (college?.payments_enabled) pay(orderId as string);
  }

  return (
    <div className="wrap">
      <header>
        <h1>Canteen<span>AI</span> <span className="mu">· {college?.name}</span></h1>
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}>Sign out</button>
      </header>
      <select value={canteen} onChange={e => setCanteen(e.target.value)}>
        {canteens.map(c => <option key={c.id} value={c.id}>{c.name} — {c.location}</option>)}
      </select>
      <h2>Menu</h2>
      <div className="grid">
        {menu.map(m => (
          <div className="card" key={m.id}>
            <b>{m.name}</b><div className="mu">{m.description}</div>
            <div className="row"><span>₹{m.price}</span>
              {m.is_available ? <span><button onClick={() => add(m.id, -1)}>−</button> {cart[m.id] || 0} <button onClick={() => add(m.id, 1)}>+</button></span> : <span className="mu">Unavailable</span>}
            </div>
          </div>))}
      </div>
      {lines.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          {lines.map(m => <div className="row" key={m.id}><span>{m.name} × {cart[m.id]}</span><span>₹{m.price * cart[m.id]}</span></div>)}
          <div className="row"><b>Total (final price is confirmed by the server)</b><b>₹{total}</b></div>
          {err && <div className="err">{err}</div>}
          <button className="p" disabled={busy} onClick={checkout}>Place order</button>
        </div>)}
      {orders.filter(o => o.status === "ready").map(o => (
        <div className="card" key={"r" + o.id} style={{ marginTop: 16, borderColor: "var(--g)", background: "#0f3326" }}>
          <div className="tok">🔔 Token #{o.token_number} is READY</div>
          <div>Please collect your food from <b>{o.canteens?.name}</b>.</div>
          {o.order_items?.map((i: any) => <div className="mu" key={i.id}>{i.item_name} × {i.quantity}</div>)}
        </div>))}
      {payMsg && <div className="err" style={{ marginTop: 12 }}>{payMsg}</div>}
      <h2>My orders</h2>
      {orders.length === 0 && <div className="mu">No orders yet.</div>}
      {orders.map(o => (
        <div className="card" key={o.id} style={{ marginBottom: 10 }}>
          <div className="row"><span className="tok">{o.token_number ? `#${o.token_number}` : "Token after payment"}</span><span className="badge">{STATUS[o.status] || o.status}</span></div>
          {o.order_items?.map((i: any) => <div className="mu" key={i.id}>{i.item_name} × {i.quantity}</div>)}
          <div className="row"><span className="mu">{new Date(o.created_at).toLocaleString()}</span><b>₹{o.total}</b></div>
          {o.status === "awaiting_payment" && <button className="p" onClick={() => pay(o.id)}>Pay now (order held for 15 min)</button>}
        </div>))}
    </div>
  );
}
