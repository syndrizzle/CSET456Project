import { createHash } from "node:crypto"
import { execFileSync, spawnSync } from "node:child_process"
import { appendFileSync } from "node:fs"
import { parsePreviewOutput } from "../lib/deployment/preview-output.mjs"
import { verifyDeployment } from "../lib/deployment/verify-deployment.mjs"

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
const name = process.env.RILL_PREVIEW_NAME || `${slug}-${suffix}`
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
    "--var",
    `RILL_COMMIT:${commit}`,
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
const { previewUrl, commitUrl } = parsePreviewOutput(result.stdout)
console.log(
  `Commit: ${commit}\nBranch preview: ${previewUrl}\nCommit deployment: ${commitUrl}`
)

await verifyDeployment(commitUrl, commit, "preview")

console.log("Smoke check: passed")
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `## rill preview\n\nCommit: \`${commit}\`\n\n[Branch preview](${previewUrl}) · [Commit deployment](${commitUrl})\n\nWorker health and homepage smoke checks passed.\n`
  )
}
