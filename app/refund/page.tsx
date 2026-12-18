import Shell from "@/components/Shell";
import { BUSINESS } from "@/lib/business";
export const metadata = { title: "Refund & Cancellation Policy | CanteenAI" };
export default function Refund() {
  const P = ({ t, children }: any) => <><h2>{t}</h2><div className="card">{children}</div></>;
  return (<Shell>
    <h1>Refund &amp; Cancellation Policy</h1><div className="mu">Last updated: {BUSINESS.updated}</div>
    <P t="Unpaid orders">An order that is not paid within 15 minutes is cancelled automatically. No money is charged.</P>
    <P t="When you get a full refund">If the canteen rejects or cannot fulfil your paid order, if an item is unavailable, or if you are charged more than once for the same order, you will receive a full refund of the affected amount.</P>
    <P t="Cancelling a paid order">To cancel a paid order, contact us before the canteen starts preparing it. Once preparation has started, the order cannot normally be cancelled or refunded.</P>
    <P t="Quality issues">If there is a problem with your food, tell the canteen at the counter or contact us. We will review it with the canteen and refund where appropriate.</P>
    <P t="How refunds are paid">Approved refunds are sent to the original payment method (UPI, card or bank) and usually reach your account within 5-7 working days, depending on your bank.</P>
    <P t="Delivery">We do not offer delivery. All orders are for pick-up at the canteen counter.</P>
    <P t="How to request a refund">Email {BUSINESS.email} with your name, student ID, token number and the time of your order.</P>
  </Shell>);
}
