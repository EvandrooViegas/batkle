import { useId } from 'react'
import { cn } from './brand'

/**
 * Small country flags for the languages posts are written in, drawn as SVG: emoji flags don't show on Windows.
 * Simplified for small sizes (the US flag has 7 stripes, the Spanish and Portuguese emblems are left out or reduced).
 */
const FLAGS = {
  us: () => (
    <>
      {[0, 1, 2, 3, 4, 5, 6].map(i => <rect key={i} y={(i * 20) / 7} width="30" height={20 / 7} fill={i % 2 ? '#FFFFFF' : '#B22234'} />)}
      <rect width="13" height={(4 * 20) / 7} fill="#3C3B6E" />
      {[0, 1, 2].map(row => [0, 1, 2, 3].map(col => <circle key={`${row}-${col}`} cx={2 + col * 3} cy={2.2 + row * 3.2} r="0.65" fill="#FFFFFF" />))}
    </>
  ),
  gb: id => (
    <svg viewBox="0 0 60 30" width="30" height="20" preserveAspectRatio="xMidYMid slice">
      <clipPath id={`${id}t`}><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#FFFFFF" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  ),
  pt: () => (
    <>
      <rect width="12" height="20" fill="#046A38" />
      <rect x="12" width="18" height="20" fill="#DA291C" />
      <circle cx="12" cy="10" r="4.3" fill="none" stroke="#FFE900" strokeWidth="1.5" />
      <path d="M10.2 7.6 h3.6 v3.6 a1.8 1.8 0 0 1 -3.6 0 z" fill="#FFFFFF" stroke="#DA291C" strokeWidth="0.6" />
    </>
  ),
  es: () => (
    <>
      <rect width="30" height="20" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  fr: () => (
    <>
      <rect width="10" height="20" fill="#002654" />
      <rect x="10" width="10" height="20" fill="#FFFFFF" />
      <rect x="20" width="10" height="20" fill="#CE1126" />
    </>
  ),
  gr: () => (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => <rect key={i} y={(i * 20) / 9} width="30" height={20 / 9} fill={i % 2 ? '#FFFFFF' : '#0D5EAF'} />)}
      <rect width={(5 * 20) / 9} height={(5 * 20) / 9} fill="#0D5EAF" />
      <rect x={(2 * 20) / 9} width={20 / 9} height={(5 * 20) / 9} fill="#FFFFFF" />
      <rect y={(2 * 20) / 9} width={(5 * 20) / 9} height={20 / 9} fill="#FFFFFF" />
    </>
  ),
  ae: () => (
    <>
      <rect width="30" height={20 / 3} fill="#009739" />
      <rect y={20 / 3} width="30" height={20 / 3} fill="#FFFFFF" />
      <rect y={40 / 3} width="30" height={20 / 3} fill="#000000" />
      <rect width="7.5" height="20" fill="#EF3340" />
    </>
  ),
}

/** The flag for a post locale such as en-US, en-GB, pt-PT, es-ES, fr-FR, el-GR or ar-AE. */
export const flagOf = locale => ({ 'en-US': 'us', 'en-GB': 'gb', 'pt-PT': 'pt', 'es-ES': 'es', 'fr-FR': 'fr', 'el-GR': 'gr', 'ar-AE': 'ae' })[locale]

export default function Flag({ code, title, className = '' }) {
  const id = useId().replace(/:/g, '')
  const draw = FLAGS[code]
  if (!draw) return null
  return (
    <svg viewBox="0 0 30 20" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} className={cn('h-4 w-6 shrink-0 overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.12)]', className)}>
      {title && <title>{title}</title>}
      {draw(id)}
    </svg>
  )
}
