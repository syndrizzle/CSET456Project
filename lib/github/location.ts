import { parseRepository, positiveInteger } from "./repository"
import { parseRunFilter, type RunFilter } from "./run-filter"

export type WorkspaceLocation = {
  repository: string | null
  run: number | null
  /** Run history filter; absent means every run. */
  status?: RunFilter | null
}

type Params = URLSearchParams | Record<string, string | string[] | undefined>

/** Read the shareable location from `?repo=owner/name&run=id&status=failure`. */
export function parseLocation(params: Params): WorkspaceLocation {
  const get = (key: string) => {
    const value =
      params instanceof URLSearchParams ? params.get(key) : params[key]
    return typeof value === "string" ? value : null
  }
  const repository = parseRepository(get("repo") ?? "")
  return {
    repository,
    run: repository ? positiveInteger(get("run")) : null,
    status: repository ? parseRunFilter(get("status")) : null,
  }
}

export function locationUrl({
  repository,
  run,
  status,
}: WorkspaceLocation): string {
  if (!repository) return "/"
  return `/?repo=${repository}${run ? `&run=${run}` : ""}${status ? `&status=${status}` : ""}`
}
