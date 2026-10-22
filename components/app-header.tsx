"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { Sun03Icon, WorkflowSquare02Icon } from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function AppHeader() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <header>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={WorkflowSquare02Icon} aria-hidden="true" />
          <span>PipeLens</span>
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                aria-label="Toggle theme"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
              />
            }
          >
            <HugeiconsIcon icon={Sun03Icon} aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
      </div>
    </header>
  )
}
