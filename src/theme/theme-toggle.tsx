import { Button } from '@/components/ui/button'
import { MoonIcon, SunIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { useTheme } from './theme-provider'

/**
 * Switches between light and dark, with the new theme spreading in a circle from the button.
 * From "system" it goes to the opposite of what the system shows.
 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  function toggle(e: MouseEvent<HTMLButtonElement>) {
    const next = dark ? 'light' : 'dark'
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(next)
      return
    }
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    void document.startViewTransition(() => flushSync(() => setTheme(next))).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 400, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      )
    })
  }

  return (
    <Button variant="outline" size="icon" aria-label="Toggle theme" title={dark ? 'Switch to light' : 'Switch to dark'} onClick={toggle}>
      {dark ? <SunIcon className="h-[1.2rem] w-[1.2rem]" /> : <MoonIcon className="h-[1.2rem] w-[1.2rem]" />}
    </Button>
  )
}
