"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { WorkflowSquare02Icon } from "@hugeicons/core-free-icons"

import { RepositoryForm } from "@/components/pipeline/repository-form"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { useRecentRepositories } from "@/hooks/use-recent-repositories"

const suggestions = [
  "syndrizzle/CSET456Project",
  "cloudflare/workers-sdk",
  "vercel/next.js",
]

export function Home({
  onOpen,
  onIntent,
}: {
  onOpen: (repository: string) => void
  onIntent?: () => void
}) {
  const recent = useRecentRepositories()
  const repositories = recent.length ? recent : suggestions

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 pb-[10dvh]">
      <Empty className="flex-none">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={WorkflowSquare02Icon} aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            <h1>rill</h1>
          </EmptyTitle>
          <EmptyDescription>
            See how a GitHub Actions run unfolds: every job, how they connect
            and where the time went.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="max-w-xl">
          <div className="w-full" onFocus={onIntent} onPointerEnter={onIntent}>
            <RepositoryForm variant="hero" autoFocus onSubmit={onOpen} />
          </div>
          <div className="grid w-full gap-2">
            <EmptyDescription id="repository-suggestions">
              {recent.length ? "Recently opened" : "Try a public repository"}
            </EmptyDescription>
            <div
              role="group"
              aria-labelledby="repository-suggestions"
              className="flex flex-wrap justify-center gap-2"
            >
              {repositories.map((repository) => (
                <Button
                  key={repository}
                  variant="outline"
                  size="sm"
                  onPointerEnter={onIntent}
                  onFocus={onIntent}
                  onClick={() => onOpen(repository)}
                >
                  {repository}
                </Button>
              ))}
            </div>
          </div>
        </EmptyContent>
      </Empty>
    </main>
  )
}
