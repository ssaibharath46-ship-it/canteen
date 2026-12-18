import Link from "next/link";
import Shell from "@/components/Shell";
import { BUSINESS } from "@/lib/business";

const services = [
  ["Online food pre-ordering", "Browse your college canteen's menu with prices and order in advance from your phone."],
  ["Secure online payment", "Pay with UPI, cards or net banking through Razorpay. We never store your card details."],
  ["Token and live order status", "After payment you get a token number and can follow your order until it is ready."],
  ["Tools for canteens", "Canteens receive paid orders instantly, manage their menu and see sales and demand reports."],
];
const steps = [
  ["Choose your college and canteen", "Sign up with your college email and student ID number."],
  ["Pick your food and pay", "Add items to your cart and pay online."],
  ["Get your token", "Your token number and order details appear right after payment, and the canteen receives the same order."],
  ["Collect when called", "The canteen calls your token when the food is ready. Collect it at the canteen counter."],
];

export default function Home() {
  return (
    <Shell>
      <section style={{ padding: "36px 0 10px" }}>
        <h1 style={{ fontSize: 36, lineHeight: 1.15 }}>Order your college canteen food in advance.<br /><span>Skip the queue.</span></h1>
        <p style={{ fontSize: 17, maxWidth: 640 }} className="mu">
          {BUSINESS.name} is a pre-ordering platform for college canteens. Students order and pay online, get a token number,
          and collect their food from the canteen counter. <b>Pick-up only. No delivery.</b>
        </p>
        <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/login#signup"><button className="p" style={{ padding: "12px 22px" }}>Student sign up</button></Link>
          <Link href="/login"><button style={{ padding: "12px 22px" }}>Log in</button></Link>
        </p>
      </section>

      <h2>What we provide</h2>
      <div className="grid">{services.map(([t, d]) => <div className="card" key={t}><b>{t}</b><div className="mu" style={{ marginTop: 6 }}>{d}</div></div>)}</div>

      <h2 id="how">How it works</h2>
      <div className="grid">{steps.map(([t, d], i) => <div className="card" key={t}><div className="tok">{i + 1}</div><b>{t}</b><div className="mu" style={{ marginTop: 6 }}>{d}</div></div>)}</div>

      <h2>For students</h2>
      <div className="card">Students pay the menu price set by their canteen for the food they order. Orders are for pick-up at the canteen counter. See our <Link href="/refund" style={{ color: "var(--g)" }}>Refund &amp; Cancellation policy</Link>.</div>

      <h2>For colleges and canteens</h2>
      <div className="card">We are onboarding college canteens. Each canteen gets its own login to receive paid orders with token numbers, manage its menu and prices,
        and view sales and demand reports. To add your college or canteen, <Link href="/contact" style={{ color: "var(--g)" }}>contact us</Link>.</div>
    </Shell>
  );
}
