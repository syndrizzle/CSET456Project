import { defineCloudflareConfig } from "@opennextjs/cloudflare"

// No persistent cache is needed for the initial public-data viewer.
export default defineCloudflareConfig()
