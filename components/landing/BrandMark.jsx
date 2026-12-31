import { cn } from './brand'

// Sample brands whose square mark has no tile of its own (Cedar Ridge's roof C), so it has a version for dark grounds:
// public/landing/brands/<key>-mark-dark.svg.
const DARK_MARKS = new Set(['construction'])

export const markSrc = (key, onDark = false) => `/landing/brands/${key}-mark${onDark && DARK_MARKS.has(key) ? '-dark' : ''}.svg`

/**
 * A sample brand's square mark, in the version its ground needs.
 * ground: 'light' or 'dark' (fixed); 'auto' (follows the theme: light ground in light mode, dark in dark mode);
 * 'inverse' (the other way round, like the selected chip: ink in light mode, light in dark mode).
 */
export default function BrandMark({ brandKey, ground = 'light', className = '', ...props }) {
  if (!DARK_MARKS.has(brandKey) || ground === 'light' || ground === 'dark') {
    return <img src={markSrc(brandKey, ground === 'dark')} alt="" className={className} {...props} />
  }
  const darkInLight = ground === 'inverse'
  return (
    <>
      <img src={markSrc(brandKey, darkInLight)} alt="" className={cn(className, 'dark:hidden')} {...props} />
      <img src={markSrc(brandKey, !darkInLight)} alt="" className={cn(className, 'hidden dark:block')} {...props} />
    </>
  )
}
