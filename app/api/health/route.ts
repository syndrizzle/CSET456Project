import { getCloudflareContext } from "@opennextjs/cloudflare"

export const dynamic = "force-dynamic"

export function GET() {
  const { env } = getCloudflareContext()
  return Response.json(
    {
      status: "ok",
      service: "rill",
      commit: env.RILL_COMMIT || null,
      environment: env.RILL_ENVIRONMENT,
    },
    { headers: { "Cache-Control": "no-store" } }
  )
}
