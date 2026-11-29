import { Barlow_Condensed, Fraunces, Manrope, Nunito, Playfair_Display } from 'next/font/google'

/**
 * The sample brands' own fonts, so the hero's "what Batkle read" row is set in the font it names. Only Halden's
 * (the brand shown first) is preloaded; the hero fetches each other one with that brand's posts (preload/ready in
 * HeroPosts). next/font needs each call assigned to a const in module scope, with literal options.
 */
const manrope = Manrope({ subsets: ['latin'], weight: ['400', '600'], display: 'swap' })
const barlowCondensed = Barlow_Condensed({ subsets: ['latin'], weight: ['400', '600'], display: 'swap', preload: false })
const playfairDisplay = Playfair_Display({ subsets: ['latin'], weight: ['400', '600'], display: 'swap', preload: false })
const nunito = Nunito({ subsets: ['latin'], weight: ['400', '600'], display: 'swap', preload: false })
const fraunces = Fraunces({ subsets: ['latin'], weight: ['400', '600'], display: 'swap', preload: false })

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
