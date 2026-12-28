import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark' | 'system'
/** Name of a colour scheme defined in styles/themes.css (`[data-color-scheme='blue']`). */
export type ColorScheme = string

/** How one page becomes the next. */
export const PAGE_TRANSITIONS = ['fade', 'slide', 'depth', 'sweep', 'spotlight', 'none'] as const
export type PageTransition = (typeof PAGE_TRANSITIONS)[number]
const isTransition = (v: unknown): v is PageTransition => PAGE_TRANSITIONS.includes(v as PageTransition)

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
  colorScheme: ColorScheme
  setColorScheme: (scheme: ColorScheme) => void
  /** What follows the mouse: a ring with a word, cards that lean. Off until someone wants it. */
  pointerEffects: boolean
  setPointerEffects: (on: boolean) => void
  pageTransition: PageTransition
  setPageTransition: (kind: PageTransition) => void
}

interface Stored {
  theme: Theme
  colorScheme: ColorScheme
  pointerEffects: boolean
  pageTransition: PageTransition
}

const ThemeContext = createContext<ThemeState | undefined>(undefined)
const DARK_QUERY = '(prefers-color-scheme: dark)'

/**
 * What is on the page already: a host, or a script in the document's head, has decided before this provider
 * started. Without a stored choice an embedded app follows that, instead of putting its own default over it.
 */
function onPage(fallback: Stored): Stored {
  if (typeof document === 'undefined') return fallback
  const html = document.documentElement
  return {
    theme: html.classList.contains('dark') ? 'dark' : html.classList.contains('light') ? 'light' : fallback.theme,
    colorScheme: html.getAttribute('data-color-scheme') || fallback.colorScheme,
    pointerEffects: fallback.pointerEffects,
    pageTransition: fallback.pageTransition,
  }
}

function read(storageKey: string, fallback: Stored): Stored {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as { theme?: unknown; colorScheme?: unknown; pointerEffects?: unknown; pageTransition?: unknown }
    return {
      theme: s.theme === 'light' || s.theme === 'dark' || s.theme === 'system' ? s.theme : fallback.theme,
      colorScheme: typeof s.colorScheme === 'string' && s.colorScheme ? s.colorScheme : fallback.colorScheme,
      pointerEffects: typeof s.pointerEffects === 'boolean' ? s.pointerEffects : fallback.pointerEffects,
      pageTransition: isTransition(s.pageTransition) ? s.pageTransition : fallback.pageTransition,
    }
  } catch {
    return fallback
  }
}

/**
 * Keeps the light/dark choice and the colour scheme in localStorage, and puts a `light` or `dark`
 * class and a `data-color-scheme` attribute on <html>, and `data-pointer-effects` for who chose them. Apps that share a `storageKey` follow each
 * other. Changes are also broadcast on a channel of the same name, so other apps on the page (and
 * other tabs) follow at once. Other fields stored under the same key are kept.
 */
export function ThemeProvider({
  children,
  defaultTheme = 'system',
  defaultColorScheme = 'neutral',
  storageKey = 'rts:app-state',
}: {
  children: ReactNode
  defaultTheme?: Theme
  defaultColorScheme?: ColorScheme
  storageKey?: string
}) {
  const [fallback] = useState(() => onPage({ theme: defaultTheme, colorScheme: defaultColorScheme, pointerEffects: false, pageTransition: 'fade' }))
  const [state, setState] = useState<Stored>(() => read(storageKey, fallback))

  const update = useCallback(
    (patch: Partial<Stored>) => {
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as object
        const next = { ...stored, ...patch }
        localStorage.setItem(storageKey, JSON.stringify(next))
        // The storage event only reaches other tabs, so tell other apps on this page too.
        const channel = new BroadcastChannel(storageKey)
        channel.postMessage({ type: 'state-update', state: next })
        channel.close()
      } catch {
        // storage unavailable: the choice lasts until reload
      }
      setState((s) => ({ ...s, ...patch }))
    },
    [storageKey],
  )

  // Another tab or another app on the page changed the choice.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey) setState(read(storageKey, fallback))
    }
    const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(storageKey)
    const onMessage = (e: MessageEvent<{ type?: string; state?: { theme?: unknown; colorScheme?: unknown; pointerEffects?: unknown; pageTransition?: unknown } }>) => {
      if (e.data?.type !== 'state-update' || !e.data.state) return
      const { theme, colorScheme, pointerEffects, pageTransition } = e.data.state
      setState((s) => ({
        theme: theme === 'light' || theme === 'dark' || theme === 'system' ? theme : s.theme,
        colorScheme: typeof colorScheme === 'string' && colorScheme ? colorScheme : s.colorScheme,
        pointerEffects: typeof pointerEffects === 'boolean' ? pointerEffects : s.pointerEffects,
        pageTransition: isTransition(pageTransition) ? pageTransition : s.pageTransition,
      }))
    }
    window.addEventListener('storage', onStorage)
    channel?.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('storage', onStorage)
      channel?.close()
    }
  }, [storageKey, fallback])

  const { theme, colorScheme, pointerEffects, pageTransition } = state

  // Before the first paint, so that the page is never seen in another theme.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-color-scheme', colorScheme)
  }, [colorScheme])

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-pointer-effects', pointerEffects)
  }, [pointerEffects])

  // An app with page changes of its own reads this too.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-page-transition', pageTransition)
  }, [pageTransition])

  useLayoutEffect(() => {
    const apply = () => {
      const resolved = theme === 'system' ? (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light') : theme
      document.documentElement.classList.remove('light', 'dark')
      document.documentElement.classList.add(resolved)
    }
    apply()
    if (theme !== 'system') return undefined
    const media = window.matchMedia(DARK_QUERY)
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  const value = useMemo(
    () => ({
      theme,
      colorScheme,
      setTheme: (t: Theme) => update({ theme: t }),
      setColorScheme: (c: ColorScheme) => update({ colorScheme: c }),
      pointerEffects,
      setPointerEffects: (on: boolean) => update({ pointerEffects: on }),
      pageTransition,
      setPageTransition: (kind: PageTransition) => update({ pageTransition: kind }),
    }),
    [theme, colorScheme, pointerEffects, pageTransition, update],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeState {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.')
  return value
}
