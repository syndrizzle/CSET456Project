import { parseRepository, positiveInteger } from "./repository"

export type WorkspaceLocation = {
  repository: string | null
  run: number | null
}

type Params = URLSearchParams | Record<string, string | string[] | undefined>

/** Read the shareable workspace location from `?repo=owner/name&run=id`. */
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
  }
}

export function locationUrl({ repository, run }: WorkspaceLocation): string {
  if (!repository) return "/"
  return `/?repo=${repository}${run ? `&run=${run}` : ""}`
}
