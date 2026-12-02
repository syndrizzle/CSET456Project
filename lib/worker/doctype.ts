const doctype = "<!doctype html>"
// Nothing legitimate precedes the doctype in rill's HTML, so a bounded
// look-ahead is enough to find it without buffering the streamed page.
const LOOKAHEAD = 4096

/**
 * Next 16.4.6 with `experimental.inlineCss` writes its nomodule polyfill
 * script before `<!DOCTYPE html>`, which puts browsers into quirks mode.
 * Move anything before the doctype to just after `<head>`, where it belongs.
 * Everything after the first chunks streams through untouched.
 */
export function doctypeFirst(): TransformStream<Uint8Array, Uint8Array> {
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  let pending = ""
  let done = false

  const flush = (controller: TransformStreamDefaultController<Uint8Array>) => {
    done = true
    controller.enqueue(encoder.encode(reorder(pending)))
    pending = ""
  }

  return new TransformStream({
    transform(chunk, controller) {
      if (done) return controller.enqueue(chunk)
      pending += decoder.decode(chunk, { stream: true })
      const head = pending.toLowerCase().indexOf("<head>")
      if (head !== -1 || pending.length > LOOKAHEAD) flush(controller)
    },
    flush(controller) {
      pending += decoder.decode()
      if (!done || pending) flush(controller)
    },
  })
}

/** Pure reordering step, exported for tests. */
export function reorder(html: string) {
  const start = html.toLowerCase().indexOf(doctype)
  if (start <= 0) return html
  const before = html.slice(0, start)
  const rest = html.slice(start)
  const head = rest.toLowerCase().indexOf("<head>")
  if (head === -1) return html
  const at = head + "<head>".length
  return rest.slice(0, at) + before + rest.slice(at)
}
