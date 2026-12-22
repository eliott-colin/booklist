import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ma pile de livres",
    short_name: "Ma pile",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#1a100a",
    theme_color: "#1a100a",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon", type: "image/png", sizes: "180x180" },
    ],
  };
}
