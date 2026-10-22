import { getCloudflareContext } from "@opennextjs/cloudflare"

export const dynamic = "force-dynamic"

export function GET() {
  const { env } = getCloudflareContext()
  return Response.json(
    {
      status: "ok",
      service: "pipelens",
      commit: env.WORKER_VERSION_METADATA?.tag || null,
    },
    { headers: { "Cache-Control": "no-store" } }
  )
}
