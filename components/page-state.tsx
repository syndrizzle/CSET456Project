import type { ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { WorkflowSquare02Icon } from "@hugeicons/core-free-icons"

import { AppHeader } from "@/components/app-header"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

/** Full-page message in the home layout: missing pages and unexpected errors. */
export function PageState({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-[10dvh]">
        <Empty className="flex-none">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={WorkflowSquare02Icon} aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              <h1>{title}</h1>
            </EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              {children}
            </div>
          </EmptyContent>
        </Empty>
      </main>
    </div>
  )
}
