'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'
import { batkleFonts } from '@/lib/batkleFonts'
import BrandMark from './BrandMark'
import Flag, { flagOf } from './Flag'
import { cn } from './brand'
import { BRAND_FONTS, loadBrandFont } from './brandFonts'

/**
 * The hero's picture: three posts Batkle made from a sample business's website, hanging from a wire by yellow clips,
 * each a different post (its own headline, image and design). Under them: the sample websites to try (the one showing
 * carries the countdown to the next), and what Batkle took from it: language, font and colours. A new business's
 * posts unroll down from their clips; a click opens a post large; swiping moves on. Real renders from Batkle's design
 * engine (public/landing/posts, public/landing/hero).
 */
const BRANDS = [
  {
    key: 'fintech', name: 'Halden', domain: 'halden.co.uk', locale: 'en-GB', language: 'English (UK)', font: 'Manrope', colors: ['#3B5BFF', '#0E1433', '#EEF1FF'],
    posts: [
      { src: 'b', design: 'Cinematic Double-Exposure', headline: 'Never chase an invoice again.' },
      { src: 'demo-fintech-en', design: 'Industrial Backdrop Type', headline: 'Pay every supplier in one click.' },
      { src: 'c', design: 'Soft Mint Statement', headline: 'Paid. Not pending.' },
    ],
  },
  {
    key: 'construction', name: 'Cedar Ridge Builders', domain: 'cedarridgebuilders.com', locale: 'en-US', language: 'English (US)', font: 'Barlow Condensed', colors: ['#1D5C7A', '#14212B', '#EEF1F2'],
    posts: [
      { src: 'b', design: 'Cinematic Double-Exposure', headline: 'A 1960s ranch, rebuilt in six months.' },
      { src: 'demo-construction-en', design: 'Bold Statement Over Dark Photo', headline: 'Every project starts with a solid base.' },
      { src: 'c', design: 'Soft Mint Statement', headline: 'Free site visits every Friday.' },
    ],
  },
  {
    key: 'bakery', name: 'Le Fournil', domain: 'lefournil-lyon.fr', locale: 'fr-FR', language: 'French', font: 'Playfair Display', colors: ['#B4612A', '#2A1A10', '#F6EDE1'],
    posts: [
      { src: 'b', design: 'Industrial Backdrop Type', headline: 'Le levain du samedi.' },
      { src: 'demo-bakery-fr', design: 'Cinematic Double-Exposure', headline: 'Tout juste sorti du four.' },
      { src: 'c', design: 'Soft Mint Statement', headline: 'Ouvert tous les jours dès 7 heures.' },
    ],
  },
  {
    key: 'cleaning', name: 'Casa Clara', domain: 'casaclara.pt', locale: 'pt-PT', language: 'Portuguese (Portugal)', font: 'Nunito', colors: ['#1F7A5A', '#F5F1E8', '#FFD84D'],
    posts: [
      { src: 'b', design: 'Industrial Backdrop Type', headline: 'Cozinha a brilhar em duas horas.' },
      { src: 'demo-cleaning-pt', design: 'Cinematic Double-Exposure', headline: 'Casa limpa, cabeça leve.' },
      { src: 'c', design: 'Soft Mint Statement', headline: 'Marque a sua limpeza em dois minutos.' },
    ],
  },
  {
    key: 'studio', name: 'Estudio Mandarina', domain: 'estudiomandarina.es', locale: 'es-ES', language: 'Spanish (Spain)', font: 'Fraunces', colors: ['#E4572E', '#14131A', '#FBEDE4'],
    posts: [
      { src: 'b', design: 'Cinematic Double-Exposure', headline: 'Tu marca empieza en papel.' },
      { src: 'demo-studio-es', design: 'Deep Forest Statement', headline: 'Las buenas marcas se notan.' },
      { src: 'c', design: 'Soft Mint Statement', headline: 'Una marca clara, en una sola página.' },
    ],
  },
]
const N = BRANDS.length
// The brand's main post comes from public/landing/posts; its other two from public/landing/hero (480 px, and -lg for
// the large view).
const small = (b, i) => (b.posts[i].src.startsWith('demo-') ? `/landing/posts/${b.posts[i].src}.webp` : `/landing/hero/${b.key}-${b.posts[i].src}.webp`)
const large = (b, i) => (b.posts[i].src.startsWith('demo-') ? `/landing/posts/${b.posts[i].src}.webp` : `/landing/hero/${b.key}-${b.posts[i].src}-lg.webp`)

