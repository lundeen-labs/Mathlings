# Fonts (self-hosted)

Drop the **Atkinson Hyperlegible** regular weight here as:

```
a11y/fonts/atkinson-regular.woff2
```

## Why self-hosted

The COPPA-clean stance forbids third-party requests (no Google Fonts CDN, no
external analytics). The font must be served from our own origin. The
`@font-face` rule in `src/index.css` references `/a11y/fonts/atkinson-regular.woff2`
with `font-display: swap`, so until the file is present the UI renders in the
`system-ui` fallback (declared in `--font-sans`) and swaps in once the woff2 is
added — no layout break either way.

## Source & license

- Atkinson Hyperlegible is published by the Braille Institute.
- Licensed under the **SIL Open Font License (OFL) 1.1** — free to bundle and
  self-host. Keep the original license file alongside the font when shipping.
- Get the woff2: https://www.brailleinstitute.org/freefont/ or the Google Fonts
  GitHub mirror (download the binary, do NOT hotlink the CDN).

No binary font is committed here by design — it is added during asset setup (license kept tracked in `OFL.txt`).

## Bold

`atkinson-bold.woff2` is the 700 weight, Latin subset, taken from the
`@fontsource/atkinson-hyperlegible` 5.3.0 npm package (same OFL licence as above).
Headings and buttons ask for weight 900; the browser uses this face instead of
synthesising a fake bold from the regular.
