import "./globals.css";
import type { Viewport } from "next";
export const metadata = {
  title: "CanteenAI", description: "Pre-order your college canteen food online and collect it with a token. Pick-up only.",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "CanteenAI", statusBarStyle: "black-translucent" as const },
};
export const viewport: Viewport = { themeColor: "#10b981", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
