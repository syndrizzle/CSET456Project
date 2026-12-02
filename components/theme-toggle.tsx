"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

/**
 * Plain theme button. The workspace wraps it in a tooltip; the home page
 * skips the tooltip's positioning code to keep its first load small.
 */
export function ThemeToggle(props: React.ComponentProps<typeof Button>) {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      aria-keyshortcuts="D"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      {...props}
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
    </Button>
  )
}
