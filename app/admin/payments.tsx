"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function PaymentsTab({ college }: { college: any }) {
  const [d, setD] = useState<any>(null); const [st, setSt] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => {
    supabase.rpc("payments_overview", { p_college: college.id }).then(({ data, error }) => error ? setErr(error.message) : setD(data));
    fetch("/api/payments/status").then(r => r.json()).then(setSt).catch(() => {});
  }, [college.id]);
  const ready = st?.keys && st?.webhook && st?.serviceRole;
  const step = (ok: boolean, label: string) => <div className="row"><span>{label}</span><span className="badge" style={ok ? {} : { color: "#fbbf24" }}>{ok ? "Done" : "Pending"}</span></div>;
  return (<>
    {err && <div className="err">{err}</div>}
    <h2>Online payments (Razorpay)</h2>
    <div className="card">
      {step(!!st?.keys, "Razorpay Key ID and Secret added")}
      {step(!!st?.webhook, "Razorpay webhook secret added")}
      {step(!!st?.serviceRole, "Supabase service key added (server only)")}
      {step(!!d?.payments_enabled, "Online payment switched on for this college (platform admin does this)")}
      <div className="mu" style={{ marginTop: 8 }}>
        {d?.payments_enabled && ready ? "Online payments are live. Students pay when they place an order."
          : "Online payments are OFF. Orders go straight to the kitchen and are paid at the counter. Complete the steps above to turn them on."}</div>
    </div>
    {d && <>
      <h2>Payment summary</h2>
      <div className="stats">
        <div className="card stat"><span className="mu">Paid online</span><b>₹{d.paid_total}</b></div>
        <div className="card stat"><span className="mu">Paid orders</span><b>{d.paid_count}</b></div>
        <div className="card stat"><span className="mu">Awaiting payment</span><b>{d.awaiting_count}</b></div>
        <div className="card stat"><span className="mu">Failed / expired</span><b>{d.failed_count}</b></div>
      </div>
      <h2>Recent orders</h2>
      <div className="card" style={{ overflowX: "auto" }}><table>
        <thead><tr><th>Token</th><th>Student</th><th>Amount</th><th>Payment</th><th>Order</th><th>Time</th></tr></thead>
        <tbody>{d.recent.length === 0 && <tr><td className="mu">No orders yet</td></tr>}
          {d.recent.map((o: any, i: number) => <tr key={i}><td>#{o.token_number}</td><td>{o.student}</td><td>₹{o.total}</td>
            <td><span className="badge">{o.payment_status === "pending" && !d.payments_enabled ? "pay at counter" : o.payment_status}</span></td>
            <td>{o.status}</td><td className="mu">{new Date(o.created_at).toLocaleString()}</td></tr>)}</tbody></table>
        <div className="mu" style={{ marginTop: 8 }}>Refunds are done in the Razorpay dashboard for now.</div></div>
    </>}
  </>);
}
