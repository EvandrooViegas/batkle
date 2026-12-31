import localFont from 'next/font/local'
import './batkleFonts.css'

// Batkle's two typefaces. The files are Google Fonts' own, kept in assets/fonts: fetching them from Google during the
// build made some Vercel builds fail. As Google serves them, each family is split by character set and a page
// downloads only the sets it shows: the Latin file is declared (and preloaded) here, and the Latin Extended (Polish
// and similar) and Vietnamese files join the same family in batkleFonts.css, which also sizes the backup fonts.
// The family names are set explicitly so those rules extend these faces. opsz lets the browser pick the tighter
// display cut at large sizes.
const display = localFont({
  src: '../assets/fonts/bricolage-grotesque-latin.woff2', weight: '200 800', style: 'normal', variable: '--font-bk-display', display: 'swap',
  adjustFontFallback: false, fallback: ["'Bricolage Grotesque Fallback'"],
  declarations: [
    { prop: 'font-family', value: "'Bricolage Grotesque'" },
    { prop: 'font-stretch', value: '100%' },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
})
const body = localFont({
  src: '../assets/fonts/dm-sans-latin.woff2', weight: '100 1000', style: 'normal', variable: '--font-bk-body', display: 'swap',
  adjustFontFallback: false, fallback: ["'DM Sans Fallback'"],
  declarations: [
    { prop: 'font-family', value: "'DM Sans'" },
    { prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' },
  ],
})

/** Classes that define the Batkle font variables. Add them to every Batkle root, including portaled dialogs. */
export const batkleFonts = `${display.variable} ${body.variable}`
