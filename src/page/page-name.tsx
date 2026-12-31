import { Link, useLocation, useMatch } from '@tanstack/react-router'
import { Fragment, useEffect, useSyncExternalStore } from 'react'

export interface Above {
  label: string
  to: string
}
export interface Named {
  path: string
  title?: string
  trail?: Above[]
}

/** An address as it is read: the browser writes a space as %20, the router does not. */
function plain(path: string) {
  try {
    return decodeURIComponent(path).replace(/\/+$/, '')
  } catch {
    return path.replace(/\/+$/, '')
  }
}

/** Whether this is the page in the address. A host puts the app's own address in front of it. The first page has no name. */
const isOpen = (own: string) => plain(own) !== '' && plain(window.location.pathname).endsWith(plain(own))

/**
 * How a page names itself for the breadcrumb, through an event on `window` that a host can listen to as well.
 * Call once, when the app loads: a page names itself before the header is there.
 *
 * @param event name of the event, shared with the host
 */
export function createPageName(event: string) {
  let last: Named | null = null
  window.addEventListener(event, (e) => {
    const said = (e as CustomEvent<Partial<Named> | null>).detail
    const path = window.location.pathname
    const was = last?.path === path ? last : null
    last = { path, title: said?.title ?? was?.title, trail: said?.trail ?? was?.trail }
  })

  /** Names the open page. `under`: the pages above it, where the menu does not say. Nothing is said without a title. */
  function usePageName(title: string | undefined, under?: Above[]) {
    const own = useMatch({ strict: false, select: (m) => m.pathname })
    const trail = under && JSON.stringify(under)
    useEffect(() => {
      // While the next page is on its way this one is still there, and must not name that one.
      if (title && isOpen(own))
        window.dispatchEvent(new CustomEvent(event, { detail: { title, trail: trail ? (JSON.parse(trail) as Above[]) : undefined } }))
    }, [title, trail, own])
  }

  const listen = (changed: () => void) => {
    window.addEventListener(event, changed)
    return () => window.removeEventListener(event, changed)
  }

  /** What the open page was named, for the app's own header. */
  function useNamed(): Named | null {
    useLocation({ select: (l) => l.pathname })
    const named = useSyncExternalStore(listen, () => last)
    return named?.path === window.location.pathname ? named : null
  }

  /** Where the reader is: the first page, the section from the menu, the title of the page. */
  function Trail({ menu, first = 'Home' }: { menu: { title: string; href?: string }[]; first?: string }) {
    const path = useLocation({ select: (l) => l.pathname.replace(/\/+$/, '') })
    const named = useNamed()
    const found = menu
      .flatMap((m) => (m.href ? [{ title: m.title, href: m.href }] : []))
      .filter((m) => m.href !== '/' && (path === m.href || path.startsWith(`${m.href}/`)))
      .sort((a, b) => b.href.length - a.href.length)[0]
    const section = found && { label: found.title, to: found.href }
    const above: Above[] = [{ label: first, to: '/' }, ...(named?.trail?.length ? named.trail : section && section.to !== path ? [section] : [])]
    const title = !path ? undefined : !named?.trail?.length && section?.to === path ? section.label : (named?.title ?? '')
    return (
      <nav aria-label="breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
        {(title === undefined ? [] : above).map((c) => (
          <Fragment key={c.label}>
            <Link to={c.to as '/'} className="shrink-0 rounded-sm text-muted-foreground transition-colors hover:text-foreground">
              {c.label}
            </Link>
            <span aria-hidden className="text-muted-foreground">
              /
            </span>
          </Fragment>
        ))}
        <span aria-current="page" className="truncate">
          {title ?? first}
        </span>
      </nav>
    )
  }

  return { usePageName, useNamed, Trail }
}
