import { describe, expect, it } from "vitest"

import { locationUrl, parseLocation } from "./location"

describe("workspace location", () => {
  it("reads a repository, run and filter from URL and server search params", () => {
    expect(
      parseLocation(new URLSearchParams("repo=example/demo&run=42"))
    ).toEqual({ repository: "example/demo", run: 42, status: null })
    expect(parseLocation({ repo: "https://github.com/example/demo" })).toEqual({
      repository: "example/demo",
      run: null,
      status: null,
    })
    expect(
      parseLocation({ repo: "example/demo", status: "failure" }).status
    ).toBe("failure")
  })

  it("ignores malformed, repeated and orphaned values", () => {
    const none = { repository: null, run: null, status: null }
    expect(parseLocation({ repo: ["example/a", "example/b"] })).toEqual(none)
    expect(parseLocation({ repo: "example/..", run: "1" })).toEqual(none)
    expect(parseLocation({ run: "42", status: "failure" })).toEqual(none)
    expect(
      parseLocation({ repo: "example/demo", run: "-1", status: "toString" })
    ).toEqual({ repository: "example/demo", run: null, status: null })
  })

  it("writes readable shareable URLs", () => {
    expect(locationUrl({ repository: null, run: 7 })).toBe("/")
    expect(locationUrl({ repository: "example/demo", run: null })).toBe(
      "/?repo=example/demo"
    )
    expect(locationUrl({ repository: "example/demo", run: 7 })).toBe(
      "/?repo=example/demo&run=7"
    )
    expect(
      locationUrl({ repository: "example/demo", run: 7, status: "failure" })
    ).toBe("/?repo=example/demo&run=7&status=failure")
  })
})
