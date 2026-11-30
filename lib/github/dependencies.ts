import { parseDocument } from "yaml"
import { z } from "zod"

import type { Job, VerifiedDependencies } from "../pipeline/model"

const workflow = z.object({
  jobs: z.record(
    z.string().regex(/^[a-z_][a-z\d_-]*$/i),
    z.object({
      name: z.string().min(1).optional(),
      needs: z.union([z.string(), z.array(z.string()).max(500)]).optional(),
      uses: z.unknown().optional(),
      strategy: z.unknown().optional(),
    })
  ),
})

export function resolveDependencies(
  yaml: string,
  jobs: Job[],
  source: string
): VerifiedDependencies | undefined {
  if (!jobs.length) return
  const document = parseDocument(yaml)
  if (document.errors.length || document.warnings.length) return
  let parsed: ReturnType<typeof workflow.safeParse>
  try {
    parsed = workflow.safeParse(document.toJS({ maxAliasCount: 0 }))
  } catch {
    return
  }
  if (!parsed.success) return

  const definitions = Object.entries(parsed.data.jobs)
  if (definitions.length !== jobs.length) return

  const jobsByName = new Map(jobs.map((job) => [job.name, String(job.id)]))
  if (jobsByName.size !== jobs.length) return

  const idsByKey = new Map<string, string>()
  for (const [key, definition] of definitions) {
    const name = definition.name ?? key
    const id = jobsByName.get(name)
    if (
      !id ||
      name.includes("${{") ||
      definition.strategy !== undefined ||
      definition.uses !== undefined
    )
      return
    idsByKey.set(key, id)
    jobsByName.delete(name)
  }

  const needs: VerifiedDependencies["needs"] = {}
  for (const [key, definition] of definitions) {
    const parents = [definition.needs ?? []].flat()
    const parentIds: string[] = []
    for (const parent of parents) {
      const resolved = idsByKey.get(parent)
      if (!resolved) return
      parentIds.push(resolved)
    }
    needs[idsByKey.get(key)!] = parentIds
  }

  return { source, needs }
}
