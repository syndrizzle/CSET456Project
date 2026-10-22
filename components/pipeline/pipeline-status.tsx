import { HugeiconsIcon } from "@hugeicons/react"
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  CircleIcon,
  Clock01Icon,
  HelpCircleIcon,
  Loading03Icon,
  MinusSignCircleIcon,
  PauseCircleIcon,
} from "@hugeicons/core-free-icons"

import { Badge } from "@/components/ui/badge"
import type { JobState } from "@/lib/pipeline/model"

const statuses = {
  success: {
    label: "Success",
    icon: CheckmarkCircle02Icon,
    variant: "default",
  },
  failure: { label: "Failure", icon: CancelCircleIcon, variant: "destructive" },
  running: { label: "Running", icon: Loading03Icon, variant: "secondary" },
  queued: { label: "Queued", icon: Clock01Icon, variant: "outline" },
  waiting: { label: "Waiting", icon: PauseCircleIcon, variant: "outline" },
  skipped: { label: "Skipped", icon: MinusSignCircleIcon, variant: "outline" },
  cancelled: { label: "Cancelled", icon: CancelCircleIcon, variant: "outline" },
  neutral: { label: "Neutral", icon: CircleIcon, variant: "outline" },
  unknown: { label: "Unknown", icon: HelpCircleIcon, variant: "outline" },
} as const

export function PipelineStatus({ state }: { state: JobState }) {
  const { label, icon, variant } = statuses[state]
  return (
    <Badge variant={variant}>
      <HugeiconsIcon icon={icon} aria-hidden="true" />
      {label}
    </Badge>
  )
}
