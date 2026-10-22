import { describe, expect, it } from "vitest"
import { parsePreviewOutput } from "./preview-output.mjs"

const result = {
  preview: { urls: ["https://main-pipelens.example.workers.dev"] },
  deployment: { urls: ["https://abc123-pipelens.example.workers.dev"] },
}

describe("Wrangler Preview output", () => {
  it("reads plain JSON and progress-prefixed JSON from an asset upload", () => {
    const expected = {
      previewUrl: result.preview.urls[0],
      commitUrl: result.deployment.urls[0],
    }
    expect(parsePreviewOutput(JSON.stringify(result))).toEqual(expected)
    expect(
      parsePreviewOutput(
        `🌀 Building list of assets...\nUploaded 39 files\n${JSON.stringify(result, null, 2)}\n`
      )
    ).toEqual(expected)
  })
  it.each([
    "",
    "Upload failed",
    '{ "preview":',
    JSON.stringify({ preview: {}, deployment: {} }),
    JSON.stringify({
      ...result,
      deployment: { urls: ["http://insecure.example"] },
    }),
    JSON.stringify({ ...result, preview: { urls: [42] } }),
  ])("rejects unusable output: %s", (output) => {
    expect(() => parsePreviewOutput(output)).toThrow()
  })
})
