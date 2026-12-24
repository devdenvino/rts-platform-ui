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

## Release

Set the version in `package.json`, then push the matching tag, e.g. `v0.1.0`.
