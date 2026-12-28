import type { NavMenu } from '@devdenvino/rts-platform-sdk'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Link, useRouterState } from '@tanstack/react-router'
import { ChevronDown, ChevronRight } from 'lucide-react'

const bare = (href = '') => href.split(/[?#]/)[0]

/** An app's first page has an address that ends in `/`: it is only itself, not every page below it. */
function isCurrent(path: string, href?: string) {
  const at = bare(href)
  if (!at) return false
  if (at.endsWith('/')) return path.replace(/\/$/, '') === at.replace(/\/$/, '')
  return path === at || path.startsWith(at + '/')
}

/** The one entry of a section that is open. Two can have the same page, one of them with a filter in its address. */
function currentLink<T extends { href?: string }>(links: T[], path: string, search: string): T | undefined {
  const now = new URLSearchParams(search)
  const filter = (l: T) => [...new URLSearchParams(l.href?.split('#')[0].split('?')[1] ?? '')]
  const depth = Math.max(0, ...links.filter((l) => isCurrent(path, l.href)).map((l) => bare(l.href).length))
  const open = links.filter((l) => isCurrent(path, l.href) && bare(l.href).length === depth)
  return open.find((l) => filter(l).length > 0 && filter(l).every(([k, v]) => now.get(k) === v)) ?? open.find((l) => filter(l).length === 0) ?? open[0]
}

function Item({ item }: { item: NavMenu }) {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const { state, isMobile } = useSidebar()
  const search = useRouterState({ select: (s) => s.location.searchStr })
  const links = item.pageLinks ?? []

  if (links.length === 0) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip={item.title} isActive={isCurrent(path, item.href)}>
          <Link to={item.href}>
            {item.icon && <item.icon className="size-4" />}
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  const open = currentLink(links, path, search)
  const inSection = open !== undefined

  // Icon-only rail: show the sub-pages in a popout instead of an (invisible) inline collapsible.
  if (state === 'collapsed' && !isMobile) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton tooltip={item.title} isActive={inSection}>
              {item.icon && <item.icon className="size-4" />}
              <span>{item.title}</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" sideOffset={4} className="min-w-56 rounded-lg">
            {links.map((l) => (
              <DropdownMenuItem key={l.href} asChild>
                <Link to={l.href}>
                  {l.icon && <l.icon className="size-4" />}
                  <span>{l.title}</span>
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )
  }

  return (
    // The section is open while the current page is inside it; the user can still open it by hand otherwise.
    <Collapsible asChild defaultOpen={inSection} key={String(inSection)} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title}>
            {item.icon && <item.icon className="size-4" />}
            <span>{item.title}</span>
            <ChevronRight className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {links.map((l) => (
              <SidebarMenuSubItem key={l.href}>
                <SidebarMenuSubButton asChild isActive={l === open}>
                  <Link to={l.href}>
                    {l.icon && <l.icon className="size-4" />}
                    <span>{l.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

/** The Classic view's horizontal menu. Sections open their pages downwards. */
export function TopNavItems({ items }: { items: NavMenu[] }) {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const isAt = (href?: string) => isCurrent(path, href)
  const cls = (active: boolean) =>
    `flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground ${active ? 'bg-accent font-medium text-accent-foreground' : ''}`

  if (items.length === 0) return null

  return (
    <nav className="flex items-center gap-1">
      {items.map((item) =>
        item.pageLinks?.length ? (
          <DropdownMenu key={item.href + item.title}>
            <DropdownMenuTrigger className={cls(item.pageLinks.some((l) => isAt(l.href)))}>
              {item.title}
              <ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="grid w-[400px] grid-cols-2 gap-3 rounded-lg p-4 md:w-[500px] lg:w-[600px]">
              {item.pageLinks.map((l) => (
                <DropdownMenuItem key={l.href} asChild className="flex-col items-start gap-1 rounded-md p-3">
                  <Link to={l.href}>
                    <span className="text-sm font-medium leading-none">{l.title}</span>
                    {l.description && <span className="line-clamp-2 text-sm leading-snug text-muted-foreground">{l.description}</span>}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link key={item.href + item.title} to={item.href} className={cls(isAt(item.href))}>
            {item.title}
          </Link>
        ),
      )}
    </nav>
  )
}

export function NavItems({ items }: { items: NavMenu[] }) {
  if (items.length === 0) return null
  return (
    <SidebarGroup>
      <SidebarMenu>
        {items.map((item) => (
          <Item key={item.href + item.title} item={item} />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
