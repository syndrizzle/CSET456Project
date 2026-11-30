import type { ReactNode } from "react"
import { Alert02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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

export function PipelineMessage({
  children,
  loading = false,
}: {
  children: ReactNode
  loading?: boolean
}) {
  return (
    <Card aria-busy={loading || undefined}>
      <CardHeader>
        <CardTitle>
          <h2>Pipeline</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        {children}
        {loading && (
          <Skeleton
            aria-hidden="true"
            className="h-44 motion-reduce:animate-none"
          />
        )}
      </CardContent>
    </Card>
  )
}
