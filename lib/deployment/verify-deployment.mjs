export async function verifyDeployment(url, commit, environment) {
  const headers = { "Cache-Control": "no-cache" }
  const healthUrl = new URL("/api/health", url)

  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const response = await fetch(healthUrl, {
        headers,
        signal: AbortSignal.timeout(10_000),
      })
      if (response.ok) {
        const health = await response.json()
        if (
          health.status === "ok" &&
          health.service === "rill" &&
          health.commit === commit &&
          health.environment === environment
        ) {
          const home = await fetch(url, {
            headers,
            signal: AbortSignal.timeout(10_000),
          })
          const html = home.ok ? await home.text() : ""
          // Standards mode (nothing before the doctype) and the labelled
          // repository search the home page always server-renders.
          if (
            /^<!DOCTYPE html>/i.test(html) &&
            html.includes('aria-label="Public GitHub repository"')
          )
            return
        }
      }
    } catch {
      // Retry transient DNS, TLS, and deployment propagation failures.
    }
    if (attempt < 7) await new Promise((resolve) => setTimeout(resolve, 3000))
  }

  throw new Error(
    `Deployment smoke check failed for ${url}. Expected ${environment} at ${commit}.`
  )
}
