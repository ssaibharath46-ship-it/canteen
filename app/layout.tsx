import "./globals.css";
export const metadata = { title: "CanteenAI", description: "Pre-order your college canteen food online and collect it with a token. Pick-up only." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
