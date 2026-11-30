import { useEffect, useRef } from "react"
import { Panel, useReactFlow, useStore } from "@xyflow/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  FitToScreenIcon,
  FocusPointIcon,
  GitBranchIcon,
  ZoomInAreaIcon,
  ZoomOutAreaIcon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Toggle } from "@/components/ui/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// Keep job names legible; wide pipelines pan instead of shrinking to fit.
export const fitOptions = { padding: 0.2, minZoom: 0.75, maxZoom: 1 }

/**
 * React Flow fits the graph once nodes are measured. When a pipeline is too
 * large to fit legibly, start at its first jobs instead of cropping both ends.
 */
export function InitialView() {
  // Controlled nodes never report `nodesInitialized`; read measurements instead.
  const initialized = useStore(
    (state) =>
      state.nodeLookup.size > 0 &&
      Array.from(state.nodeLookup.values()).every(
        (node) => node.measured.width && node.measured.height
      )
  )
  const { getNodes, getNodesBounds, getViewport, setViewport } = useReactFlow()
  const done = useRef(false)

  useEffect(() => {
    if (!initialized || done.current) return
    // The `fitView` prop resolves while measuring; read its result next frame.
    const frame = requestAnimationFrame(() => {
      done.current = true
      const { x, y, zoom } = getViewport()
      const bounds = getNodesBounds(getNodes())
      const left = bounds.x * zoom + x
      const top = bounds.y * zoom + y
      if (left >= 0 && top >= 0) return
      void setViewport(
        {
          x: left < 0 ? x + 24 - left : x,
          y: top < 0 ? y + 24 - top : y,
          zoom,
        },
        { duration: cameraDuration() }
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [initialized, getNodes, getNodesBounds, getViewport, setViewport])

  return null
}

/** Camera moves explain where the view went; reduced motion jumps instead. */
function cameraDuration() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240
}

export function GraphControls({
  selectedId,
  hasEdges,
  showDependencies,
  onDependencies,
}: {
  selectedId: string
  hasEdges: boolean
  showDependencies: boolean
  onDependencies: (pressed: boolean) => void
}) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const controls = [
    {
      label: "Zoom in",
      icon: ZoomInAreaIcon,
      action: () => zoomIn({ duration: cameraDuration() }),
    },
    {
      label: "Zoom out",
      icon: ZoomOutAreaIcon,
      action: () => zoomOut({ duration: cameraDuration() }),
    },
    {
      label: "Fit view",
      icon: FitToScreenIcon,
      action: () => fitView({ ...fitOptions, duration: cameraDuration() }),
    },
    {
      label: "Focus selected job",
      icon: FocusPointIcon,
      action: () =>
        fitView({
          nodes: [{ id: selectedId }],
          maxZoom: 1.25,
          duration: cameraDuration(),
        }),
    },
  ]

  return (
    <>
      {hasEdges && (
        <Panel position="bottom-left">
          <Toggle
            variant="outline"
            size="sm"
            pressed={showDependencies}
            onPressedChange={onDependencies}
          >
            <HugeiconsIcon
              icon={GitBranchIcon}
              aria-hidden="true"
              data-icon="inline-start"
            />
            Connections
          </Toggle>
        </Panel>
      )}
      <Panel position="bottom-right">
        <ButtonGroup aria-label="Graph controls">
          {controls.map(({ label, icon, action }) => (
            <Tooltip key={label}>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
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
    </>
  )
}
