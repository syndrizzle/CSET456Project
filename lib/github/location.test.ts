import { describe, expect, it } from "vitest"

import { locationUrl, parseLocation } from "./location"

describe("workspace location", () => {
  it("reads a repository and run from URL and server search params", () => {
    expect(
      parseLocation(new URLSearchParams("repo=example/demo&run=42"))
    ).toEqual({ repository: "example/demo", run: 42 })
    expect(parseLocation({ repo: "https://github.com/example/demo" })).toEqual({
      repository: "example/demo",
      run: null,
    })
  })

  it("ignores malformed, repeated and orphaned values", () => {
    expect(parseLocation({ repo: ["example/a", "example/b"] })).toEqual({
      repository: null,
      run: null,
    })
    expect(parseLocation({ repo: "example/..", run: "1" })).toEqual({
      repository: null,
      run: null,
    })
    expect(parseLocation({ run: "42" })).toEqual({
      repository: null,
      run: null,
    })
    expect(parseLocation({ repo: "example/demo", run: "-1" })).toEqual({
      repository: "example/demo",
      run: null,
    })
  })

  it("writes readable shareable URLs", () => {
    expect(locationUrl({ repository: null, run: 7 })).toBe("/")
    expect(locationUrl({ repository: "example/demo", run: null })).toBe(
      "/?repo=example/demo"
    )
    expect(locationUrl({ repository: "example/demo", run: 7 })).toBe(
      "/?repo=example/demo&run=7"
    )
  })
})
