import "./globals.css";
import type { Viewport } from "next";
import ThemePicker from "@/components/ThemePicker";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import OfflineBanner from "@/components/OfflineBanner";
export const metadata = {
  title: "CanteenAI", description: "Pre-order your college canteen food online and collect it with a token. Pick-up only.",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "CanteenAI", statusBarStyle: "black-translucent" as const },
};
export const viewport: Viewport = { themeColor: "#10b981", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: 'try{var t=localStorage.getItem("ca-theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}' }} />
        {children}
        <ThemePicker />
        <ServiceWorkerRegister />
        <OfflineBanner />
      </body>
    </html>
  );
}
