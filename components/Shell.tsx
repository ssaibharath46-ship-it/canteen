import Link from "next/link";
import { BUSINESS } from "@/lib/business";
import Aurora from "@/components/Aurora";

export default function Shell({ children, aurora = false }: { children: React.ReactNode; aurora?: boolean }) {
  return (
    <div className="wrap" style={{ maxWidth: aurora ? 1080 : 900 }}>
      {aurora && <Aurora rich />}
      <header>
        <Link href="/" style={{ textDecoration: "none", color: "inherit" }}><h1>Canteen<span>AI</span></h1></Link>
        <nav style={{ display: "flex", gap: 14, fontSize: 14, flexWrap: "wrap" }}>
          <Link href="/#how" style={{ color: "var(--mu)" }}>How it works</Link>
          <Link href="/contact" style={{ color: "var(--mu)" }}>Contact</Link>
          <Link href="/login" style={{ color: "var(--g)", fontWeight: 600 }}>Log in</Link>
        </nav>
      </header>
      {children}
      <footer style={{ marginTop: 48, paddingTop: 18, borderTop: "1px solid var(--line)", display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13 }} className="mu">
        <span>© {new Date().getFullYear()} {BUSINESS.name}</span>
        <Link href="/terms" style={{ color: "var(--mu)" }}>Terms &amp; Conditions</Link>
        <Link href="/privacy" style={{ color: "var(--mu)" }}>Privacy Policy</Link>
        <Link href="/refund" style={{ color: "var(--mu)" }}>Refund &amp; Cancellation</Link>
        <Link href="/contact" style={{ color: "var(--mu)" }}>Contact us</Link>
      </footer>
    </div>
  );
}
