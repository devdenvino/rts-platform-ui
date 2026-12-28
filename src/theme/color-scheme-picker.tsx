import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { revealFrom } from '../motion/calm'
import { Link } from '@tanstack/react-router'
import { CheckIcon, PaletteIcon } from 'lucide-react'
import { flushSync } from 'react-dom'
import { PALETTES } from './palettes'
import { ThemeArt } from './theme-art'
import { PAGE_TRANSITIONS, useTheme, type PageTransition } from './theme-provider'

const SINGLE: { value: string; label: string; swatch: string }[] = [
  { value: 'neutral', label: 'Neutral', swatch: 'oklch(0.439 0 0)' },
  ...['amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet'].map((c) => ({
    value: c,
    label: c[0].toUpperCase() + c.slice(1),
    swatch: `var(--color-${c}-500)`,
  })),
  { value: 'yellow', label: 'Yellow', swatch: 'var(--color-yellow-400)' },
]

/** Turns on what follows the mouse. Not shown where there is no mouse. */
export function PointerEffectsSwitch({ className }: { className?: string }) {
  const { pointerEffects, setPointerEffects } = useTheme()
  return (
    <button type="button" role="switch" aria-checked={pointerEffects} onClick={() => setPointerEffects(!pointerEffects)} className={cn('hidden items-center justify-between gap-3 rounded-md text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)]:flex', className)}>
      Cursor effects
      <span aria-hidden className={cn('flex h-5 w-9 shrink-0 items-center rounded-full border p-0.5 transition-colors', pointerEffects ? 'border-spark-ink bg-spark' : 'border-input bg-muted')}>
        <span className={cn('size-3.5 rounded-full transition-transform motion-reduce:transition-none', pointerEffects ? 'translate-x-4 bg-spark-foreground' : 'bg-muted-foreground')} />
      </span>
    </button>
  )
}

export const TRANSITION_NAMES: Record<PageTransition, string> = { fade: 'Soft fade', slide: 'Slide', depth: 'Depth', sweep: 'Sweep', spotlight: 'Spotlight', none: 'None' }

function PageTransitionSelect() {
  const { pageTransition, setPageTransition } = useTheme()
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      Page change
      <select value={pageTransition} onChange={(e) => setPageTransition(e.target.value as PageTransition)} className="h-8 rounded-md border border-input bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {PAGE_TRANSITIONS.map((kind) => (
          <option key={kind} value={kind}>
            {TRANSITION_NAMES[kind]}
          </option>
        ))}
      </select>
    </label>
  )
}

/** The themes of three colours, then those of one. */
export function ColorSchemePicker({ moreHref }: { moreHref?: string }) {
  const { colorScheme, setColorScheme } = useTheme()
  const choose = (from: Element, value: string) => {
    if (value !== colorScheme) revealFrom(from, () => flushSync(() => setColorScheme(value)))
  }
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Themes" className="grid grid-cols-4 gap-1.5">
        {PALETTES.map((p) => {
          const active = colorScheme === p.id
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              title={p.about}
              onClick={(e) => choose(e.currentTarget, p.id)}
              className={cn('group/theme rounded-lg border border-border p-1 text-left outline-none hover:border-ring focus-visible:ring-2 focus-visible:ring-ring', active && 'border-ring ring-1 ring-ring')}
            >
              <span aria-hidden className="block h-10 overflow-hidden rounded-md">
                <ThemeArt small palette={p} />
              </span>
              <span className="mt-1 flex items-center justify-between px-0.5 text-[0.6875rem] font-medium">
                {p.label}
                {active ? <CheckIcon aria-hidden className="size-3.5" /> : null}
              </span>
            </button>
          )
        })}
      </div>
      <div className="border-t border-border pt-3">
        <p className="mb-2 text-xs text-muted-foreground">One colour on white or black</p>
        <div className="grid grid-cols-9 gap-1.5" role="group" aria-label="One colour">
          {SINGLE.map(({ value, label, swatch }) => {
            const active = colorScheme === value
            return (
              <button
                key={value}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={active}
                onClick={(e) => choose(e.currentTarget, value)}
                className="size-6 rounded-full border-2 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                style={{ backgroundColor: swatch, borderColor: active ? 'var(--foreground)' : 'transparent' }}
              />
            )
          })}
        </div>
      </div>
      <div className="space-y-2.5 border-t border-border pt-3">
        <PageTransitionSelect />
        <PointerEffectsSwitch className="w-full" />
      </div>
      {moreHref ? (
        <Button asChild variant="outline" className="w-full">
          <Link to={moreHref}>See the themes in full</Link>
        </Button>
      ) : null}
    </div>
  )
}

/** A palette button that opens the themes. `moreHref`: a page that shows them in full, if the host has one. */
export function ColorSchemeButton({ moreHref }: { moreHref?: string } = {}) {
  const { colorScheme } = useTheme()
  const label = PALETTES.find((p) => p.id === colorScheme)?.label ?? colorScheme
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" title={`Theme: ${label}`} aria-label="Colour theme">
          <PaletteIcon className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[80vh] w-88 overflow-y-auto p-3">
        <ColorSchemePicker moreHref={moreHref} />
      </PopoverContent>
    </Popover>
  )
}
