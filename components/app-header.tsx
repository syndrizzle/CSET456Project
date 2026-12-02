import type { ReactNode } from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { WorkflowSquare02Icon } from "@hugeicons/core-free-icons"

import { ThemeToggle } from "@/components/theme-toggle"
import { buttonVariants } from "@/components/ui/button"

export function RillLogo({ onHome }: { onHome?: () => void }) {
  return (
    <Link
      href="/"
      // Home is client state; never prefetch its server payload.
      prefetch={false}
      aria-label="rill home"
      className={buttonVariants({ variant: "ghost" })}
      onClick={(event) => {
        if (
          !onHome ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        // Workspace state lives on the client; returning home needs no request.
        event.preventDefault()
        onHome()
      }}
    >
      <HugeiconsIcon icon={WorkflowSquare02Icon} aria-hidden="true" />
      <span className="font-heading">rill</span>
    </Link>
  )
}

/** Three-column header that keeps the brand optically centred. */
export function AppHeader({
  start,
  center,
  end,
  theme = <ThemeToggle />,
}: {
  start?: ReactNode
  center?: ReactNode
  end?: ReactNode
  theme?: ReactNode
}) {
  return (
    <header className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3">
      <div className="flex min-w-0 items-center gap-2">{start}</div>
      <div className="flex justify-center">{center}</div>
      <div className="flex min-w-0 items-center justify-end gap-1">
        {end}
        {theme}
      </div>
    </header>
  )
}
