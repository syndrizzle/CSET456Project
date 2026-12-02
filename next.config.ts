import type { NextConfig } from "next"
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

const nextConfig: NextConfig = {
  experimental: {
    // One small Tailwind stylesheet: inlining removes a render-blocking round
    // trip on first visits, which dominates paint time on mobile networks.
    inlineCss: true,
  },
}

export default nextConfig

initOpenNextCloudflareForDev()
