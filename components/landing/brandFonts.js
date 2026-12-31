import localFont from 'next/font/local'
import './brandFonts.css'

/**
 * The sample brands' own fonts, so the hero's "what Batkle read" row is set in the font it names. Only Halden's
 * (the brand shown first) is preloaded; the hero fetches each other one with that brand's posts (preload/ready in
 * HeroPosts). next/font needs each call assigned to a const in module scope, with literal options.
 *
 * The files are Google Fonts' own (the Latin character set, which covers the samples' English, French, Spanish and
 * Portuguese), kept in assets/fonts: fetching them from Google during the build made some Vercel builds fail. Each
 * family keeps its real name, and brandFonts.css sizes its backup font to it, as next/font/google did.
 */
const manrope = localFont({ src: '../../assets/fonts/manrope-latin.woff2', weight: '200 800', style: 'normal', display: 'swap', adjustFontFallback: false, fallback: ["'Manrope Fallback'"], declarations: [{ prop: 'font-family', value: "'Manrope'" }] })
const barlowCondensed = localFont({
  src: [
    { path: '../../assets/fonts/barlow-condensed-400-latin.woff2', weight: '400', style: 'normal' },
    { path: '../../assets/fonts/barlow-condensed-600-latin.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap', preload: false, adjustFontFallback: false, fallback: ["'Barlow Condensed Fallback'"], declarations: [{ prop: 'font-family', value: "'Barlow Condensed'" }],
})
const playfairDisplay = localFont({ src: '../../assets/fonts/playfair-display-latin.woff2', weight: '400 900', style: 'normal', display: 'swap', preload: false, adjustFontFallback: false, fallback: ["'Playfair Display Fallback'"], declarations: [{ prop: 'font-family', value: "'Playfair Display'" }] })
const nunito = localFont({ src: '../../assets/fonts/nunito-latin.woff2', weight: '200 1000', style: 'normal', display: 'swap', preload: false, adjustFontFallback: false, fallback: ["'Nunito Fallback'"], declarations: [{ prop: 'font-family', value: "'Nunito'" }] })
const fraunces = localFont({ src: '../../assets/fonts/fraunces-latin.woff2', weight: '100 900', style: 'normal', display: 'swap', preload: false, adjustFontFallback: false, fallback: ["'Fraunces Fallback'"], declarations: [{ prop: 'font-family', value: "'Fraunces'" }] })

export const BRAND_FONTS = {
  Manrope: manrope,
  'Barlow Condensed': barlowCondensed,
  'Playfair Display': playfairDisplay,
  Nunito: nunito,
  Fraunces: fraunces,
}

/** Fetches a brand's font in both weights the row uses; resolves either way. */
export function loadBrandFont(name) {
  const family = BRAND_FONTS[name]?.style.fontFamily
  if (!family || typeof document === 'undefined' || !document.fonts) return Promise.resolve()
  return Promise.all(['400', '600'].map(weight => document.fonts.load(`${weight} 13px ${family}`))).catch(() => {})
}
