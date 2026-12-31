import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "CanteenAI", short_name: "CanteenAI", lang: "en-IN", scope: "/",
    description: "Pre-order your college canteen food, pay online and collect it with a token number.",
    start_url: "/login", display: "standalone", orientation: "portrait", categories: ["food", "lifestyle"],
    background_color: "#080d0b", theme_color: "#10b981",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
