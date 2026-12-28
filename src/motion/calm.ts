/** The person asked their system for less movement. */
export const isCalm = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs `change` while the new look spreads in a circle from `from`. Without support, or in calm, it just runs it. */
export function revealFrom(from: Element, change: () => void) {
  if (!document.startViewTransition || isCalm()) {
    change()
    return
  }
  const { left, top, width, height } = from.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  document
    .startViewTransition(change)
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    // A second change ends the first one: that is no error.
    .catch(() => {})
}
