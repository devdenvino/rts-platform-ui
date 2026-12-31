import { defineConfig } from 'tsup'

export default defineConfig({
  // Every source file is an entry, so each stays a separate file: an app's bundler can then load the
  // shell lazily, apart from the theme and brand parts. One bundled file cannot be split.
  entry: ['src/**/*.{ts,tsx}'],
  splitting: true,
  format: ['esm'],
  dts: { entry: ['src/index.ts', 'src/status/index.ts', 'src/page/index.ts', 'src/sheet/index.tsx'] },
  clean: true,
  // The app supplies these. A second copy of the SDK or the router would lose their React context.
  external: ['react', 'react-dom', '@tanstack/react-router', '@devdenvino/rts-platform-sdk', 'radix-ui', 'cmdk', 'lucide-react', 'clsx', 'tailwind-merge', 'class-variance-authority', 'motion', '@devdenvino/ledgerline'],
})
