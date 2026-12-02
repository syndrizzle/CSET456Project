import type { NextConfig } from "next"
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

const nextConfig: NextConfig = {
  experimental: {
    // One small Tailwind stylesheet: inlining removes a render-blocking round
    // trip on first visits, which dominates paint time on mobile networks.
    // Next 16.4.6 then writes a script before the doctype; worker.mjs fixes it.
    inlineCss: true,
  },
}

export default nextConfig

initOpenNextCloudflareForDev()
