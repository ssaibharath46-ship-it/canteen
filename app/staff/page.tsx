"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Aurora from "@/components/Aurora";
import MenuManager from "@/components/MenuManager";
import AITab from "@/components/AITab";
import OffersTab from "@/components/OffersTab";
import CanteenStatus from "@/components/CanteenStatus";

const NEXT: Record<string, string[]> = {
  placed: ["accepted", "rejected"], accepted: ["preparing"], preparing: ["ready"], ready: ["completed"],
};
function PreparedForm() {
  const [items, setItems] = useState<any[]>([]); const [vals, setVals] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  useEffect(() => {
    (async () => {
      const { data: m } = await supabase.from("memberships").select("canteen_id, role").in("role", ["staff", "manager"]);
      const cid = m?.[0]?.canteen_id; if (!cid) return;
      const { data } = await supabase.from("menu_items").select("id,name").eq("canteen_id", cid).order("name"); setItems(data || []);
    })();
  }, []);
  async function save(id: string) {
    const { data, error } = await supabase.rpc("record_prepared", { p_item: id, p_date: new Date().toLocaleDateString("en-CA"), p_prepared: Number(vals[id]) });
    setMsg(x => ({ ...x, [id]: error ? error.message : `Sold ${data.sold} · left over ${data.wasted}` }));
  }
  if (!items.length) return null;
  return (<>
    <h2>End of day: how many did you prepare today?</h2>
    <div className="card">{items.map(i => <div className="row" key={i.id}><span>{i.name}</span>
      <span><input type="number" min="0" placeholder="prepared" style={{ width: 100 }} value={vals[i.id] || ""} onChange={e => setVals(v => ({ ...v, [i.id]: e.target.value }))} />
      {" "}<button disabled={!vals[i.id]} onClick={() => save(i.id)}>Save</button></span>
      <span className="mu">{msg[i.id]}</span></div>)}
      <div className="mu">Enter this once, at closing time. The system counts what sold and works out the waste, which makes tomorrow's forecast smarter.</div></div></>);
}

const LABEL: Record<string, string> = {
  accepted: "Accept", rejected: "Reject", preparing: "Start preparing", ready: "Ready — call token", completed: "Handed over",
};
export default function Staff() {
  const r = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("orders"); const [mine, setMine] = useState<any>(null);
  useEffect(() => {
    supabase.from("memberships").select("canteen_id, college_id, canteens(name), colleges(name)").in("role", ["staff", "manager"]).then(({ data }) => {
      const m: any = data?.[0]; if (m) setMine({ id: m.canteen_id, college_id: m.college_id, name: m.canteens?.name, college: m.colleges?.name });
    });
  }, []);

  const load = useCallback(async () => {
    const { data } = await supabase.from("orders").select("*, order_items(*), canteens(name)")
      .in("status", ["placed", "accepted", "preparing", "ready"]).order("created_at");
    setOrders(data || []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (!data.session) { if (navigator.onLine) r.push("/login"); } else load(); });
    const ch = supabase.channel("kitchen").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, load).subscribe();
    const t = setInterval(load, 15000);
    return () => { supabase.removeChannel(ch); clearInterval(t); };
  }, []);

  async function setStatus(id: string, s: string) {
    setErr("");
    const { error } = await supabase.rpc("set_order_status", { p_order: id, p_status: s });
    if (error) setErr(error.message); else load();
  }
  return (
    <div className="wrap">
      <Aurora />
      <header><h1>Canteen<span>AI</span> <span className="mu">· {mine?.name || "Kitchen"}{mine?.college ? ` · ${mine.college}` : ""}</span></h1>
        <button onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}>Sign out</button></header>
      {mine && <CanteenStatus canteenId={mine.id} />}
      <div className="tabs">{[["orders", "Orders"], ["menu", "Menu"], ["offers", "Offers"], ["ai", "AI forecast"]].map(([k, l]) =>
        <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
      {err && <div className="err">{err}</div>}
      {tab === "menu" && mine && <MenuManager canteen={mine} />}
      {tab === "offers" && mine && <OffersTab canteen={mine} />}
      {tab === "ai" && mine && <AITab canteens={[{ id: mine.id, name: mine.name }]} />}
      {tab === "orders" && <>
      {orders.length === 0 && <div className="empty">No active orders right now. New paid orders appear here live.</div>}
      <div className="grid">
        {orders.map(o => (
          <div className="card" key={o.id}>
            <div className="row"><span className="tok">Token #{o.token_number}</span><span className={`badge s-${o.status}`}>{o.payment_status === "paid" ? "PAID" : "pay at counter"} · {o.status}</span></div>
            <div className="mu">{o.canteens?.name}</div>
            <div><b>{o.student_name}</b> <span className="mu">· ID {o.student_id || "—"}</span></div>
            {o.order_items?.map((i: any) => <div key={i.id}>{i.item_name} × {i.quantity}</div>)}
            <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
              {(NEXT[o.status] || []).map(s => <button key={s} className={s === "rejected" ? "" : "p"} onClick={() => setStatus(o.id, s)}>{LABEL[s] || s}</button>)}
            </div>
          </div>))}
      </div>
      <PreparedForm />
      </>}
    </div>
  );
}
