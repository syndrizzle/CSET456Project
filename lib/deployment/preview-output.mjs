/**
 * Wrangler 4.151.3 emits asset progress to stdout even with --json.
 * @param {string} output
 * @returns {{previewUrl: string, commitUrl: string}}
 */
export function parsePreviewOutput(output) {
  const start = output.search(/^\{\s*"preview"\s*:/m)
  if (start < 0) throw new Error("Wrangler returned no Preview result object.")
  const deployed = JSON.parse(output.slice(start).trim())
  const previewUrl = deployed?.preview?.urls?.[0]
  const commitUrl = deployed?.deployment?.urls?.[0]
  for (const url of [previewUrl, commitUrl]) {
    if (typeof url !== "string" || new URL(url).protocol !== "https:") {
      throw new Error(
        "Cloudflare returned no usable HTTPS Preview/deployment URL."
      )
    }
  }
  return { previewUrl, commitUrl }
}
