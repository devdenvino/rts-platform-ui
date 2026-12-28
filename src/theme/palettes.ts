/** A theme made of three colours: about 60% base, 30% support and 10% spark. */
export interface Palette {
  /** The value of `data-color-scheme`. */
  id: string
  label: string
  /** The three colours in words. */
  about: string
  base: string
  support: string
  /** Its picture is rendered: art/<id>.webp, by scripts/art/render.py. The others are drawn in code. */
  rendered?: boolean
  /** How round the corners are, in rem. */
  radius?: number
  /** The third colour: what is active, what is new, what to press. */
  spark: string
}

/** `pnpm themes` writes themes.css and art.css from these, and fails when a text in one of them would be hard to read. */
export const PALETTES: Palette[] = [
  { id: 'hoop', label: 'Hoop', about: 'Satin rings in bottle green, petal and tangerine', base: '#0F3B2B', support: '#F5DAE7', spark: '#FF6420', rendered: true, radius: 1 },
  { id: 'dune', label: 'Dune', about: 'Sand in petrol, straw and violet', base: '#0C3A41', support: '#EADFAE', spark: '#7347FF', rendered: true, radius: 0.5 },
  { id: 'agate', label: 'Agate', about: 'Polished stone in graphite, pearl and vermilion', base: '#1A1D23', support: '#DDE2E6', spark: '#EE3A1B', rendered: true, radius: 0.25 },
  { id: 'canyon', label: 'Canyon', about: 'Cut paper in wine, sand and turquoise', base: '#40141F', support: '#F2D3B3', spark: '#12C4B4', rendered: true, radius: 0.75 },
  { id: 'silk', label: 'Silk', about: 'Satin in indigo, lilac and coral', base: '#251A52', support: '#DACFF7', spark: '#FF5B4C', rendered: true, radius: 0.875 },
  { id: 'fan', label: 'Fan', about: 'Folded paper in ultramarine, foam and rose', base: '#15246B', support: '#CFF0E3', spark: '#FF6A92', rendered: true, radius: 0.5 },
  { id: 'reed', label: 'Reed', about: 'Fluted glass in cocoa, ice and saffron', base: '#3A2029', support: '#C6DDEC', spark: '#FFAE00', rendered: true, radius: 0.375 },
  { id: 'pebble', label: 'Pebble', about: 'Glazed beads in moss, blush and sky', base: '#2C3018', support: '#F6CDD5', spark: '#2FB0FF', rendered: true, radius: 1.125 },
  { id: 'gallery', label: 'Gallery', about: 'Paper, ink and cobalt', base: '#F2F0EB', support: '#141414', spark: '#2B4BFF' },
  { id: 'bloom', label: 'Bloom', about: 'Charcoal, bone and magenta', base: '#17161C', support: '#EFEAE2', spark: '#FF2E7E' },
  { id: 'poolside', label: 'Poolside', about: 'Navy, mist and orange', base: '#0E2233', support: '#DCEBF2', spark: '#FF7A29' },
  { id: 'matcha', label: 'Matcha', about: 'Forest, sage and yellow', base: '#16302B', support: '#C9DAC4', spark: '#FFD34D' },
  { id: 'sunset', label: 'Sunset', about: 'Plum, peach and lime', base: '#2E1A3E', support: '#FFC9B0', spark: '#C8F031' },
  { id: 'signal', label: 'Signal', about: 'Midnight, silver and mint', base: '#0A0F1E', support: '#C9D2E0', spark: '#21E6C1' },
]

export const isRendered = (id: string) => PALETTES.some((p) => p.id === id && p.rendered)
