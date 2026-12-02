import type { KeyboardEvent } from "react"

const keys = ["ArrowDown", "ArrowUp", "Home", "End"]

/** Arrow keys, Home and End move focus between the buttons of a list. */
export function moveFocus(event: KeyboardEvent<HTMLElement>) {
  if (!keys.includes(event.key) || event.altKey || event.metaKey) return
  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button")
  )
  const current = buttons.findIndex(
    (button) => button === document.activeElement
  )
  if (current === -1) return
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : Math.min(
            buttons.length - 1,
            Math.max(0, current + (event.key === "ArrowDown" ? 1 : -1))
          )
  event.preventDefault()
  buttons[next]?.focus()
}
