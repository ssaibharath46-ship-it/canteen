// Canteen assistant: answers ONLY from live canteen data (menu, prices, offers, sales, crowd forecast, the student's own orders).
// It never invents items or prices. If it does not have the data, it says so.
export type Item = { id: string; name: string; price: number; effective_price: number; is_available: boolean; offer_percent?: number | null; is_veg?: boolean | null };
export type Ctx = { menu: Item[]; popular: { name: string; qty: number }[]; rush: any; orders: any[]; canteenName: string; status?: { is_open: boolean; busy_minutes?: number | null } };
export type Reply = { text: string; items?: Item[] };

const rs = (n: number) => `₹${Number.isInteger(Number(n)) ? Number(n) : Number(n).toFixed(2)}`;
const hr = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
const price = (i: Item) => Number(i.effective_price ?? i.price);
const byPrice = (a: Item, b: Item) => price(a) - price(b);
const has = (s: string, re: RegExp) => re.test(s);

function findItems(q: string, menu: Item[]) {
  const words = q.split(/[^a-z0-9]+/).filter(w => w.length >= 3);
  return menu.filter(i => {
    const n = i.name.toLowerCase();
    return n.includes(q.replace(/[?.!]/g, "").trim()) || words.some(w => n.split(/[^a-z0-9]+/).some(t => t.length >= 3 && (t === w || t.startsWith(w) || w.startsWith(t))));
  });
}

export const SUGGESTIONS = ["What can I eat under ₹50?", "What's available now?", "What's most popular?", "Any offers?", "Is it busy now?", "My order status"];

