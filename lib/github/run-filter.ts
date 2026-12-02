/** Run history filters, mapped to GitHub's `status` query values. */
export const runFilters = {
  failure: "Failed",
  in_progress: "Running",
  success: "Succeeded",
  cancelled: "Cancelled",
} as const

export type RunFilter = keyof typeof runFilters

export function parseRunFilter(value: string | null | undefined) {
  return value && Object.hasOwn(runFilters, value) ? (value as RunFilter) : null
}
