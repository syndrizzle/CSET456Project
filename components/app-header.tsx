"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import {
  Moon02Icon,
  Sun03Icon,
  WorkflowSquare02Icon,
} from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function AppHeader() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <header>
      <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-4 px-4 py-3 md:px-6">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={WorkflowSquare02Icon} aria-hidden="true" />
          <span>rill</span>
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
            <HugeiconsIcon
              icon={Moon02Icon}
              aria-hidden="true"
              className="dark:hidden"
            />
            <HugeiconsIcon
              icon={Sun03Icon}
              aria-hidden="true"
              className="hidden dark:block"
            />
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
      </div>
      <Separator />
    </header>
  )
}
