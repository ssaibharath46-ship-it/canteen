import "./globals.css";
export const metadata = { title: "CanteenAI", description: "Smart Food. Zero Queues. Less Waste." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