function core(raw: string, c: Ctx): Reply {
  const q = raw.toLowerCase().trim();
  const avail = c.menu.filter(i => i.is_available);
  const list = (arr: Item[], n = 5) => arr.slice(0, n);

  if (!q) return { text: "Ask me about the menu, prices, offers, how busy it is, or your order." };
  if (has(q, /^(hi|hello|hey|hii|namaste|good (morning|afternoon|evening))\b/)) return { text: `Hi! I can help you pick food from ${c.canteenName}. Try "What can I eat under ₹50?"` };

  if (has(q, /\b(my order|my token|order status|where is my|is my|token)\b/)) {
    const o = c.orders?.[0];
    if (!o) return { text: "You have no orders yet. Pick something from the menu to get started." };
    const t = o.token_number ? `Token #${o.token_number}` : "Your latest order";
    const map: Record<string, string> = {
      awaiting_payment: `${t} is waiting for payment. Open My orders and tap Pay now (it is held for 15 minutes), or cancel it.`,
      placed: `${t} has been sent to the kitchen and is waiting to be accepted.`, accepted: `${t} has been accepted by the canteen.`,
      preparing: `${t} is being prepared.`, ready: `${t} is READY. Please collect it at ${c.canteenName}.`,
      completed: `${t} was collected. Enjoy your meal!`, cancelled: `${t} was cancelled.`, rejected: `${t} was rejected by the canteen. If you paid, contact us for a refund.`,
    };
    return { text: map[o.status] || `${t} is ${o.status}.` };
  }

  if (has(q, /\b(busy|crowd|crowded|rush|queue|wait|waiting|peak|quiet|empty|free time)\b/)) {
    const r = c.rush;
    if (!r?.enough_data) return { text: "I don't have enough past orders for this canteen yet to predict how busy it gets. Check back after a few days of orders." };
    const now = r.level === "busy" ? "It's busy right now, so expect a wait." : r.level === "moderate" ? "It's moderately busy right now." : "It's quiet right now, a good time to order.";
    const peak = `It's usually busiest ${hr(r.peak_start)} to ${hr(r.peak_end)}.`;
    const tip = r.in_peak ? ` It usually calms down from about ${hr(r.calm_from)}.` : r.now_hour < r.peak_start ? ` Ordering before ${hr(r.peak_start)} should be quicker.` : "";
    const act = r.active_orders > 0 ? ` ${r.active_orders} order${r.active_orders > 1 ? "s are" : " is"} in the kitchen now.` : "";
    return { text: `${now} ${peak}${tip}${act}` };
  }

  if (has(q, /\b(offer|offers|discount|discounts|deal|deals|sale|% ?off|cheaper)\b/)) {
    const on = avail.filter(i => i.offer_percent).sort((a, b) => Number(b.offer_percent) - Number(a.offer_percent));
    return on.length ? { text: `Offers on right now at ${c.canteenName}:`, items: list(on) } : { text: "There are no offers right now. The canteen starts them when there is extra food, so check again later." };
  }

  const rest = q.replace(/\b(non[- ]?veg(etarian)?|veg(etarian|an)?|items?|food|foods|available|now|what|do|you|have|is|are|there|any|show|me|only|options?|please|list|meat|pure)\b/g, " ").replace(/[^a-z0-9 ]/g, " ").trim();
  const specific = rest.length >= 3 ? findItems(rest, c.menu) : [];
  if (has(q, /\b(non[- ]?veg|nonveg|non vegetarian|meat|chicken|egg|eggs|fish|mutton|veg|vegetarian|vegan|pure veg)\b/) && !specific.length) {
    const wantVeg = !has(q, /\b(non[- ]?veg|nonveg|non vegetarian|meat|chicken|egg|eggs|fish|mutton)\b/);
    if (!c.menu.some(i => i.is_veg !== null && i.is_veg !== undefined)) return { text: "The canteen hasn't marked which items are veg or non-veg yet, so I won't guess. Please ask at the counter." };
    const l = avail.filter(i => i.is_veg === wantVeg);
    return l.length ? { text: wantVeg ? "Vegetarian items available now:" : "Non-vegetarian items available now:", items: list(l.sort(byPrice), 8) } : { text: `No ${wantVeg ? "vegetarian" : "non-vegetarian"} items are available right now.` };
  }
  if (has(q, /\b(healthy|health|calorie|calories|protein|diet|allergy|allergic|allergen|spicy|jain|sugar)\b/))
    return { text: "I don't have nutrition, calorie or allergen details for these items yet, so I won't guess. Please ask the canteen counter. I can tell you what's available, veg or non-veg, and the prices." };

  const budget = q.match(/(?:under|below|less than|within|upto|up to|max|maximum|budget(?: of)?|for|around)\s*(?:rs\.?|inr|₹)?\s*(\d{1,4})\b/) || q.match(/(?:₹|rs\.?\s*)(\d{1,4})\b/) || q.match(/\b(\d{1,4})\s*(?:rs|rupees|₹)/);
  if (budget) {
    const n = Number(budget[1]); const ok = avail.filter(i => price(i) <= n).sort(byPrice);
    if (ok.length) return { text: `Here's what you can get for ${rs(n)} or less:`, items: list(ok) };
    const cheapest = [...avail].sort(byPrice)[0];
    return cheapest ? { text: `Nothing is available for ${rs(n)} or less right now. The cheapest item is ${cheapest.name} at ${rs(price(cheapest))}.`, items: [cheapest] } : { text: "No items are available right now." };
  }

  if (has(q, /\b(cheap|cheapest|lowest price|least expensive)\b/)) {
    const ok = [...avail].sort(byPrice); return ok.length ? { text: "Cheapest items available now:", items: list(ok, 3) } : { text: "No items are available right now." };
  }

  const m = findItems(q, c.menu);
  if (m.length && !has(q, /\b(popular|recommend|suggest|best|top)\b/)) {
    const a = m.filter(i => i.is_available);
    if (a.length) return { text: a.length === 1 ? `Yes, ${a[0].name} is available at ${rs(price(a[0]))}${a[0].offer_percent ? ` (${a[0].offer_percent}% off)` : ""}.` : "Yes, these match:", items: list(a) };
    return { text: `${m[0].name} is sold out right now. Here's what is available:`, items: list([...avail].sort(byPrice), 3) };
  }

  if (has(q, /\b(popular|bestseller|best seller|best|top|famous|favourite|favorite|most ordered|recommend|suggest|suggestion|what should i)\b/)) {
    const names = (c.popular || []).map(p => p.name.toLowerCase());
    const top = avail.filter(i => names.includes(i.name.toLowerCase())).sort((a, b) => names.indexOf(a.name.toLowerCase()) - names.indexOf(b.name.toLowerCase()));
    return top.length ? { text: "Most ordered here in the last 2 weeks:", items: list(top, 3) } : { text: "I don't have enough sales history to say what's most popular yet. Here's what's available:", items: list([...avail].sort(byPrice), 3) };
  }

  if (has(q, /\b(available|menu|have|items|food|eat|hungry|serve|serving|today|now)\b/))
    return avail.length ? { text: `Available now at ${c.canteenName}:`, items: list([...avail].sort(byPrice), 8) } : { text: "Nothing is available right now. The canteen may be closed or between meals." };

  return { text: 'I can help with what\'s available, prices ("under ₹50"), offers, the most popular items, how busy it is, and your order status. What would you like?' };
}

export function answer(raw: string, c: Ctx): Reply {
  const r = core(raw, c);
  if (c.status && c.status.is_open === false && r.items?.length) return { ...r, text: `${r.text} (Note: the canteen is closed right now, so you can't order yet.)` };
  if (c.status?.is_open && c.status.busy_minutes && r.items?.length) return { ...r, text: `${r.text} Pickup is about ${c.status.busy_minutes} min right now.` };
  return r;
}
