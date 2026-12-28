# @devdenvino/rts-platform-ui

The app shell (Modern and Classic views), search palette and theme controls shared by the host and its
apps, so a fix is made once. Sign-in, navigation and API helpers are in
[`@devdenvino/rts-platform-sdk`](https://github.com/devdenvino/rts-platform-sdk).

## Use

```sh
pnpm add @devdenvino/rts-platform-ui @devdenvino/rts-platform-sdk
```

Import the styles after Tailwind (they tell it to scan the package). The app provides the colour
variables.

```css
@import '@devdenvino/rts-platform-ui/styles.css';
```

`AppShell` goes inside the sign-in provider, `NavProvider` and `ThemeProvider`. An app that wants the
search box registers its search with `useRecordSearch`.

## Themes of three colours

`ThemeProvider` puts `data-color-scheme` on `<html>`. Fourteen themes come with the package (`PALETTES`): each is a base, a
support and a third colour, in light and in dark, with a picture. Six are drawn in code. Eight are rendered (`rendered`), and also
set how round the corners are. Besides the usual variables they set:

| Class | For |
|---|---|
| `bg-spark text-spark-foreground` | what is new or active, about a tenth of the page |
| `text-spark-ink` | words and icons in the third colour: dark or light enough to be read |
| `text-support` | the second colour, on `bg-accent` |
| `bg-deep text-deep-foreground` | stages and drawings, dark in both modes |

The colours are in `src/theme/palettes.ts`. `pnpm themes` writes `themes.css` from them and fails when a text would be hard
to read. The rules start with `html.light[...]`, so a host's theme also reaches the apps it embeds. An embedded app without a
stored choice follows what is on the page.

The pictures are in `art/`, by `scripts/art/render.py`, and `art.css` points to them. Import `art.css` in the entry of a page
(`main.tsx`), not in what a host loads: the host has it already, and each picture would be fetched twice.

A filled `Button` or `Badge` has the third colour, so use one on a page: for what most people come to do. `Stage` opens a page
with what matters most, beside the picture of the theme. `PageArt` is that picture alone, and `ThemeArt` the one of any theme.

## Movement

Put an attribute on an element. `AppShell` does the rest, also for embedded apps, and leaves it out for people who asked
their system for less movement.

| Attribute | Effect |
|---|---|
| `data-cursor="Open"` | a ring with the word follows the mouse, beside the normal pointer * |
| `data-tilt`, with `data-tilt-surface` inside | the surface leans towards the mouse * |
| `data-magnetic` | a small control comes a few pixels closer * |
| `data-page-motion` | page changes within the app are shown too, not only those between apps |
| `data-parallax`, `--depth` | moves slower than the page |
| `data-reveal`, `data-enter` | children come to rest as they scroll in, or one after another |

\* Off until someone turns on **Cursor effects** beside the themes (`PointerEffectsSwitch`, or `pointerEffects` from `useTheme()`).
Then `<html>` has `data-pointer-effects`.

A person chooses how one page becomes the next: Soft fade, Slide, Depth, Sweep, Spotlight or None (`pageTransition` from
`useTheme()`). `AppShell` sets it on the router (`host` for one that shows several apps), unless the router has page changes of its own. `CopyButton`, `Loader` and
`revealFrom` are exported too.

## Release

Set the version in `package.json`, then push the matching tag, e.g. `v0.1.0`.
