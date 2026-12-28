// Writes themes.css from src/theme/palettes.ts and checks every pair of text and surface.
//   node scripts/themes.mjs          write
//   node scripts/themes.mjs --check  fail when themes.css is not what the palettes give
// Node 22.18 or newer reads the .ts file directly.
import { readFileSync, writeFileSync } from 'node:fs'
import { PALETTES } from '../src/theme/palettes.ts'

const OUT = new URL('../themes.css', import.meta.url)
const ART = new URL('../art.css', import.meta.url)
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

function toOklch(hex) {
  const [r, g, b] = parse(hex).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI]
}
function rgb([L, C, H]) {
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
/** The nearest colour a screen can show: the chroma goes down, the hue and the lightness stay. */
function hex([L, C, H]) {
  let c = C
  while (c > 0 && rgb([L, c, H]).some((v) => v < -0.0005 || v > 1.0005)) c -= 0.002
  return '#' + rgb([L, Math.max(c, 0), H]).map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('')
}
const lum = (h) => { const [r, g, b] = parse(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
/** `share` of a over b, as the browser draws bg-primary/80. */
const over = (a, b, share) => '#' + parse(a).map((v, i) => Math.round((v * share + parse(b)[i] * (1 - share)) * 255).toString(16).padStart(2, '0')).join('')
/** Moves the lightness of a colour until it can be read on all of the surfaces. */
function readable(colour, surfaces, wanted, dir) {
  let [L, C, H] = colour
  while (surfaces.some((s) => contrast(hex([L, C, H]), s) < wanted) && L > 0.02 && L < 0.99) L += 0.005 * dir
  return [L, C, H]
}
/** The same for a fill: the text on it has to be readable while it is hovered too. */
function fill(colour, text, card, dir) {
  let [L, C, H] = colour
  while (contrast(text, over(hex([L, C, H]), card, 0.8)) < 4.55 && L > 0.02 && L < 0.99) L += 0.005 * dir
  return hex([L, C, H])
}
/** The third colour under the pointer: a step away from its text, so that it is never harder to read. */
const pressedOn = ([L, C, H], text) => hex([lum(text) > 0.5 ? L - 0.06 : L > 0.88 ? L - 0.05 : L + 0.05, C, H])
const best = (on, choices) => choices.sort((a, b) => contrast(b, on) - contrast(a, on))[0]

function tokens(p) {
  const [one, two] = [toOklch(p.base), toOklch(p.support)].sort((a, b) => a[0] - b[0])
  const spark = toOklch(p.spark)
  const deep = [Math.min(one[0], 0.29), one[1], one[2]]
  const pale = two
  const tint = Math.min(pale[1], 0.045)
  const onSpark = best(p.spark, [hex([Math.min(deep[0], 0.2), deep[1], deep[2]]), '#ffffff'])

  const light = {}
  light.background = hex([p.rendered ? 0.966 : 0.972, tint * (p.rendered ? 0.3 : 0.42), pale[2]])
  light.card = hex([0.995, tint * 0.1, pale[2]])
  light.popover = light.card
  light.muted = hex([p.rendered ? 0.932 : 0.942, tint * (p.rendered ? 0.5 : 0.62), pale[2]])
  light.accent = hex([p.rendered ? 0.912 : 0.925, tint * (p.rendered ? 1 : 0.85), pale[2]])
  light.secondary = light.muted
  // Tabs that are not chosen are text-foreground/60, so the ink goes as dark as that needs.
  const ink = [Math.min(deep[0], 0.21), deep[1], deep[2]]
  while (contrast(over(hex(ink), light.muted, 0.6), light.muted) < 4.55 && ink[0] > 0.05) ink[0] -= 0.005
  light.foreground = hex(ink)
  light['muted-foreground'] = hex(readable([0.52, Math.min(Math.max(deep[1], 0.012), 0.045), deep[2]], [light.background, light.card, light.accent], 4.6, -1))
  // The spark is the colour to press where it can carry a text, else the deep colour is.
  const pressed = readable(spark, [light.background, light.accent], 4.7, -1)
  const bright = spark[0] - pressed[0] > 0.12
  light.primary = bright ? hex(deep) : fill(pressed, '#ffffff', light.card, -1)
  light['primary-foreground'] = bright ? hex([0.98, tint * 0.3, pale[2]]) : '#ffffff'
  light.spark = p.spark
  light['spark-foreground'] = onSpark
  light['spark-ink'] = hex(pressed)
  light.border = hex([0.885, tint * 0.7, pale[2]])
  light.input = hex([0.835, tint * 0.8, pale[2]])
  light.ring = light['spark-ink']
  light.destructive = p.rendered ? '#b91c1c' : '#c81e1e'
  light['chart-1'] = light['spark-ink']
  light['chart-2'] = hex([Math.max(deep[0], 0.3), Math.max(deep[1], 0.03), deep[2]])
  light['chart-3'] = hex([0.6, Math.min(Math.max(deep[1], 0.04), 0.09), deep[2]])
  light['chart-4'] = hex([0.72, spark[1] * 0.6, spark[2]])
  light['chart-5'] = hex([0.8, Math.max(tint, 0.03), pale[2]])
  const rail = [Math.min(deep[0], 0.27), deep[1], deep[2]]
  const railInk = hex([0.95, tint * 0.5, pale[2]])

  const dark = {}
  const floor = [Math.min(Math.max(deep[0] - 0.04, 0.17), 0.215), deep[1] * 0.85, deep[2]]
  const up = (by) => hex([floor[0] + by, floor[1], floor[2]])
  dark.background = up(0)
  dark.card = up(0.035)
  dark.popover = up(0.05)
  dark.muted = up(0.07)
  dark.secondary = up(0.08)
  dark.accent = up(0.095)
  dark.foreground = hex([0.955, tint * 0.4, pale[2]])
  dark['muted-foreground'] = hex(readable([0.7, tint * 0.6, pale[2]], [dark.background, dark.card, dark.accent], 5.7, 1))
  const lit = readable(spark, [dark.background, dark.accent], 4.7, 1)
  dark['primary-foreground'] = hex([0.16, deep[1] * 0.7, deep[2]])
  dark.primary = fill(lit, dark['primary-foreground'], dark.card, 1)
  dark.spark = p.spark
  dark['spark-foreground'] = onSpark
  dark['spark-ink'] = hex(lit)
  dark.border = up(0.13)
  dark.input = up(0.18)
  dark.ring = dark.primary
  dark.destructive = '#ff7b7b'
  dark['chart-1'] = dark.primary
  dark['chart-2'] = hex([0.88, tint, pale[2]])
  dark['chart-3'] = hex([0.66, Math.min(Math.max(deep[1], 0.04), 0.09), deep[2]])
  dark['chart-4'] = hex([0.55, spark[1] * 0.7, spark[2]])
  dark['chart-5'] = hex([0.5, Math.max(deep[1], 0.03), deep[2]])

  for (const [mode, ground, lift] of [[light, hex(rail), 0.085], [dark, hex([floor[0] - 0.025, floor[1], floor[2]]), 0.085]]) {
    const g = toOklch(ground)
    const inkOnRail = readable(spark, [ground, hex([g[0] + lift, g[1], g[2]])], 4.6, 1)
    mode.sidebar = ground
    // The darkest of the theme in both modes, for stages and drawings.
    mode.deep = ground
    mode['deep-foreground'] = railInk
    // The second colour, where it can be seen: the dark one on a light page, the pale one on a dark page.
    mode.support = mode === light ? ground : hex([Math.min(pale[0], 0.88), pale[1], pale[2]])
    mode['spark-hover'] = pressedOn(spark, onSpark)
    mode['sidebar-foreground'] = railInk
    mode['sidebar-primary'] = p.spark
    mode['sidebar-primary-foreground'] = onSpark
    mode['sidebar-accent'] = hex([g[0] + lift, g[1], g[2]])
    mode['sidebar-accent-foreground'] = '#ffffff'
    mode['sidebar-border'] = hex([g[0] + lift, g[1], g[2]])
    mode['sidebar-ring'] = hex(inkOnRail)
  }
  if (p.radius) light.radius = dark.radius = `${p.radius}rem`
  for (const mode of [light, dark]) for (const t of ['card', 'popover', 'secondary', 'accent']) mode[t + '-foreground'] = mode.foreground
  return { light, dark }
}

const SURFACES = ['background', 'card', 'popover', 'muted', 'accent']
let worst = 99
const bad = []
function check(id, mode, t) {
  const pairs = [
    ...SURFACES.flatMap((s) => [['foreground', s, 7], ['muted-foreground', s, 4.5], ['primary', s, 4.5], ['spark-ink', s, 4.5], ['destructive', s, 4.5], ['ring', s, 3]]),
    ['primary-foreground', 'primary', 4.5],
    ['spark-foreground', 'spark', 4.5], ['spark-foreground', 'spark-hover', 4.5],
    ['support', 'accent', 7], ['foreground', 'accent', 7],
    ['sidebar-foreground', 'sidebar', 7], ['deep-foreground', 'deep', 7],
    ['sidebar-accent-foreground', 'sidebar-accent', 7],
    ['sidebar-primary-foreground', 'sidebar-primary', 4.5],
    ['sidebar-ring', 'sidebar', 4.5],
    ['sidebar-ring', 'sidebar-accent', 4.5],
    ['chart-1', 'card', 3], ['chart-2', 'card', 3], ['chart-3', 'card', 3],
  ]
  const hover = over(t.primary, t.card, 0.8)
  const all = pairs.map(([a, b, want]) => [`${a} on ${b}`, contrast(t[a], t[b]), want])
  all.push(['primary-foreground on primary/80', contrast(t['primary-foreground'], hover), 4.5])
  if (mode === 'light') all.push(['foreground/60 on muted', contrast(over(t.foreground, t.muted, 0.6), t.muted), 4.5])
  for (const [what, got, want] of all) {
    worst = Math.min(worst, got / want)
    if (got < want) bad.push(`${id} ${mode}: ${what} is ${got.toFixed(2)}, needs ${want}`)
  }
}

// The pictures of the rendered themes. Only a page's own entry loads this file, never an app inside a host: they would be fetched twice.
let art = '/* Written by scripts/themes.mjs. */\n'
for (const { id } of PALETTES.filter((p) => p.rendered)) {
  art += `html[data-color-scheme='${id}'],\nhtml [data-art='${id}'] {\n  --art: url('./art/${id}.webp');\n  --art-small: url('./art/${id}-small.webp');\n}\n`
}

let css = '/* Written by scripts/themes.mjs from src/theme/palettes.ts. Change it there. */\n'
for (const p of PALETTES) {
  const t = tokens(p)
  for (const mode of ['light', 'dark']) {
    check(p.id, mode, t[mode])
    // `html` in front: these win over an app's own `:root` and `.dark`, wherever its sheet is on the page.
    css += `\nhtml.${mode}[data-color-scheme='${p.id}'] {\n  color-scheme: ${mode};\n${Object.entries(t[mode]).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`
  }
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== css || readFileSync(ART, 'utf8') !== art) { console.error('themes.css is out of date: run pnpm themes'); process.exit(1) }
} else {
  writeFileSync(OUT, css)
  writeFileSync(ART, art)
}
console.log(`themes ok (${PALETTES.length} themes, light and dark; the tightest pair has ${((worst - 1) * 100).toFixed(0)}% to spare)`)
