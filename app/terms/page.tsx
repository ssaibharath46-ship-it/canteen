import Shell from "@/components/Shell";
import { BUSINESS } from "@/lib/business";
export const metadata = { title: "Terms & Conditions | CanteenAI" };
export default function Terms() {
  const P = ({ t, children }: any) => <><h2>{t}</h2><div className="card">{children}</div></>;
  return (<Shell>
    <h1>Terms &amp; Conditions</h1><div className="mu">Last updated: {BUSINESS.updated}</div>
    <P t="1. About the service">{BUSINESS.name} lets students of participating colleges pre-order food from their college canteen and pay online. Food is prepared and handed over by the canteen. {BUSINESS.name} provides the ordering and payment platform. We do not deliver food; orders are for pick-up at the canteen counter.</P>
    <P t="2. Accounts">You must sign up with your real name, your college email and your student ID number. You are responsible for keeping your password safe and for all activity on your account. One student ID can be registered once per college.</P>
    <P t="3. Orders and prices">Prices are set by each canteen and shown before you pay. The final amount is calculated on our server when you place the order. An order is confirmed, and a token number is issued, only after payment succeeds. Orders waiting for payment are cancelled automatically after 15 minutes.</P>
    <P t="4. Payments">Online payments are processed by Razorpay. We do not store your card, UPI or bank details. Payments are subject to Razorpay's terms.</P>
    <P t="5. Collecting your order">Show your token number at the canteen counter. The canteen may ask to see your student ID. Please collect your food promptly when your token is called.</P>
    <P t="6. Cancellations and refunds">See our Refund &amp; Cancellation Policy.</P>
    <P t="7. Acceptable use">Do not misuse the service, attempt to access other users' data, place false orders or use another person's identity.</P>
    <P t="8. Availability">We aim to keep the service available but cannot guarantee uninterrupted access. Menu items and prices may change, and items may sell out.</P>
    <P t="9. Contact">Questions about these terms: {BUSINESS.email}.</P>
  </Shell>);
}
