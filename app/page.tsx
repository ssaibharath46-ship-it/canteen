import Link from "next/link";
import Shell from "@/components/Shell";
import Reveal from "@/components/Reveal";
import InstallApp from "@/components/InstallApp";
import { BUSINESS } from "@/lib/business";

const services = [
  ["🍽️", "Online food pre-ordering", "Browse your college canteen's menu with prices and order in advance from your phone."],
  ["💳", "Secure online payment", "Pay with UPI, cards or net banking through Razorpay. We never store your card details."],
  ["🎟️", "Token and live order status", "After payment you get a token number and can follow your order until it is ready."],
  ["📊", "Tools for canteens", "Canteens receive paid orders instantly, manage their menu and see sales and demand reports."],
];
const steps = [
  ["Choose your college and canteen", "Sign up with your college email and student ID number."],
  ["Pick your food and pay", "Add items to your cart and pay online."],
  ["Get your token", "Your token number and order details appear right after payment, and the canteen receives the same order."],
  ["Collect when called", "The canteen calls your token when the food is ready. Collect it at the canteen counter."],
];
const ribbon = ["Pre-order", "Pay online", "Get a token", "Collect at the counter", "Pick-up only", "No delivery"];

export default function Home() {
  return (
    <Shell aurora>
      <noscript><style>{".reveal{opacity:1!important;transform:none!important}"}</style></noscript>

      <section className="lp-hero">
        <div className="lp-copy rise">
          <span className="lp-pill"><i /> Now onboarding college canteens</span>
          <h1 className="lp-title">Order your college canteen food in advance.<br /><span className="grad">Skip the queue.</span></h1>
          <p className="lp-lead">
            {BUSINESS.name} is a pre-ordering platform for college canteens. Students order and pay online, get a token number,
            and collect their food from the canteen counter. <b>Pick-up only. No delivery.</b>
          </p>
          <div className="lp-cta">
            <Link href="/login#signup"><button className="p glow" style={{ padding: "14px 26px", fontSize: 16 }}>Student sign up</button></Link>
            <Link href="/login"><button className="ghost" style={{ padding: "14px 26px", fontSize: 16 }}>Log in</button></Link>
          </div>
          <InstallApp className="lp-install" />
        </div>

        <div className="lp-stage rise" style={{ animationDelay: ".15s" }} aria-hidden="true">
          <span className="chip c1">UPI ✓</span>
          <span className="chip c2">Pick-up only</span>
          <span className="chip c3">Token issued</span>
          <div className="phone">
            <div className="notch" />
            <div className="mock-head">Example order</div>
            <div className="mock-token">#12</div>
            <div className="mock-steps"><span className="st a">Paid</span><span className="st b">Preparing</span><span className="st c">Ready</span></div>
            <div className="mock-bar"><i /></div>
            <div className="mock-ready">🔔 Token #12 is ready. Collect at the counter.</div>
            <div className="mock-note">Illustration</div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="track">{[...ribbon, ...ribbon, ...ribbon, ...ribbon].map((t, i) => <span key={i}>{t}<em>✦</em></span>)}</div>
      </div>

      <Reveal><h2 className="lp-h2">What we provide</h2></Reveal>
      <div className="lp-grid">
        {services.map(([icon, t, d], i) => (
          <Reveal key={t} delay={i * 90}>
            <div className="lp-card"><div className="ico">{icon}</div><b>{t}</b><p>{d}</p></div>
          </Reveal>))}
      </div>

      <Reveal><h2 className="lp-h2" id="how">How it works</h2></Reveal>
      <div className="lp-steps">
        {steps.map(([t, d], i) => (
          <Reveal key={t} delay={i * 110}>
            <div className="lp-step"><div className="num">{i + 1}</div><b>{t}</b><p>{d}</p></div>
          </Reveal>))}
      </div>

      <div className="lp-two">
        <Reveal>
          <div className="lp-card wide"><h3>For students</h3>
            <p>Students pay the menu price set by their canteen for the food they order. Orders are for pick-up at the canteen counter. See our <Link href="/refund">Refund &amp; Cancellation policy</Link>.</p></div>
        </Reveal>
        <Reveal delay={120}>
          <div className="lp-card wide"><h3>For colleges and canteens</h3>
            <p>We are onboarding college canteens. Each canteen gets its own login to receive paid orders with token numbers, manage its menu and prices, and view sales and demand reports. To add your college or canteen, <Link href="/contact">contact us</Link>.</p></div>
        </Reveal>
      </div>
    </Shell>
  );
}
