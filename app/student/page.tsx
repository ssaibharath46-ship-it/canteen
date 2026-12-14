"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Student() {
  const r = useRouter();
  const [college, setCollege] = useState<any>(null);
  const [canteens, setCanteens] = useState<any[]>([]);
  const [canteen, setCanteen] = useState("");
  const [menu, setMenu] = useState<any[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orders, setOrders] = useState<any[]>([]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    const { data } = await supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(10);
    setOrders(data || []);
  }, []);

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return r.push("/");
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
    const { data: sess } = await supabase.auth.getSession();
    const headers = { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token}` };
    const res = await fetch("/api/payments/create-order", { method: "POST", headers, body: JSON.stringify({ orderId }) });
    const j = await res.json();
    if (!res.ok) { setErr(j.error || "Could not start payment"); return; }
    await new Promise<void>((ok, bad) => {
      if ((window as any).Razorpay) return ok();
      const sc = document.createElement("script"); sc.src = "https://checkout.razorpay.com/v1/checkout.js";
      sc.onload = () => ok(); sc.onerror = () => bad(); document.body.appendChild(sc);
    }).catch(() => setErr("Could not load payment window"));
    if (!(window as any).Razorpay) return;
    const rz = new (window as any).Razorpay({
      key: j.keyId, amount: j.amount, currency: "INR", order_id: j.razorpayOrderId, name: "CanteenAI",
      handler: async (resp: any) => {
        await fetch("/api/payments/verify", { method: "POST", headers, body: JSON.stringify(resp) });
        loadOrders();
      },
      theme: { color: "#10b981" },
    });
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
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/"); }}>Sign out</button>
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
      <h2>My orders</h2>
      {orders.length === 0 && <div className="mu">No orders yet.</div>}
      {orders.map(o => (
        <div className="card" key={o.id} style={{ marginBottom: 10 }}>
          <div className="row"><span className="tok">#{o.token_number}</span><span className="badge">{o.status}</span></div>
          {o.order_items?.map((i: any) => <div className="mu" key={i.id}>{i.item_name} × {i.quantity}</div>)}
          <div className="row"><span className="mu">{new Date(o.created_at).toLocaleString()}</span><b>₹{o.total}</b></div>
          {o.status === "awaiting_payment" && <button className="p" onClick={() => pay(o.id)}>Pay now (order held for 15 min)</button>}
        </div>))}
    </div>
  );
}