// Where each post hangs: its left edge and width (shares of the wire) and its string's length. The main post is in the
// middle, larger and lower. Together they use the whole wire.
const HANG = [
  { left: '0%', width: '32%', string: 24, sway: '5.8s', delay: '-1.2s' },
  { left: '33.5%', width: '40%', string: 40, sway: '6.6s', delay: '-3.4s' },
  { left: '75%', width: '25%', string: 62, sway: '5.2s', delay: '-0.6s' },
]
const CYCLE_MS = 6500
// Changing business: each post dissolves into the next over FADE_MS, the left one first, STAGGER_MS apart.
const FADE_MS = 850
const STAGGER_MS = 110
const SWAP_MS = 2 * STAGGER_MS + FADE_MS
const SWIPE_PX = 40

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg'
const postCard = 'absolute inset-0 overflow-hidden rounded-[10px] bg-bk-alt shadow-[0_18px_30px_-16px_rgb(20_19_26/0.45)]'
const roundButton = cn('flex size-10 items-center justify-center rounded-full bg-bk-surface text-bk-fg shadow-bk-card transition-transform duration-200 active:scale-95', focusRing)

function preload(brand) {
  for (let i = 0; i < 3; i++) { const image = new Image(); image.src = small(brand, i) }
  loadBrandFont(brand.font)
}

/** Resolves once a brand's three posts and its font are in (or after a short wait), so nothing fades in half-drawn. */
function ready(brand) {
  const decoded = [0, 1, 2].map(i => { const image = new Image(); image.src = small(brand, i); return image.decode().catch(() => {}) })
  return Promise.race([Promise.all([...decoded, loadBrandFont(brand.font)]), new Promise(resolve => setTimeout(resolve, 900))])
}

