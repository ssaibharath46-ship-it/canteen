import Shell from "@/components/Shell";
import { BUSINESS } from "@/lib/business";
export const metadata = { title: "Contact us | CanteenAI" };
export default function Contact() {
  return (<Shell>
    <h1>Contact us</h1>
    <p className="mu">For help with an order, refunds, adding your college or canteen, or any other question.</p>
    <div className="card">
      <div className="row"><span className="mu">Business name</span><b>{BUSINESS.name}</b></div>
      <div className="row"><span className="mu">Email</span><b><a href={`mailto:${BUSINESS.email}`} style={{ color: "var(--g)" }}>{BUSINESS.email}</a></b></div>
      {BUSINESS.phone && <div className="row"><span className="mu">Phone</span><b>{BUSINESS.phone}</b></div>}
      {BUSINESS.address && <div className="row"><span className="mu">Address</span><b>{BUSINESS.address}</b></div>}
    </div>
    <p className="mu">We usually reply within 1-2 working days. Please include your student ID and token number for order queries.</p>
  </Shell>);
}
