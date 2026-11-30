import type { ReactNode } from "react"
import { Alert02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

export function WorkspaceError({
  id,
  children,
}: {
  id?: string
  children: ReactNode
}) {
  return (
    <Alert id={id} variant="destructive" role="alert">
      <HugeiconsIcon icon={Alert02Icon} aria-hidden="true" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

/** A whole-panel state: nothing to show yet, or something went wrong. */
export function WorkspaceState({
  icon,
  title,
  description,
  children,
}: {
  icon: Parameters<typeof HugeiconsIcon>[0]["icon"]
  title: string
  description: ReactNode
  children?: ReactNode
}) {
  return (
    <Card className="min-h-80 justify-center">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={icon} aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            <h2>{title}</h2>
          </EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {children && <EmptyContent>{children}</EmptyContent>}
      </Empty>
    </Card>
  )
}

export function RunOverviewSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardHeader className="gap-3">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </CardHeader>
    </Card>
  )
}

export function PipelineSkeleton({ label }: { label: string }) {
  return (
    <>
      <Card>
        <span role="status" className="sr-only">
          {label}
        </span>
        <CardHeader aria-hidden="true">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-40" />
        </CardHeader>
        <CardContent aria-hidden="true">
          <Skeleton className="h-[min(60dvh,34rem)] min-h-80" />
        </CardContent>
      </Card>
      <Card aria-hidden="true" className="max-xl:hidden xl:self-stretch">
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-20" />
        </CardHeader>
        <CardContent className="grid gap-3">
          <Skeleton className="h-16" />
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-6" />
          ))}
        </CardContent>
      </Card>
    </>
  )
}