/** One post, large, over the page: the business's three posts in turn, with arrows, Esc and a click outside to close. */
function Expanded({ brand, index, onIndex, onClose }) {
  const close = useRef(null)
  useEffect(() => {
    const opener = document.activeElement
    close.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = e => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex(i => (i + 1) % 3)
      if (e.key === 'ArrowLeft') onIndex(i => (i + 2) % 3)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [onClose, onIndex])
  const post = brand.posts[index]
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${brand.name}: post ${index + 1} of 3`} className={cn('bk-root fixed inset-0 z-[100] flex items-center justify-center p-4 font-bk-body text-bk-fg antialiased sm:p-8', batkleFonts)}>
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[#0C0B10]/80 backdrop-blur-sm motion-safe:animate-[bk-crossfade_0.25s_ease-out_both]" />
      <div className="relative flex w-full max-w-[640px] flex-col items-center motion-safe:animate-bk-rise">
        <div className="relative w-full max-w-[min(100%,calc(78svh*0.8))]">
          <img key={`${brand.key}-${index}`} src={large(brand, index)} alt={`Instagram post for ${brand.name}: ${post.headline}`} lang={brand.locale} width={760} height={950} className="aspect-[4/5] w-full rounded-2xl object-cover shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] motion-safe:animate-[bk-crossfade_0.3s_ease-out_both]" />
          <button type="button" aria-label="Previous post" onClick={() => onIndex(i => (i + 2) % 3)} className={cn(roundButton, 'absolute left-2 top-1/2 -translate-y-1/2 sm:-left-14')}><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Next post" onClick={() => onIndex(i => (i + 1) % 3)} className={cn(roundButton, 'absolute right-2 top-1/2 -translate-y-1/2 sm:-right-14')}><ChevronRight className="size-5" /></button>
        </div>
        <div className="mt-4 flex w-full max-w-[min(100%,calc(78svh*0.8))] items-center gap-3 text-bk-cream">
          <BrandMark brandKey={brand.key} ground="dark" width={32} height={32} className="size-8 shrink-0 rounded-lg" />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[14px] font-bold">{brand.name}</span>
            <span className="block truncate text-[12.5px] text-bk-cream/70">{post.design} design · {index + 1} of 3</span>
          </span>
          <Flag code={flagOf(brand.locale)} title={brand.language} />
        </div>
      </div>
      <button ref={close} type="button" aria-label="Close" onClick={onClose} className={cn(roundButton, 'absolute right-4 top-4 sm:right-6 sm:top-6')}><X className="size-5" /></button>
    </div>,
    document.body,
  )
}

/**
 * Moving to another business waits for its posts to decode, then dissolves each post into the next (the left one
 * first). It moves on by itself every CYCLE_MS, timed by the line under the sample site showing; it waits while a
 * large post is open or a finger is on the posts, and switches without the dissolve with reduced motion.
 */
export default function HeroPosts() {
  const root = useRef(null)
  const [showing, setShowing] = useState(0)
  const [previous, setPrevious] = useState(null)
  const [count, setCount] = useState(0)
  const [visible, setVisible] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [drag, setDrag] = useState(0)
  const [holding, setHolding] = useState(false)
  const [motion, setMotion] = useState(false)
  const busy = useRef(false)
  const pointer = useRef(null)
  const swiped = useRef(false)
  const chips = useRef(null)
  const brand = BRANDS[showing]

  // On phones the sites scroll sideways: keep the one showing in view (the row only, never the page).
  useEffect(() => {
    const row = chips.current
    const chip = row?.children[showing]
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return
    const left = chip.offsetLeft // the row is the chips' offset parent
    if (left < row.scrollLeft || left + chip.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollTo({ left: Math.max(0, left - 20), behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
  }, [showing])

  useEffect(() => setMotion(!reducedMotion()), [])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible) return
    preload(BRANDS[(showing + 1) % N])
    preload(BRANDS[(showing + N - 1) % N])
  }, [visible, showing])

  // The hero's website field suggests the sample site showing (only its placeholder: the field itself stays empty).
  useEffect(() => {
    const input = document.getElementById('bk-hero-website')
    if (input) input.placeholder = brand.domain
  }, [brand.domain])

  const go = useCallback(async (step, to) => {
    const from = showing
    const target = to ?? (from + step + N) % N
    if (busy.current || target === from) return
    busy.current = true
    await ready(BRANDS[target])
    const animate = !reducedMotion()
    setPrevious(animate ? from : null)
    setShowing(target)
    setCount(c => c + 1)
    setTimeout(() => { setPrevious(null); busy.current = false }, animate ? SWAP_MS + 60 : 50)
  }, [showing])

  const running = motion && visible && expanded === null && !holding

  const onPointerDown = e => {
    pointer.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
    swiped.current = false
    setHolding(true)
    // Released anywhere (even off the posts): the posts let go, so the carousel never stays held.
    const release = () => {
      setHolding(false)
      if (pointer.current) { pointer.current = null; setDrag(0) }
    }
    window.addEventListener('pointerup', release, { once: true })
    window.addEventListener('pointercancel', release, { once: true })
  }
  const onPointerMove = e => {
    if (!pointer.current || pointer.current.id !== e.pointerId) return
    const dx = e.clientX - pointer.current.x
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - pointer.current.y)) setDrag(Math.max(-40, Math.min(40, dx * 0.25)))
  }
  const onPointerEnd = e => {
    setHolding(false)
    if (!pointer.current || pointer.current.id !== e.pointerId) return
    const dx = e.clientX - pointer.current.x
    const dy = e.clientY - pointer.current.y
    pointer.current = null
    setDrag(0)
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true
      go(dx < 0 ? 1 : -1)
    }
  }
  const open = i => {
    if (swiped.current) { swiped.current = false; return }
    setExpanded(i)
  }

  return (
    <div ref={root} role="region" aria-roledescription="carousel" aria-label="Posts Batkle made from sample businesses' websites" className="relative w-full min-w-0">
      <p className="sr-only" aria-live="polite">{brand.name}, {brand.language}</p>

      {/* The wire, with the posts hanging from it. Tall enough for the main post (40% of the width at 4:5 is 50%) plus
          its wire, string and shadow (76 px). */}
      <div
        className="relative w-full touch-pan-y select-none pb-[calc(50%+76px)]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-2 h-[1.5px] bg-bk-fg/80" />
        <span aria-hidden="true" className="absolute left-0 top-2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bk-fg" />
        <span aria-hidden="true" className="absolute right-0 top-2 size-2.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-bk-fg" />
        <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: `translateX(${drag}px)` }}>
          {HANG.map((h, i) => (
            <div
              key={i}
              className="absolute top-2 origin-top motion-safe:animate-[bk-sway_var(--sway)_ease-in-out_var(--delay)_infinite_alternate]"
              style={{ left: h.left, width: h.width, '--sway': h.sway, '--delay': h.delay }}
            >
              <span aria-hidden="true" className="mx-auto block w-px bg-bk-fg/60" style={{ height: h.string }} />
              {/* The clip, gripping the post's top edge. */}
              <span aria-hidden="true" className="relative z-10 mx-auto -mb-2.5 block h-5 w-3 rounded-[3px] border-[1.5px] border-bk-ink bg-bk-butter shadow-[0_1px_0_rgb(0_0_0/0.15)]" />
              {/* The button is the post's steady frame (focus stays on it); the cards inside change. */}
              <button
                type="button"
                aria-label={`Expand ${brand.name}'s post ${i + 1} of 3: ${brand.posts[i].headline}`}
                onClick={() => open(i)}
                className="group relative block aspect-[4/5] w-full cursor-zoom-in rounded-[10px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bk-fg"
              >
                {previous !== null && (
                  <span key={`out-${count}`} aria-hidden="true" className={postCard}>
                    <img src={small(BRANDS[previous], i)} alt="" draggable={false} className="size-full object-cover" />
                  </span>
                )}
                <span
                  key={`${showing}-${count}`}
                  className={cn(postCard, previous !== null && 'bk-dissolve')}
                  style={previous !== null ? { animationDuration: `${FADE_MS}ms`, animationDelay: `${i * STAGGER_MS}ms` } : undefined}
                >
                  <img
                    src={small(brand, i)}
                    alt=""
                    draggable={false}
                    lang={brand.locale}
                    width={i === 1 ? 760 : 480}
                    height={i === 1 ? 950 : 600}
                    fetchPriority={i === 1 && count === 0 ? 'high' : undefined}
                    className="size-full object-cover"
                  />
                  {/* Shown on hover; on touch screens the main post always shows it, so people know they can tap. */}
                  <span aria-hidden="true" className={cn('absolute bottom-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100', i === 1 && '[@media(hover:none)]:opacity-100')}>
                    <Maximize2 className="size-3.5" />
                  </span>
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* The sample websites, and what Batkle took from the one showing. */}
      <div className="mt-5 border-t border-bk-line pt-4">
        {/* Phones get one sideways-scrolling line of sites instead of four wrapped rows. */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center" role="group" aria-label="Try a sample site">
          <span className="mr-1 text-[13px] text-bk-muted">Try a sample site</span>
          <div ref={chips} className="relative -mx-5 flex gap-2 overflow-x-auto px-5 py-0.5 [scrollbar-width:none] sm:contents [&::-webkit-scrollbar]:hidden">
          {BRANDS.map((b, i) => {
            const on = i === showing
            return (
              <button
                key={b.key}
                type="button"
                aria-pressed={on}
                onClick={() => go(0, i)}
                className={cn(
                  'relative inline-flex h-8 shrink-0 items-center gap-2 overflow-hidden rounded-full border pl-1.5 pr-2 text-[12.5px] font-semibold transition-colors',
                  on ? 'border-bk-ink bg-bk-ink text-white dark:border-bk-fg dark:bg-bk-fg dark:text-bk-bg' : 'border-bk-field bg-bk-surface text-bk-fg hover:border-bk-fg/50',
                  focusRing,
                )}
              >
                {/* The selected chip is ink in light mode and light in dark mode; the others the other way round. */}
                <BrandMark brandKey={b.key} ground={on ? 'inverse' : 'auto'} width={20} height={20} draggable={false} className="size-5 shrink-0" />
                {b.domain}
                <Flag code={flagOf(b.locale)} title={b.language} className="h-[11px] w-4 rounded-[2px]" />
                {on && motion && (
                  // The countdown to the next sample site. A move restarts it.
                  <span
                    key={count}
                    aria-hidden="true"
                    onAnimationEnd={() => go(1)}
                    className="absolute inset-x-0 bottom-0 h-[2.5px] origin-left bg-bk-butter"
                    style={{ animation: `bk-fill ${CYCLE_MS}ms linear both`, animationPlayState: running ? 'running' : 'paused' }}
                  />
                )}
              </button>
            )
          })}
          </div>
        </div>
        {/* Set in the brand's own font, so the row shows what it names. */}
        <dl key={brand.key} className={cn('mt-3.5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] motion-safe:animate-[bk-crossfade_0.5s_ease-out_both]', BRAND_FONTS[brand.font]?.className)}>
          <div className="flex items-center gap-2">
            <dt className="text-bk-muted">Language</dt>
            <dd className="flex items-center gap-1.5 font-semibold"><Flag code={flagOf(brand.locale)} className="h-[11px] w-4 rounded-[2px]" />{brand.language}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="text-bk-muted">Font</dt>
            <dd className="font-semibold">{brand.font}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="text-bk-muted">Colors</dt>
            <dd className="flex gap-1">
              {brand.colors.map(color => <span key={color} className="size-4 rounded-[3px] ring-1 ring-inset ring-black/15 dark:ring-white/25" style={{ backgroundColor: color }} />)}
            </dd>
          </div>
        </dl>
      </div>

      {expanded !== null && <Expanded brand={brand} index={expanded} onIndex={setExpanded} onClose={() => setExpanded(null)} />}
    </div>
  )
}
