'use client'
import { useEffect, useState } from 'react'
import { AlignLeft, ArrowRight, Hexagon, Image as ImageIcon, Type } from 'lucide-react'
import { cn } from './brand'

// Real output for the Features cards (public/landing/features): renders from Batkle's design engine, the app's sample
// AI cutout, and the developer API's own example post.

const thumb = 'block aspect-[4/5] w-full rounded-lg object-cover shadow-bk-card'
const caption = 'mt-2 text-[12.5px] font-semibold text-bk-muted'

/** One post in two languages: Estudio Mandarina's, in Spanish (its own) and in English. */
export function LanguagePair() {
  return (
    <div className="mt-5 grid max-w-[340px] grid-cols-2 gap-3">
      <figure className="min-w-0">
        <img src="/landing/features/language-es.webp" alt="Estudio Mandarina post in Spanish: Las buenas marcas se notan." lang="es-ES" width={240} height={300} loading="lazy" decoding="async" className={thumb} />
        <figcaption className={caption}>Español</figcaption>
      </figure>
      <figure className="min-w-0">
        <img src="/landing/features/language-en.webp" alt="The same post in English: Good brands stand out." width={240} height={300} loading="lazy" decoding="async" className={thumb} />
        <figcaption className={caption}>English</figcaption>
      </figure>
    </div>
  )
}

// Where each layer sits on Le Fournil's post (share of the 1080 × 1350 canvas, measured on the render).
const EDITOR_POST = '/landing/hero/bakery-b.webp'
const LAYERS = [
  { label: 'Headline', Icon: Type, box: { left: '15.5%', top: '40%', width: '69%', height: '33%' } },
  { label: 'Body text', Icon: AlignLeft, box: { left: '15%', top: '86.5%', width: '70%', height: '6%' } },
  { label: 'Logo', Icon: Hexagon, box: { left: '74%', top: '5.8%', width: '19.5%', height: '5.2%' } },
  { label: 'Photo', Icon: ImageIcon, box: { left: '1.5%', top: '1.2%', width: '97%', height: '97.6%' } },
]

/** The editor's selection moving through a post's layers: every one stays editable. Still with reduced motion. */
export function EditorMock() {
  const [active, setActive] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setActive(a => (a + 1) % LAYERS.length), 1800)
    return () => clearInterval(id)
  }, [])
  return (
    <div aria-hidden="true" className="mt-5 flex items-center gap-4">
      <div className="relative w-[44%] max-w-[160px] shrink-0">
        <img src={EDITOR_POST} alt="" width={480} height={600} loading="lazy" decoding="async" className={thumb} />
        <span
          className="pointer-events-none absolute rounded-[3px] border-2 border-bk-butter transition-[left,top,width,height] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
          style={LAYERS[active].box}
        >
          {['-left-[5px] -top-[5px]', '-right-[5px] -top-[5px]', '-bottom-[5px] -left-[5px]', '-bottom-[5px] -right-[5px]'].map(pos => (
            <span key={pos} className={cn('absolute size-2 rounded-[2px] border border-bk-ink bg-white', pos)} />
          ))}
        </span>
      </div>
      <ul className="min-w-0 flex-1 space-y-1 text-[13.5px]">
        {LAYERS.map(({ label, Icon }, i) => (
          <li key={label} className={cn('flex items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors duration-300', i === active ? 'bg-bk-butter font-bold text-bk-ink' : 'text-bk-fg/75')}>
            <Icon className="size-3.5 shrink-0" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** An AI cutout on its transparent background, and the post built around it. */
export function CutoutMock() {
  return (
    <div aria-hidden="true" className="mt-5 flex max-w-[400px] items-center gap-3 sm:gap-4">
      <figure className="min-w-0 flex-1">
        <div className="bk-checker flex aspect-[4/5] items-end justify-center overflow-hidden rounded-lg px-3 pb-2">
          <img src="/landing/features/cutout.webp" alt="" loading="lazy" decoding="async" className="w-[88%] drop-shadow-[0_12px_14px_rgba(20,19,26,0.22)] motion-safe:animate-[bk-float_4s_ease-in-out_infinite]" />
        </div>
        <figcaption className={caption}>AI cutout, saved to your gallery</figcaption>
      </figure>
      <ArrowRight className="size-4 shrink-0 text-bk-muted" />
      <figure className="min-w-0 flex-1">
        <img src="/landing/features/cutout-post.webp" alt="" width={300} height={375} loading="lazy" decoding="async" className={thumb} />
        <figcaption className={caption}>Placed in a post</figcaption>
      </figure>
    </div>
  )
}

const key = 'text-[#A9BCFF]'
const str = 'text-bk-butter'

/** A request to the developer API and the image it returns (the docs' own example). */
export function ApiMock() {
  return (
    // On phones the request sits above the image it returns, so no line of it is cut off.
    <div aria-hidden="true" className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
      <pre className="w-full overflow-x-auto rounded-lg [scrollbar-width:none] sm:min-w-0 sm:flex-1 bg-bk-ink p-3.5 font-mono text-[11px] leading-[1.65] text-bk-cream dark:bg-[#0C0B10] dark:ring-1 dark:ring-inset dark:ring-white/10">
        <span className="font-bold text-bk-butter">POST</span> /v1/posts{'\n'}
        {'{\n  '}<span className={key}>&quot;width&quot;</span>: 1080, <span className={key}>&quot;height&quot;</span>: 1350,{'\n  '}
        <span className={key}>&quot;nodes&quot;</span>: [{'\n    { '}<span className={key}>&quot;type&quot;</span>: <span className={str}>&quot;image&quot;</span>, <span className={key}>&quot;src&quot;</span>: <span className={str}>&quot;kitchen.jpg&quot;</span>{' },\n    { '}
        <span className={key}>&quot;type&quot;</span>: <span className={str}>&quot;text&quot;</span>, <span className={key}>&quot;text&quot;</span>: <span className={str}>&quot;Open house…&quot;</span>{' }\n  ]\n}'}
      </pre>
      <ArrowRight className="size-4 shrink-0 rotate-90 self-center text-bk-muted sm:rotate-0" />
      <img src="/landing/features/api-post.webp" alt="" width={220} height={275} loading="lazy" decoding="async" className="aspect-[4/5] w-[40%] max-w-[140px] shrink-0 self-center rounded-lg object-cover shadow-bk-card sm:w-[28%] sm:max-w-[120px]" />
    </div>
  )
}
