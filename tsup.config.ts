import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  // The app supplies these. A second copy of the SDK or the router would lose their React context.
  external: ['react', 'react-dom', '@tanstack/react-router', '@devdenvino/rts-platform-sdk', 'radix-ui', 'cmdk', 'lucide-react', 'clsx', 'tailwind-merge', 'class-variance-authority'],
})
