import { describe, expect, it } from "vitest"

import { parseRunFilter } from "./run-filter"

describe("parseRunFilter", () => {
  it("accepts only the offered GitHub statuses", () => {
    expect(parseRunFilter("failure")).toBe("failure")
    expect(parseRunFilter("in_progress")).toBe("in_progress")
    for (const value of [null, undefined, "", "all", "toString", "FAILURE"])
      expect(parseRunFilter(value)).toBeNull()
  })
})
