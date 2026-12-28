import { useEffect, useRef } from 'react'
import { isCalm } from './calm'

const PULL = 5
const LEAN = 5

/**
 * What the pointer does, for the whole page, also for embedded apps: elements only carry an attribute.
 *   data-cursor="Open"   a thin ring follows the pointer over the element, with this word beside it
 *   data-magnetic        the element comes a few pixels towards the pointer
 *   data-tilt            the `data-tilt-surface` inside leans; --x and --y (0 to 1) say where the pointer is
 * Only for who turned it on (`setPointerEffects`), for a mouse, never instead of the system's own pointer, and not in calm.
 */
export function PointerEffects() {
  const ring = useRef<HTMLDivElement>(null)
  const word = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined
    const el = ring.current
    if (!el) return undefined
    let mouse = { x: 0, y: 0 }
    let at = { x: 0, y: 0 }
    let target: Element | null = null
    let shown = false
    let frame = 0
    let tilted: HTMLElement | null = null
    let pulled: HTMLElement | null = null

    const clear = (e: HTMLElement | null, names: string[]) => names.forEach((n) => e?.style.removeProperty(n))
    const rest = () => {
      clear(tilted, ['--tilt-x', '--tilt-y', '--x', '--y'])
      clear(pulled, ['--pull-x', '--pull-y'])
      tilted = pulled = null
    }
    const hide = () => {
      shown = false
      el.removeAttribute('data-on')
    }

    const draw = () => {
      frame = 0
      const calm = isCalm() || !document.documentElement.hasAttribute('data-pointer-effects')
      const over = calm || !target?.isConnected ? null : target
      const label = over?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor
      if (label) {
        el.toggleAttribute('data-left', mouse.x > window.innerWidth - 110)
        if (!shown) at = { ...mouse }
        shown = true
        if (word.current && word.current.textContent !== label) word.current.textContent = label
        el.setAttribute('data-on', '')
      } else if (shown) hide()

      const lean = over?.closest<HTMLElement>('[data-tilt]') ?? null
      const pull = over?.closest<HTMLElement>('[data-magnetic]') ?? null
      if (lean !== tilted) {
        clear(tilted, ['--tilt-x', '--tilt-y', '--x', '--y'])
        tilted = lean
      }
      if (pull !== pulled) {
        clear(pulled, ['--pull-x', '--pull-y'])
        pulled = pull
      }
      if (lean) {
        const b = lean.getBoundingClientRect()
        const x = (mouse.x - b.left) / b.width
        const y = (mouse.y - b.top) / b.height
        lean.style.setProperty('--x', x.toFixed(3))
        lean.style.setProperty('--y', y.toFixed(3))
        lean.style.setProperty('--tilt-x', `${((0.5 - y) * LEAN).toFixed(2)}deg`)
        lean.style.setProperty('--tilt-y', `${((x - 0.5) * LEAN).toFixed(2)}deg`)
      }
      if (pull) {
        const b = pull.getBoundingClientRect()
        pull.style.setProperty('--pull-x', `${(((mouse.x - b.left) / b.width - 0.5) * 2 * PULL).toFixed(1)}px`)
        pull.style.setProperty('--pull-y', `${(((mouse.y - b.top) / b.height - 0.5) * 2 * PULL).toFixed(1)}px`)
      }
      if (!shown) return
      at.x += (mouse.x - at.x) * 0.22
      at.y += (mouse.y - at.y) * 0.22
      el.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`
      // It rests when it has arrived.
      if (Math.abs(mouse.x - at.x) + Math.abs(mouse.y - at.y) > 0.3) ask()
    }
    const ask = () => {
      frame ||= requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mouse = { x: e.clientX, y: e.clientY }
      target = e.target as Element | null
      ask()
    }
    // What is under the pointer changes with a scroll too.
    const scroll = () => {
      if (!shown && !tilted) return
      target = document.elementFromPoint(mouse.x, mouse.y)
      ask()
    }
    const leave = () => {
      target = null
      rest()
      hide()
    }
    const press = () => el.setAttribute('data-press', '')
    const release = () => el.removeAttribute('data-press')
    const key = () => shown && hide()
    // A click often opens another page. The ring is back with the next move.
    const click = () => {
      target = null
      hide()
    }

    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('scroll', scroll, { passive: true, capture: true })
    document.addEventListener('pointerdown', press, { passive: true })
    document.addEventListener('pointerup', release, { passive: true })
    document.addEventListener('keydown', key)
    document.addEventListener('click', click)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      rest()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('scroll', scroll, { capture: true })
      document.removeEventListener('pointerdown', press)
      document.removeEventListener('pointerup', release)
      document.removeEventListener('keydown', key)
      document.removeEventListener('click', click)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={ring} aria-hidden className="rts-cursor">
      <i />
      <span ref={word} />
    </div>
  )
}
