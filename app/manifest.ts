import type { MetadataRoute } from "next";

// Makes the site installable: "Add to Home screen" on Android and iPhone.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aurum Jewellers",
    short_name: "Aurum",
    description: "Gold jewellery priced transparently at today's gold rate.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbf7f0",
    theme_color: "#6e1530",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop all jewellery", url: "/shop" },
      { name: "My cart", url: "/cart" },
    ],
  };
}
