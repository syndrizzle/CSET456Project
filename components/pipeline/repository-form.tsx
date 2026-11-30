"use client"

import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { ArrowRight01Icon, Github01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { parseRepository } from "@/lib/github/repository"
import { WorkspaceError } from "./workspace-feedback"

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

/**
 * Repository entry. `hero` is the home search; `compact` lives in the header,
 * answers the `/` shortcut and floats its validation message.
 */
export function RepositoryForm({
  defaultValue = "",
  variant = "compact",
  loading = false,
  autoFocus = false,
  onSubmit,
}: {
  defaultValue?: string
  variant?: "hero" | "compact"
  loading?: boolean
  autoFocus?: boolean
  onSubmit: (repository: string) => void
}) {
  const [input, setInput] = useState(defaultValue)
  const [invalid, setInvalid] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const hero = variant === "hero"

  useEffect(() => {
    if (hero) return
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target) ||
        !inputRef.current?.offsetParent
      )
        return
      event.preventDefault()
      inputRef.current.select()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [hero])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = parseRepository(input)
    setInvalid(!value)
    if (!value) return
    setInput(value)
    inputRef.current?.blur()
    onSubmit(value)
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className={hero ? "grid w-full gap-3" : "relative w-full"}
    >
      <InputGroup className={hero ? "h-11" : undefined}>
        <InputGroupAddon>
          <HugeiconsIcon icon={Github01Icon} aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          name="repository"
          aria-label="Public GitHub repository"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          enterKeyHint="go"
          placeholder={
            hero ? "owner/repository or GitHub URL" : "owner/repository"
          }
          value={input}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          aria-keyshortcuts={hero ? undefined : "/"}
          onChange={(event) => {
            setInput(event.target.value)
            setInvalid(false)
          }}
        />
        <InputGroupAddon align="inline-end">
          {!hero && !input && <Kbd aria-hidden="true">/</Kbd>}
          <InputGroupButton
            type="submit"
            variant={hero ? "default" : "ghost"}
            size={hero ? "sm" : "icon-xs"}
            disabled={loading}
            aria-label={hero ? undefined : "Open repository"}
          >
            {hero && "Open"}
            {loading ? (
              <Spinner aria-hidden="true" role="presentation" />
            ) : (
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                aria-hidden="true"
                data-icon={hero ? "inline-end" : undefined}
              />
            )}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {invalid && (
        <div
          className={hero ? undefined : "absolute inset-x-0 top-full z-10 mt-2"}
        >
          <WorkspaceError id={errorId}>
            Enter owner/repository or a github.com repository URL.
          </WorkspaceError>
        </div>
      )}
    </form>
  )
}
