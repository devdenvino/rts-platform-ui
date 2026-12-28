import { Button } from '@/components/ui/button'
import { MoonIcon, SunIcon } from 'lucide-react'
import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { revealFrom } from '../motion/calm'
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
    revealFrom(e.currentTarget, () => flushSync(() => setTheme(next)))
  }

  return (
    <Button variant="outline" size="icon" aria-label="Toggle theme" title={dark ? 'Switch to light' : 'Switch to dark'} onClick={toggle}>
      {dark ? <SunIcon className="h-[1.2rem] w-[1.2rem]" /> : <MoonIcon className="h-[1.2rem] w-[1.2rem]" />}
    </Button>
  )
}
