import type { ComponentType } from 'react'

/** The app's logo, name and subtitle for the shell's header, used when there is no app switcher. */
export function AppBrand({ title, description, logo: Logo }: { title: string; description?: string; logo: ComponentType<{ className?: string }> }) {
  return (
    <div className="flex h-12 items-center gap-2 px-2 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:px-0">
      <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Logo className="size-4" />
      </div>
      <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
        <span className="truncate font-semibold">{title}</span>
        <span className="truncate text-xs">{description}</span>
      </div>
    </div>
  )
}
