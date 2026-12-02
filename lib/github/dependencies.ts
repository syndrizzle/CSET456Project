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

// `${{ matrix.os }}`-style expressions are the only dynamic names supported.
const expression = /\$\{\{([^}]*)\}\}/g
const matrixExpression = /^\s*matrix\.[a-z_][\w-]*(\.[a-z_][\w-]*)*\s*$/i

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

type Matcher = (job: Job) => boolean

/**
 * How GitHub names the execution jobs of one workflow job:
 * - a static name (or the job key) is used as is;
 * - a matrix job with a static name gets its matrix values appended in
 *   parentheses, e.g. `Tests (20, ubuntu-latest)`;
 * - a name built only from matrix expressions is evaluated per combination.
 * A matrix job that never ran (skipped) keeps its unexpanded name.
 * Any other expression makes the name unknowable from YAML alone.
 */
function matcher(name: string, matrix: boolean): Matcher | undefined {
  const expressions = [...name.matchAll(expression)]
  if (expressions.some(([, body]) => !matrixExpression.test(body))) return
  const skipped = (job: Job) =>
    job.conclusion === "skipped" && job.name === name
  if (expressions.length) {
    if (!matrix) return
    const pattern = new RegExp(
      `^${name
        .split(expression)
        .filter((_, index) => index % 2 === 0)
        .map(escape)
        .join(".+?")}$`
    )
    return (job) => skipped(job) || pattern.test(job.name)
  }
  if (!matrix) return (job) => job.name === name
  const prefix = `${name} (`
  return (job) =>
    skipped(job) ||
    (job.name.startsWith(prefix) &&
      job.name.endsWith(")") &&
      job.name.length > prefix.length + 1)
}

function hasMatrix(strategy: unknown) {
  return (
    typeof strategy === "object" && strategy !== null && "matrix" in strategy
  )
}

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
  if (new Set(jobs.map((job) => job.name)).size !== jobs.length) return

  const definitions = Object.entries(parsed.data.jobs)
  const matchers = new Map<string, Matcher>()
  for (const [key, definition] of definitions) {
    // A reusable workflow that ran names its jobs `caller / callee`, which
    // YAML here cannot predict. One that was skipped is a single job.
    if (definition.uses !== undefined) {
      const name = definition.name ?? key
      if (name.includes("${{") || definition.strategy !== undefined) return
      matchers.set(
        key,
        (job) => job.name === name && job.conclusion === "skipped"
      )
      continue
    }
    const matrix = hasMatrix(definition.strategy)
    if (definition.strategy !== undefined && !matrix) return
    const match = matcher(definition.name ?? key, matrix)
    if (!match) return
    matchers.set(key, match)
  }

  // Exact names win: unique job names mean an expanded matrix name can
  // never equal another job's static name. Everything else must match
  // exactly one definition, and every definition at least one job.
  const staticKeys = definitions
    .filter(
      ([, definition]) =>
        !hasMatrix(definition.strategy) && definition.uses === undefined
    )
    .map(([key, definition]) => [definition.name ?? key, key] as const)
  const exact = new Map(staticKeys)
  const expanded = [...matchers].filter(
    ([key]) => !staticKeys.some(([, staticKey]) => staticKey === key)
  )
  const idsByKey = new Map<string, string[]>(
    definitions.map(([key]) => [key, []])
  )
  for (const job of jobs) {
    let key = exact.get(job.name)
    if (!key) {
      const candidates = expanded.filter(([, match]) => match(job))
      if (candidates.length !== 1) return
      key = candidates[0][0]
    }
    idsByKey.get(key)!.push(String(job.id))
  }
  if ([...idsByKey.values()].some((ids) => !ids.length)) return

  const needs: VerifiedDependencies["needs"] = {}
  for (const [key, definition] of definitions) {
    const parentIds: string[] = []
    for (const parent of [definition.needs ?? []].flat()) {
      const resolved = idsByKey.get(parent)
      if (!resolved) return
      parentIds.push(...resolved)
    }
    for (const id of idsByKey.get(key)!) needs[id] = parentIds
  }

  return { source, needs }
}
