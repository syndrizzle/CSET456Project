import { describe, expect, it } from "vitest"

import { doctypeFirst, reorder } from "./doctype"

const script = '<script src="/p.js" noModule=""></script>'
const page = '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/>'

async function stream(chunks: string[]) {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
  return new Response(body.pipeThrough(doctypeFirst())).text()
}

describe("doctypeFirst", () => {
  it("moves a script that precedes the doctype into the head", () => {
    expect(reorder(script + page)).toBe(
      `<!DOCTYPE html><html lang="en"><head>${script}<meta charSet="utf-8"/>`
    )
  })

  it("leaves correct, doctype-less and head-less HTML alone", () => {
    for (const html of [page, "<p>hi</p>", script + "<!DOCTYPE html><p>"])
      expect(reorder(html)).toBe(html)
  })

  it("reorders across chunk boundaries and streams the rest untouched", async () => {
    const html = script + page + "<body>" + "x".repeat(10_000) + "</body>"
    const chunks = [
      html.slice(0, 7),
      html.slice(7, 60),
      html.slice(60, 5000),
      html.slice(5000),
    ]
    const result = await stream(chunks)
    expect(result.startsWith("<!DOCTYPE html>")).toBe(true)
    expect(result).toHaveLength(html.length)
    expect(result).toContain(`<head>${script}`)
  })

  it("passes through bodies without a head and short bodies", async () => {
    expect(await stream(["ok"])).toBe("ok")
    expect(await stream(["a".repeat(5000), "b"])).toBe("a".repeat(5000) + "b")
  })
})
