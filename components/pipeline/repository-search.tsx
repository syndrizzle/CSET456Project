import { useState, type FormEvent } from "react"
import { Github01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { parseRepository } from "@/lib/github/repository"
import { WorkspaceError } from "./workspace-feedback"

export function RepositorySearch({
  repository,
  loading,
  onSearch,
  onDemo,
}: {
  repository?: string
  loading: boolean
  onSearch: (repository: string) => void
  onDemo: () => void
}) {
  const [input, setInput] = useState("")
  const [invalid, setInvalid] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = parseRepository(input)
    setInvalid(!value)
    if (value) onSearch(value)
  }

  return (
    <Card>
      <CardHeader className="gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-start">
        <div className="grid gap-2">
          <CardTitle>
            <h1>Pipeline workspace</h1>
          </CardTitle>
          <CardDescription className="flex min-w-0 items-center gap-2">
            <HugeiconsIcon
              icon={Github01Icon}
              aria-hidden="true"
              className="size-4 shrink-0"
            />
            <span className="[overflow-wrap:anywhere]">
              {repository ?? "GitHub Actions"}
            </span>
          </CardDescription>
        </div>
        <form onSubmit={submit} className="min-w-0 space-y-2">
          <label htmlFor="repository" className="block">
            Public GitHub repository
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="repository"
              name="repository"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder="owner/repository"
              value={input}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? "repository-error" : undefined}
              className="min-w-0 flex-1 basis-48"
              onChange={(event) => {
                setInput(event.target.value)
                setInvalid(false)
              }}
            />
            <Button type="submit" disabled={loading}>
              <HugeiconsIcon
                icon={Search01Icon}
                aria-hidden="true"
                data-icon="inline-start"
              />
              {loading ? "Loading runs…" : "Load runs"}
            </Button>
            {repository && (
              <Button variant="outline" type="button" onClick={onDemo}>
                Show demo
              </Button>
            )}
          </div>
          {invalid && (
            <WorkspaceError id="repository-error">
              Enter owner/repository or a GitHub repository URL.
            </WorkspaceError>
          )}
        </form>
      </CardHeader>
    </Card>
  )
}
