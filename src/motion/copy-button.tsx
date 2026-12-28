import { cn } from '@/lib/utils'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Copies `value`. The icon turns into a tick for a moment, and a screen reader is told. */
export function CopyButton({ value, label, children, className, onCopied }: { value: string; label: string; children?: ReactNode; className?: string; onCopied?: () => void }) {
  const [done, setDone] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      return
    }
    setDone(true)
    onCopied?.()
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setDone(false), 1600)
  }
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => void copy()}
      className={cn('inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-foreground outline-none hover:border-ring focus-visible:ring-2 focus-visible:ring-ring', className)}
    >
      {children}
      <span className="rts-swap size-3.5" data-done={done || undefined} aria-hidden>
        <CopyIcon className="size-3.5" />
        <CheckIcon className="size-3.5" />
      </span>
      <span role="status" className="sr-only">
        {done ? 'Copied' : ''}
      </span>
    </button>
  )
}
