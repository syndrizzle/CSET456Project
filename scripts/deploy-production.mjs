import { execFileSync } from "node:child_process"
import { appendFileSync } from "node:fs"

import { verifyDeployment } from "../lib/deployment/verify-deployment.mjs"

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim()
const url = "https://rill.sahil.lol"

if (git("status", "--porcelain"))
  throw new Error("Commit the working tree before deploying to production.")

const commit = git("rev-parse", "HEAD")
console.log(`Production: ${url}\nCommit: ${commit}`)
execFileSync(
  process.execPath,
  [
    "node_modules/wrangler/bin/wrangler.js",
    "deploy",
    "--no-autoconfig",
    "--strict",
    "--tag",
    commit,
    "--message",
    `Commit ${commit}`,
    "--var",
    `RILL_COMMIT:${commit}`,
  ],
  { stdio: "inherit" }
)

await verifyDeployment(url, commit, "production")
console.log("Production smoke check passed")
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `## rill production\n\nCommit: \`${commit}\`\n\n[rill production](${url})\n\nWorker health and homepage smoke checks passed.\n`
  )
}
