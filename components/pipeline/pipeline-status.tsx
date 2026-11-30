import { HugeiconsIcon } from "@hugeicons/react"
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  CircleIcon,
  Clock01Icon,
  HelpCircleIcon,
  MinusSignCircleIcon,
  PauseCircleIcon,
} from "@hugeicons/core-free-icons"

import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import type { JobState } from "@/lib/pipeline/model"

export const statuses = {
  success: {
    label: "Success",
    icon: CheckmarkCircle02Icon,
    variant: "secondary",
  },
  failure: { label: "Failure", icon: CancelCircleIcon, variant: "destructive" },
  running: { label: "Running", icon: null, variant: "default" },
  queued: { label: "Queued", icon: Clock01Icon, variant: "outline" },
  waiting: { label: "Waiting", icon: PauseCircleIcon, variant: "outline" },
  skipped: { label: "Skipped", icon: MinusSignCircleIcon, variant: "outline" },
  cancelled: { label: "Cancelled", icon: CancelCircleIcon, variant: "outline" },
  neutral: { label: "Neutral", icon: CircleIcon, variant: "outline" },
  unknown: { label: "Unknown", icon: HelpCircleIcon, variant: "outline" },
} as const

/** Status badge. `compact` keeps the icon and moves the label to assistive text. */
export function PipelineStatus({
  state,
  compact = false,
}: {
  state: JobState
  compact?: boolean
}) {
  const { label, icon, variant } = statuses[state]
  return (
    <Badge
      variant={variant}
      title={compact ? label : undefined}
      aria-label={compact ? label : undefined}
      role={compact ? "img" : undefined}
    >
      {icon ? (
        <HugeiconsIcon icon={icon} aria-hidden="true" />
      ) : (
        <Spinner aria-hidden="true" role="presentation" />
      )}
      {!compact && label}
    </Badge>
  )
}
