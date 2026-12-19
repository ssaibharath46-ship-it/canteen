"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

async function compress(file: File, max = 900): Promise<Blob> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { throw new Error("Could not read this image. Please use a JPG or PNG photo."); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("Could not process the image")), "image/jpeg", 0.82));
}
const vegVal = (v: boolean | null) => v === true ? "veg" : v === false ? "nonveg" : "";
const vegBool = (s: string) => s === "veg" ? true : s === "nonveg" ? false : null;

export default function MenuManager({ canteen }: { canteen: { id: string; college_id: string } }) {
  const [items, setItems] = useState<any[]>([]); const [err, setErr] = useState(""); const [busyId, setBusyId] = useState("");
  const [n, setN] = useState(""); const [p, setP] = useState(""); const [v, setV] = useState(""); const [dsc, setDsc] = useState("");
  const load = useCallback(async () => {
    const { data } = await supabase.from("menu_items").select("*").eq("canteen_id", canteen.id).order("name"); setItems(data || []);
  }, [canteen.id]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const { error } = await supabase.from("menu_items").insert({ college_id: canteen.college_id, canteen_id: canteen.id, name: n, price: Number(p), is_veg: vegBool(v), description: dsc || null });
    if (error) setErr(error.message); else { setN(""); setP(""); setV(""); setDsc(""); load(); }
  }
  async function upd(id: string, patch: any) {
    const { error } = await supabase.from("menu_items").update(patch).eq("id", id);
    if (error) setErr(error.message); else load();
  }
  async function photo(item: any, file?: File | null) {
    if (!file) return; setErr(""); setBusyId(item.id);
    try {
      const blob = await compress(file);
      const path = `${canteen.id}/${item.id}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("menu-images").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (up.error) throw new Error(up.error.message);
      const url = supabase.storage.from("menu-images").getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from("menu_items").update({ image_url: url }).eq("id", item.id);
      if (error) throw new Error(error.message);
      const old = item.image_url?.split("/menu-images/")[1]; if (old) await supabase.storage.from("menu-images").remove([old]);
      load();
    } catch (e: any) { setErr(e.message || "Upload failed"); }
    setBusyId("");
  }
  return (<>
    <h2>Your menu</h2>
    {err && <div className="err">{err}</div>}
    <form className="form" onSubmit={add}>
      <input placeholder="Item name" value={n} onChange={e => setN(e.target.value)} required />
      <input placeholder="Price ₹" type="number" min="0" step="0.5" value={p} onChange={e => setP(e.target.value)} required style={{ width: 110 }} />
      <select value={v} onChange={e => setV(e.target.value)}><option value="">Veg / non-veg?</option><option value="veg">Veg</option><option value="nonveg">Non-veg</option></select>
      <input placeholder="Short description (optional)" value={dsc} onChange={e => setDsc(e.target.value)} style={{ minWidth: 220 }} />
      <button className="p">Add item</button></form>
    {items.length === 0 && <div className="empty">No items yet. Add your first item above, then tap its photo box to add a picture.</div>}
    {items.map(i => (
      <div className="card mrow" key={i.id}>
        <label className="thumb" title="Add or change photo">
          {i.image_url ? <img src={i.image_url} alt={i.name} /> : <span>{busyId === i.id ? "Uploading…" : "＋ Photo"}</span>}
          {busyId === i.id && i.image_url && <em>Uploading…</em>}
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { photo(i, e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <div className="mfields">
          <div className="row"><b>{i.name}</b>
            <button onClick={() => upd(i.id, { is_available: !i.is_available })}>{i.is_available ? "Available" : "Sold out"}</button></div>
          <div className="form" style={{ margin: 0 }}>
            <input type="number" defaultValue={i.price} style={{ width: 92 }} aria-label="Price" onBlur={e => Number(e.target.value) !== Number(i.price) && upd(i.id, { price: Number(e.target.value) })} />
            <select value={vegVal(i.is_veg)} onChange={e => upd(i.id, { is_veg: vegBool(e.target.value) })} aria-label="Veg or non-veg">
              <option value="">Veg / non-veg?</option><option value="veg">Veg</option><option value="nonveg">Non-veg</option></select>
            <input defaultValue={i.description || ""} placeholder="Description" style={{ flex: 1, minWidth: 160 }} aria-label="Description" onBlur={e => (e.target.value || "") !== (i.description || "") && upd(i.id, { description: e.target.value || null })} />
          </div>
        </div>
      </div>))}
    <div className="mu" style={{ marginTop: 8 }}>Photos are resized automatically. Tap the photo box to add or change a picture.</div></>);
}
