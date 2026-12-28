import { prefixHrefs, useAuth, useNav } from '@devdenvino/rts-platform-sdk'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { PanelLeft, PanelTop, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { PointerEffects } from '../motion/pointer-effects'
import { useTheme } from '../theme/theme-provider'
import { usePageChange } from '../motion/page-change'
import { AppSwitcher, type ShellApp } from './app-switcher'
import { NavItems, TopNavItems } from './nav-items'
import { useSearchHandler } from './record-search'
import { SearchMenu } from './search-menu'
import { resourceAccess, visibleNav } from './nav-access'
import { UserMenu } from './user-menu'

/** 'sidebar' is the Modern view, 'topnav' the Classic one. */
type Layout = 'sidebar' | 'topnav'
const LAYOUT_KEY = 'layout_mode'

export interface AppShellProps {
  /** Apps to switch between. Leave out for a standalone app: the switcher is not shown. */
  apps?: ShellApp[]
  /** Where "See all apps" goes. */
  seeAllHref?: string
  /** Shown in the top bar next to the sidebar button, e.g. breadcrumbs. */
  header?: ReactNode
  /** Extra items in the user menu, e.g. a theme switch. */
  userMenuItems?: ReactNode
  /** Shown in the sidebar header when there is no app switcher, e.g. the app's name. */
  brand?: ReactNode
  /** The first part of an address is an app: going to another one is always shown as a page change. */
  host?: boolean
  children: ReactNode
}

/**
 * Sidebar, app switcher, navigation and user menu. The menu comes from `useNav`, so an app (or a host
 * on its behalf) calls `setNavItems`. Render it inside the sign-in provider and `NavProvider`.
 */
export function AppShell(props: AppShellProps) {
  // The shell brings its own tooltip context: an app's provider may come from another copy of radix-ui.
  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={!document.cookie.includes('sidebar_state=false')}>
        <Shell {...props} />
      </SidebarProvider>
    </TooltipProvider>
  )
}

function Shell({ apps, seeAllHref = '/', header, userMenuItems, brand, host, children }: AppShellProps) {
  usePageChange(useTheme().pageTransition, host)
  const { user } = useAuth()
  const { navItems, endNavItems } = useNav()
  const access = resourceAccess(user?.access_token)
  // prefixHrefs adds the app's base path to its links.
  const nav = visibleNav(prefixHrefs(navItems), access)
  const endNav = visibleNav(prefixHrefs(endNavItems), access)
  const userLinks = navItems.userLinks?.map((link) => ({ ...link, href: `${navItems.basePath ?? ''}${link.href}` }))

  const { isMobile, state } = useSidebar()
  const [searchOpen, setSearchOpen] = useState(false)
  const search = useSearchHandler()
  const [layout, setLayout] = useState<Layout>(() => (localStorage.getItem(LAYOUT_KEY) === 'topnav' ? 'topnav' : 'sidebar'))
  // Small screens always get the drawer: the top bar has no room for the menu.
  const classic = layout === 'topnav' && !isMobile

  function changeLayout(next: Layout) {
    localStorage.setItem(LAYOUT_KEY, next)
    setLayout(next)
  }

  const switcher = apps?.length ? <AppSwitcher apps={apps} seeAllHref={seeAllHref} side={classic ? 'bottom' : undefined} /> : brand
  const userMenu = (
    <UserMenu links={userLinks} side={classic ? 'bottom' : undefined}>
      {userMenuItems}
      {isMobile ? null : (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => changeLayout(layout === 'topnav' ? 'sidebar' : 'topnav')}
          title={classic ? 'Switch to Modern view' : 'Switch to Classic view'}
          aria-label={classic ? 'Switch to Modern view' : 'Switch to Classic view'}
        >
          {classic ? <PanelLeft className="size-4" /> : <PanelTop className="size-4" />}
        </Button>
      )}
    </UserMenu>
  )

  const searchBox = (
    <Button
      variant="outline"
      className={cn(
        'relative w-full cursor-pointer justify-start text-sm sm:pr-12',
        // In the sidebar it has the sidebar's colours, which can be dark on a light page.
        classic ? 'text-muted-foreground md:w-40 lg:w-64' : 'border-sidebar-border bg-transparent text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:bg-transparent',
      )}
      onClick={() => setSearchOpen(true)}
    >
      <span>Search...</span>
      <kbd className="pointer-events-none absolute top-1/2 right-1.5 hidden h-5 -translate-y-1/2 items-center gap-1 rounded border border-current/25 px-1.5 font-mono text-[10px] leading-none font-medium opacity-100 select-none sm:flex">
        <span className="text-xs">Ctrl + K</span>
      </kbd>
    </Button>
  )

  // One tree for both views, so switching does not remount the page and lose its state.
  return (
    <>
      {search ? <SearchMenu search={search} open={searchOpen} onOpenChange={setSearchOpen} onLayout={changeLayout} /> : null}
      {classic ? null : (
      <Sidebar collapsible="icon">
        {switcher ? <SidebarHeader>{switcher}</SidebarHeader> : null}
        <SidebarContent>
          <div className="flex-1 overflow-y-auto">
            <NavItems items={nav} />
          </div>
          <div className="mt-auto">
            <NavItems items={endNav} />
            {search ? (
              <SidebarGroup className="pt-1 pb-1">
                <SidebarGroupContent>
                  {/* The icon-only rail has no room for the box. */}
                  {state === 'collapsed' && !isMobile ? (
                    <SidebarMenu>
                      <SidebarMenuItem>
                        <SidebarMenuButton tooltip="Search" className="cursor-pointer" onClick={() => setSearchOpen(true)}>
                          <Search />
                          <span>Search</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    </SidebarMenu>
                  ) : (
                    searchBox
                  )}
                </SidebarGroupContent>
              </SidebarGroup>
            ) : null}
          </div>
        </SidebarContent>
        <SidebarFooter>
          {userMenu}
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      )}
      <SidebarInset className="rts-stage h-screen overflow-y-hidden">
        {classic ? (
          <header className="relative shrink-0 border-b">
            <div aria-hidden className="rts-rail" />
            <div className="flex h-14 items-center gap-2 px-4">
              {/* The top bar shows the app's name only, not its subtitle. */}
              <div className="max-w-56 shrink-0 [&_.truncate.text-xs]:hidden">{switcher}</div>
              <div className="min-w-0 flex-1 overflow-x-auto">
                <TopNavItems items={nav} />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <TopNavItems items={endNav} />
                {search ? searchBox : null}
                <div className="max-w-56">{userMenu}</div>
              </div>
            </div>
          </header>
        ) : (
          <header className="relative flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div aria-hidden className="rts-rail" />
            <div className="flex items-center gap-2 px-4 min-w-0 flex-1">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
              {header}
            </div>
          </header>
        )}
        {/* Classic: the breadcrumb sits below the menu bar, lined up with the page content. */}
        {classic && header ? <div className="shrink-0 px-6 pt-4">{header}</div> : null}
        <div className="rts-scroll h-0 flex-1 overflow-y-auto">
          <div className="flex w-full flex-col gap-4">{children}</div>
        </div>
      </SidebarInset>
      <PointerEffects />
    </>
  )
}
