import { useRouter, type AnyRouter } from '@tanstack/react-router'
import { useLayoutEffect, type CSSProperties } from 'react'
import { cn } from '../lib/utils'
import type { PageTransition } from '../theme/theme-provider'
import { isCalm } from './calm'

type Options = Exclude<NonNullable<AnyRouter['options']['defaultViewTransition']>, boolean>

const app = (path: string) => path.split('/')[1]
const SUPPORTED = typeof CSS !== 'undefined' && CSS.supports('selector(:active-view-transition-type(a))')

/** How far along the tab's history this page is. The browser knows; the router's own count is lost when sign-in writes the state. */
const place = () => (window as { navigation?: { currentEntry?: { index: number } | null } }).navigation?.currentEntry?.index ?? 0

/** The last press, for the page that opens from there. */
let press = { x: 0, y: 0 }

/**
 * Lets the page that goes and the page that comes overlap, in the way the person chose. The menu and the header stay.
 * Between the apps of a `host` always; within an app only on a page with `data-page-motion`, because some apps change the address while
 * someone is typing. The looks are in styles.css. A router that already has page changes of its own keeps them.
 */
export function usePageChange(kind: PageTransition, host = false) {
  const router = useRouter()
  useLayoutEffect(() => {
    if (!SUPPORTED || kind === 'none' || router.options.defaultViewTransition) return undefined
    const remember = (e: PointerEvent) => {
      press = { x: e.clientX, y: e.clientY }
    }
    let was = place()
    const types: Options['types'] = ({ fromLocation: from, toLocation: to, pathChanged }) => {
      const page = document.querySelector('.rts-scroll')
      const back = place() < was
      was = place()
      if (!from || !pathChanged || !page || isCalm() || document.hidden) return false
      if (!(host && app(from.pathname) !== app(to.pathname)) && !page.querySelector('[data-page-motion]')) return false
      const box = page.getBoundingClientRect()
      // Opened with the keyboard, or by a script: from the middle.
      const at = press.x || press.y ? { x: press.x - box.left, y: press.y - box.top } : { x: box.width / 2, y: box.height / 2 }
      document.documentElement.style.setProperty('--from-x', `${at.x.toFixed(0)}px`)
      document.documentElement.style.setProperty('--from-y', `${at.y.toFixed(0)}px`)
      press = { x: 0, y: 0 }
      // Someone faster than this starts the next one, which ends this one: that is no error.
      queueMicrotask(() => (document as { activeViewTransition?: ViewTransition | null }).activeViewTransition?.ready.catch(() => {}))
      return ['rts-page', `rts-${kind}`, back ? 'rts-back' : 'rts-on']
    }
    document.addEventListener('pointerdown', remember, { passive: true, capture: true })
    router.options.defaultViewTransition = { types }
    return () => {
      document.removeEventListener('pointerdown', remember, { capture: true })
      router.options.defaultViewTransition = undefined
    }
  }, [router, kind, host])
}

/** A small page that changes the way `kind` does. It plays when it appears: give it another `key` to play it again. */
export function PageChangeDemo({ kind, className }: { kind: PageTransition; className?: string }) {
  return (
    <span aria-hidden data-kind={kind} className={cn('rts-demo', className)} style={{ '--from-x': '22%', '--from-y': '70%' } as CSSProperties}>
      <span className="bg-muted">
        <i className="w-1/2 bg-muted-foreground/40" />
        <i className="w-4/5 bg-muted-foreground/25" />
        <i className="w-3/5 bg-muted-foreground/25" />
      </span>
      <span className="bg-accent">
        <i className="h-1/3 w-full bg-spark" />
        <i className="w-3/4 bg-foreground/50" />
        <i className="w-1/2 bg-foreground/25" />
      </span>
    </span>
  )
}
