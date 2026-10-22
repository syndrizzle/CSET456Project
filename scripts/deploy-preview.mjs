import { createHash } from "node:crypto"
import { execFileSync, spawnSync } from "node:child_process"
import { appendFileSync } from "node:fs"

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim()

// A preview tag must identify committed source, including untracked source files.
if (git("status", "--porcelain")) {
  throw new Error("Commit the working tree before deploying a commit preview.")
}
const commit = git("rev-parse", "HEAD")
const branch =
  process.env.GITHUB_HEAD_REF ||
  process.env.GITHUB_REF_NAME ||
  git("branch", "--show-current") ||
  "detached"
const slug =
  branch
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 34)
    .replace(/-$/g, "") || "branch"
const suffix = createHash("sha256").update(branch).digest("hex").slice(0, 8)
const name = process.env.PIPELENS_PREVIEW_NAME || `${slug}-${suffix}`
if (!/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(name)) {
  throw new Error(
    "Preview name must be 2-63 lowercase letters, digits or hyphens, without leading/trailing hyphens."
  )
}

// Structured arguments: branch names are never interpreted as shell commands.
const result = spawnSync(
  process.execPath,
  [
    "node_modules/wrangler/bin/wrangler.js",
    "preview",
    "--name",
    name,
    "--tag",
    commit,
    "--message",
    `Commit ${commit}`,
    "--json",
  ],
  { encoding: "utf8", maxBuffer: 5 * 1024 * 1024 }
)
if (result.stderr) process.stderr.write(result.stderr)
if (result.error) throw result.error
if (result.status !== 0) {
  if (result.stdout) process.stderr.write(result.stdout)
  process.exit(result.status || 1)
}
const deployed = JSON.parse(result.stdout)
const previewUrl = deployed.preview?.urls?.[0]
const commitUrl = deployed.deployment?.urls?.[0]
if (!previewUrl || !commitUrl)
  throw new Error("Cloudflare returned no usable Preview/deployment URL.")
for (const url of [previewUrl, commitUrl]) {
  if (new URL(url).protocol !== "https:")
    throw new Error("Unexpected Cloudflare URL protocol.")
}

// Bounded retry for propagation, checking the Worker route and homepage.
let healthy = false
for (let attempt = 0; attempt < 5; attempt++) {
  try {
    const response = await fetch(`${commitUrl.replace(/\/$/, "")}/api/health`, {
      signal: AbortSignal.timeout(15_000),
    })
    const health = await response.json()
    const home = await fetch(commitUrl, { signal: AbortSignal.timeout(15_000) })
    healthy =
      response.ok &&
      health.status === "ok" &&
      health.service === "pipelens" &&
      health.commit === commit &&
      home.ok &&
      (await home.text()).includes("Pipeline workspace")
    if (healthy) break
  } catch {
    /* Retry transient deployment propagation or network failures. */
  }
  if (attempt < 4) await new Promise((resolve) => setTimeout(resolve, 2000))
}
if (!healthy)
  throw new Error(
    "Preview created, but smoke check failed. Inspect the Cloudflare deployment before retrying."
  )

console.log(
  `Commit: ${commit}\nBranch preview: ${previewUrl}\nCommit deployment: ${commitUrl}\nSmoke check: passed`
)
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `## PipeLens preview\n\nCommit: \`${commit}\`\n\n[Branch preview](${previewUrl}) · [Commit deployment](${commitUrl})\n\nWorker health and homepage smoke checks passed.\n`
  )
}
