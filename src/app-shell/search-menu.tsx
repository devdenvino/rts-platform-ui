import { useTheme } from '@/components/theme/theme-provider'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useNavigate } from '@tanstack/react-router'
import { Columns2, Laptop, Moon, Rows2, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { RecordSearch, SearchResult } from './record-search'

/** The Ctrl/Cmd+K palette: record search, theme and layout. Keep it mounted so the shortcut works in every view. */
export function SearchMenu({
  search,
  open,
  onOpenChange,
  onLayout,
}: {
  search: RecordSearch
  open: boolean
  onOpenChange: (open: boolean) => void
  onLayout: (layout: 'sidebar' | 'topnav') => void
}) {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const [results, setResults] = useState<SearchResult[]>([])
  const latestQuery = useRef('')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open) {
      latestQuery.current = ''
      setResults([])
    }
  }, [open])

  async function onQuery(query: string) {
    latestQuery.current = query
    const found = query.trim() ? await search(query).catch(() => []) : []
    // A slow answer to an earlier query must not replace a newer one.
    if (latestQuery.current === query) setResults(found)
  }

  function run(command: () => unknown) {
    onOpenChange(false)
    command()
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command>
        <CommandInput placeholder="Type a command or search..." onValueChange={(q) => void onQuery(q)} />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {results.length > 0 && (
            <CommandGroup heading="Search Results">
              {results.map((r, i) => (
                <CommandItem key={r.href + r.title + i} value={r.href + r.title + i} onSelect={() => run(() => navigate({ to: r.href }))}>
                  {r.icon}
                  {r.title}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandSeparator />
          <CommandGroup heading="Theme">
            <CommandItem onSelect={() => run(() => setTheme('light'))}>
              <Sun className="mr-2 h-4 w-4" />
              Light
            </CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('dark'))}>
              <Moon className="mr-2 h-4 w-4" />
              Dark
            </CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('system'))}>
              <Laptop className="mr-2 h-4 w-4" />
              System
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Layout">
            <CommandItem onSelect={() => run(() => onLayout('sidebar'))}>
              <Columns2 className="mr-2 h-4 w-4" />
              Modern
            </CommandItem>
            <CommandItem onSelect={() => run(() => onLayout('topnav'))}>
              <Rows2 className="mr-2 h-4 w-4" />
              Classic
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
