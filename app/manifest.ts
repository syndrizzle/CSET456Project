import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "rill",
    short_name: "rill",
    description:
      "See how a GitHub Actions run unfolds: every job, how they connect and where the time went.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c090c",
    theme_color: "#0c090c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
