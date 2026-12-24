import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'

export interface SearchResult {
  href: string
  title: string
  icon?: ReactNode
}
export type RecordSearch = (query: string) => Promise<SearchResult[]>

let handler: RecordSearch | undefined
const listeners = new Set<() => void>()

function set(next: RecordSearch | undefined) {
  handler = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The open app's record search. The shell shows its search box only while one is registered. */
export function useRecordSearch(search: RecordSearch) {
  const latest = useRef(search)
  useEffect(() => {
    latest.current = search
  })
  useEffect(() => {
    set((query) => latest.current(query))
    return () => set(undefined)
  }, [])
}

export function useSearchHandler() {
  return useSyncExternalStore(subscribe, () => handler)
}
