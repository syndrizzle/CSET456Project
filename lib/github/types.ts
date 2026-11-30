import type { PipelineGraph } from "../pipeline/model"

export type WorkflowRun = {
  id: number
  run_attempt: number
  run_number: number
  name: string
  display_title: string
  head_branch: string | null
  head_sha: string
  event: string
  created_at: string
  run_started_at?: string | null
  updated_at?: string | null
  status: string
  conclusion: string | null
}

export type RunsPage = {
  repository: string
  runs: WorkflowRun[]
  page: number
  hasMore: boolean
  fetchedAt: number
}

export type RunJobs = {
  graph: PipelineGraph
  fetchedAt: number
  status: string
  conclusion: string | null
  workflowUrl?: string
}
