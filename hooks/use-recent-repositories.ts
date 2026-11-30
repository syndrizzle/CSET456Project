"use client"

import { useSyncExternalStore } from "react"

import { parseRepository } from "@/lib/github/repository"

const key = "rill:recent-repositories"
const limit = 4
const empty: string[] = []
const listeners = new Set<() => void>()
let cache: { raw: string | null; value: string[] } = { raw: null, value: empty }

function read(): string[] {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    return empty
  }
  if (raw === cache.raw) return cache.value
  let value = empty
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]")
    if (Array.isArray(parsed))
      value = parsed
        .filter((item): item is string => typeof item === "string")
        .map(parseRepository)
        .filter((item): item is string => item !== null)
        .slice(0, limit)
  } catch {}
  cache = { raw, value }
  return value
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

export function rememberRepository(repository: string) {
  const lower = repository.toLowerCase()
  const next = [
    repository,
    ...read().filter((item) => item.toLowerCase() !== lower),
  ].slice(0, limit)
  try {
    window.localStorage.setItem(key, JSON.stringify(next))
  } catch {
    return
  }
  listeners.forEach((listener) => listener())
}

/** Recently opened public repositories, stored only in this browser. */
export function useRecentRepositories() {
  return useSyncExternalStore(subscribe, read, () => empty)
}
