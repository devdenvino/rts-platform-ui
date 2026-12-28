import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../lib/utils'
import { isRendered, type Palette } from './palettes'
import { useTheme } from './theme-provider'

/** Moves with the pointer inside a `data-tilt`, more the nearer it is. At rest it is where it was drawn. */
const near = (depth: number): CSSProperties => ({ transform: `translate(calc((var(--x, 0.5) - 0.5) * ${depth}px), calc((var(--y, 0.5) - 0.5) * ${depth}px))`, transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' })

/** One drawing for each theme, only in its three colours: `b` base, `s` support, `t` the third. */
const DRAWINGS: Record<string, (b: string, s: string, t: string) => ReactNode> = {
  gallery: (_, s, t) => (
    <>
      <g fill={s} style={near(-10)}>
        <path d="M150 0h75v75h-75zM75 75h150v75H75zM225 150h75v75h-75zM300 75h100v75H300z" />
        <path d="M225 0h75a75 75 0 0 1-75 75zM0 300v-75h75a75 75 0 0 1-75 75z" />
      </g>
      <rect x="312" y="162" width="52" height="52" fill={t} style={near(26)} />
    </>
  ),
  bloom: (_, s, t) => (
    <>
      <path fill={s} style={near(-12)} d="M-20 330C60 330 60 210 150 180S300 120 290 -30H410C420 130 330 200 250 225S130 290 130 330Z" />
      <circle cx="112" cy="96" r="42" fill={t} style={near(28)} />
    </>
  ),
  poolside: (_, s, t) => (
    <>
      <circle cx="270" cy="128" r="58" fill={t} style={near(24)} />
      <g fill={s} style={near(-12)}>
        <path d="M-30 170q36-26 72 0t72 0 72 0 72 0 72 0 72 0 72 0v34q-36 26-72 0t-72 0-72 0-72 0-72 0-72 0-72 0z" />
        <path opacity=".55" d="M-30 226q36-26 72 0t72 0 72 0 72 0 72 0 72 0 72 0v20q-36 26-72 0t-72 0-72 0-72 0-72 0-72 0-72 0z" />
        <path opacity=".25" d="M-30 270q36-26 72 0t72 0 72 0 72 0 72 0 72 0 72 0v60H-30z" />
      </g>
    </>
  ),
  matcha: (_, s, t) => (
    <>
      <circle cx="116" cy="104" r="38" fill={t} style={near(24)} />
      <g fill={s} style={near(-12)}>
        <path opacity=".35" d="M120 330C140 190 250 110 440 90V330Z" />
        <path opacity=".65" d="M40 330C120 220 260 190 440 180V330Z" />
        <path d="M-30 330C60 270 220 260 440 262V330Z" />
      </g>
    </>
  ),
  sunset: (b, s, t) => (
    <>
      <g style={near(-12)}>
        <circle cx="290" cy="300" r="230" fill={s} opacity=".25" />
        <circle cx="290" cy="300" r="180" fill={s} opacity=".45" />
        <circle cx="290" cy="300" r="130" fill={s} />
        <circle cx="290" cy="300" r="72" fill={b} />
      </g>
      <rect x="54" y="60" width="104" height="26" rx="13" fill={t} style={near(28)} />
    </>
  ),
  signal: (_, s, t) => (
    <>
      <g fill="none" stroke={s} strokeWidth="2" style={near(-10)}>
        <ellipse cx="230" cy="150" rx="210" ry="70" opacity=".4" />
        <ellipse cx="230" cy="150" rx="150" ry="112" opacity=".65" transform="rotate(-24 230 150)" />
        <circle cx="230" cy="150" r="52" fill={s} stroke="none" />
      </g>
      <circle cx="98" cy="196" r="17" fill={t} style={near(30)} />
    </>
  ),
}

/** Where a low, wide frame looks at a drawing, so that the third colour is always in it. */
const FOCUS: Record<string, number> = { gallery: 90, bloom: 25, poolside: 60, matcha: 35, sunset: 30, signal: 80 }

export type ArtPalette = Pick<Palette, 'id' | 'base' | 'support' | 'spark'>

/** The picture of a theme: rendered, or drawn from its colours. `small` is enough up to 480 pixels. */
export function ThemeArt({ palette, wide, small, className }: { palette: ArtPalette; wide?: boolean; small?: boolean; className?: string }) {
  if (isRendered(palette.id)) return <span aria-hidden data-art={palette.id} className={cn('rts-art', className)} style={{ backgroundImage: small ? 'var(--art-small)' : 'var(--art)' }} />
  const draw = DRAWINGS[palette.id] ?? DRAWINGS.gallery
  return (
    <svg aria-hidden viewBox={wide ? `0 ${FOCUS[palette.id] ?? FOCUS.gallery} 400 150` : '0 0 400 300'} preserveAspectRatio="xMaxYMid slice" className={cn('block size-full', className)} style={{ background: palette.base }}>
      {draw(palette.base, palette.support, palette.spark)}
    </svg>
  )
}

/** The picture in the colours that the page has now. */
export function PageArt({ wide, className }: { wide?: boolean; className?: string }) {
  const { colorScheme } = useTheme()
  return <ThemeArt wide={wide} palette={{ id: colorScheme, base: 'var(--accent)', support: 'var(--support)', spark: 'var(--spark)' }} className={className} />
}

export interface StageProps {
  title: ReactNode
  /** Above the title, e.g. someone's picture. */
  lead?: ReactNode
  about?: ReactNode
  /** Buttons. One of them is what most people come for. */
  actions?: ReactNode
  /** Below the buttons, e.g. a search field or the numbers that explain the title. */
  children?: ReactNode
  /** Lower, for a page where the work begins right below. */
  low?: boolean
  className?: string
}

/** How an app opens: what matters most on this page, beside the picture of the theme. In little room the picture goes on top. */
export function Stage({ title, lead, about, actions, children, low, className }: StageProps) {
  const rendered = isRendered(useTheme().colorScheme)
  return (
    <header data-slot="stage" data-tilt className={cn('@container relative isolate overflow-hidden rounded-2xl bg-accent text-foreground', className)}>
      <div aria-hidden className={cn('relative -z-10 overflow-hidden @2xl:absolute @2xl:inset-y-0 @2xl:right-0 @2xl:h-auto', rendered ? 'rts-art-blend @2xl:w-[68%]' : '@2xl:w-[44%]', low ? 'h-20' : rendered ? 'h-32' : 'h-24')}>
        <div data-parallax className="size-full">
          <PageArt wide />
        </div>
      </div>
      <div className={cn('flex flex-col justify-end gap-4 p-5 @2xl:w-[56%] @2xl:p-6', low ? '@2xl:min-h-40' : rendered ? '@2xl:min-h-60' : '@2xl:min-h-48')}>
        <div className="flex min-w-0 items-center gap-4">
          {lead}
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-balance @2xl:text-3xl">{title}</h1>
            {about ? <div className="mt-1 text-sm text-pretty text-muted-foreground">{about}</div> : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        {children}
      </div>
    </header>
  )
}
