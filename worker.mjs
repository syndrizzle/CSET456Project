// OpenNext's generated Worker, with rill's HTML fix applied to page responses.
import openNext from "./.open-next/worker.js"
import { doctypeFirst } from "./lib/worker/doctype"

const worker = {
  async fetch(request, env, ctx) {
    const response = await openNext.fetch(request, env, ctx)
    const type = response.headers.get("content-type") ?? ""
    if (
      !response.body ||
      !type.startsWith("text/html") ||
      response.headers.has("content-encoding")
    )
      return response
    return new Response(response.body.pipeThrough(doctypeFirst()), response)
  },
}

export default worker
