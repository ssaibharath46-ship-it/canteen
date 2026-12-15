"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export default function MenuManager({ canteen }: { canteen: { id: string; college_id: string } }) {
  const [items, setItems] = useState<any[]>([]);
  const [n, setN] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const load = useCallback(async () => {
    const { data } = await supabase.from("menu_items").select("*").eq("canteen_id", canteen.id).order("name"); setItems(data || []);
  }, [canteen.id]);
  useEffect(() => { load(); }, [load]);
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const { error } = await supabase.from("menu_items").insert({ college_id: canteen.college_id, canteen_id: canteen.id, name: n, price: Number(p) });
    if (error) setErr(error.message); else { setN(""); setP(""); load(); }
  }
  async function upd(id: string, patch: any) {
    const { error } = await supabase.from("menu_items").update(patch).eq("id", id);
    if (error) setErr(error.message); else load();
  }
  return (<>
    <h2>Your menu</h2>
    {err && <div className="err">{err}</div>}
    <form className="form" onSubmit={add}>
      <input placeholder="Item name" value={n} onChange={e => setN(e.target.value)} required />
      <input placeholder="Price ₹" type="number" min="0" step="0.5" value={p} onChange={e => setP(e.target.value)} required style={{ width: 110 }} />
      <button className="p">Add item</button></form>
    <div className="card"><table><tbody>{items.map(i => <tr key={i.id}>
      <td>{i.name}</td>
      <td><input type="number" defaultValue={i.price} style={{ width: 90 }} onBlur={e => Number(e.target.value) !== Number(i.price) && upd(i.id, { price: Number(e.target.value) })} /></td>
      <td><button onClick={() => upd(i.id, { is_available: !i.is_available })}>{i.is_available ? "Available" : "Sold out"}</button></td>
    </tr>)}</tbody></table>
    <div className="mu" style={{ marginTop: 8 }}>Change a price by editing the number. Tap "Available" to mark an item sold out.</div></div></>);
}
