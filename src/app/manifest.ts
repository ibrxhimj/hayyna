import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hayyna · What's on in your town",
    short_name: "Hayyna",
    description: "Local events, clubs and places to meet in Al Dhafra's towns.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f2f7",
    theme_color: "#0b7a75",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
