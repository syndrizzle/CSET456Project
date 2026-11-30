import { Panel, useReactFlow } from "@xyflow/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  FitToScreenIcon,
  FocusPointIcon,
  ZoomInAreaIcon,
  ZoomOutAreaIcon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function GraphControls({ selectedId }: { selectedId: string }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const controls = [
    { label: "Zoom in", icon: ZoomInAreaIcon, action: () => zoomIn() },
    { label: "Zoom out", icon: ZoomOutAreaIcon, action: () => zoomOut() },
    {
      label: "Fit view",
      icon: FitToScreenIcon,
      action: () => fitView({ padding: 0.15, maxZoom: 1 }),
    },
    {
      label: "Focus selected job",
      icon: FocusPointIcon,
      action: () => fitView({ nodes: [{ id: selectedId }], maxZoom: 1.25 }),
    },
  ]

  return (
    <Panel position="bottom-right">
      <ButtonGroup aria-label="Graph controls">
        {controls.map(({ label, icon, action }) => (
          <Tooltip key={label}>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={label}
                  onClick={() => {
                    void action()
                  }}
                />
              }
            >
              <HugeiconsIcon icon={icon} aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ))}
      </ButtonGroup>
    </Panel>
  )
}
