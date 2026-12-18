import Shell from "@/components/Shell";
import { BUSINESS } from "@/lib/business";
export const metadata = { title: "Privacy Policy | CanteenAI" };
export default function Privacy() {
  const P = ({ t, children }: any) => <><h2>{t}</h2><div className="card">{children}</div></>;
  return (<Shell>
    <h1>Privacy Policy</h1><div className="mu">Last updated: {BUSINESS.updated}</div>
    <P t="What we collect">Your name, college email, student ID number, the college you belong to, and your order history (items, amounts, token numbers and times). For canteen staff, we store the login email created for them.</P>
    <P t="Why we collect it">To create your account, confirm you belong to a college, process and show your orders, let the canteen verify the order at pick-up, and provide sales and demand reports to the canteen and platform administrators.</P>
    <P t="Payments">Payments are handled by Razorpay. Card, UPI and bank details are entered on Razorpay's secure payment window and are not stored by us. We keep only the payment status and reference for each order.</P>
    <P t="Who can see your data">The canteen you order from sees your name, student ID and order details. Platform administrators can see account and order records for support and operations. We do not sell your personal data.</P>
    <P t="Storage and security">Data is stored with our database provider (Supabase) using access rules that limit each user to the data they are allowed to see. Passwords are stored in hashed form.</P>
    <P t="Your choices">You can ask us to correct or delete your account data by writing to {BUSINESS.email}. Some payment records may need to be kept for legal and accounting reasons.</P>
    <P t="Contact">{BUSINESS.email}</P>
  </Shell>);
}
