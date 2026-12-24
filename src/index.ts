// The shell every app shares, so a fix is made once.
export { AppBrand } from './app-shell/app-brand'
export { AppShell, type AppShellProps } from './app-shell/app-shell'
export type { ShellApp } from './app-shell/app-switcher'
export { useRecordSearch, type RecordSearch, type SearchResult } from './app-shell/record-search'
export { ColorSchemeButton } from './theme/color-scheme-picker'
export { ThemeProvider, useTheme, type ColorScheme, type Theme } from './theme/theme-provider'
export { ThemeToggle } from './theme/theme-toggle'
