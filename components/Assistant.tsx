"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { answer, SUGGESTIONS, type Ctx, type Item, type Reply } from "@/lib/assistant";

type Msg = { from: "bot" | "me"; text: string; items?: Item[] };

export default function Assistant({ canteenId, canteenName, menu, rush, orders, onAdd, status }: {
  canteenId: string; canteenName: string; menu: Item[]; rush: any; orders: any[]; onAdd: (id: string) => void; status?: { is_open: boolean; busy_minutes?: number | null };
}) {
  const [open, setOpen] = useState(false); const [typing, setTyping] = useState(false); const [q, setQ] = useState("");
  const [popular, setPopular] = useState<any[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "bot", text: "Hi! I'm the canteen assistant. I only use the live menu, so I never make up items or prices. What would you like?" }]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open || !canteenId) return; supabase.rpc("popular_items", { p_canteen: canteenId }).then(({ data }) => setPopular(data || [])); }, [open, canteenId]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, typing, open]);

  function ask(text: string) {
    const t = text.trim(); if (!t) return;
    setMsgs(m => [...m, { from: "me", text: t }]); setQ(""); setTyping(true);
    const ctx: Ctx = { menu, popular, rush, orders, canteenName, status };
    const r: Reply = answer(t, ctx);
    setTimeout(() => { setTyping(false); setMsgs(m => [...m, { from: "bot", text: r.text, items: r.items }]); }, 550);
  }
  function add(i: Item) { onAdd(i.id); setMsgs(m => [...m, { from: "bot", text: `Added ${i.name} to your cart. Open the Menu tab to check out.` }]); }

  if (!open) return <button className="ai-fab" onClick={() => setOpen(true)} aria-label="Open canteen assistant"><span>✨</span> Ask</button>;
  return (
    <div className="ai-panel" role="dialog" aria-label="Canteen assistant">
      <div className="ai-head"><div><b>Canteen assistant</b><div className="mu">Reads only the live menu</div></div><button onClick={() => setOpen(false)} aria-label="Close">✕</button></div>
      <div className="ai-body">
        {msgs.map((m, i) => (
          <div key={i} className={`ai-msg ${m.from}`}>
            <div className="bubble">{m.text}</div>
            {m.items?.map(it => (
              <div className="ai-item" key={it.id}>
                <div><b>{it.name}</b>{it.offer_percent ? <span className="off-tag">{it.offer_percent}% off</span> : null}
                  <div className="mu">{it.offer_percent ? <><s>₹{it.price}</s> </> : null}₹{it.effective_price ?? it.price}</div></div>
                <button className="p" style={{ minHeight: 36, padding: "6px 14px" }} onClick={() => add(it)}>Add</button>
              </div>))}
          </div>))}
        {typing && <div className="ai-msg bot"><div className="bubble typing"><i /><i /><i /></div></div>}
        <div ref={end} />
      </div>
      <div className="ai-chips">{SUGGESTIONS.map(s => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>
      <form className="ai-input" onSubmit={e => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Ask about food, prices, offers…" />
        <button className="p" disabled={!q.trim()}>Send</button>
      </form>
    </div>
  );
}
