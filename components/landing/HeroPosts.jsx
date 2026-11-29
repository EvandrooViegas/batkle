'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown, Maximize2, X } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { BrandTile, appLayer, raisedClass } from '@/components/app/ui'
import { batkleFonts } from '@/lib/batkleFonts'
import Flag, { flagOf } from './Flag'
import { cn } from './brand'

/**
 * The hero's picture: three posts Batkle made from a business's website, in three of its designs. Under them sits the
 * app's own brand switcher (as in the sidebar), with the brand's website and its language as a flag: its menu lists the
 * sample brands, and the arrows beside it step through them. The cards also flip on their own (the line along the
 * switcher's bottom shows when) and by swiping; a click opens a post large. Real renders (public/landing/posts and
 * public/landing/hero) of sample brands.
 */
const BRANDS = [
  { key: 'construction', name: 'Cedar Ridge Builders', domain: 'cedarridgebuilders.com', lang: 'en', locale: 'en-US', language: 'American English', colors: ['#1D5C7A', '#14212B', '#EEF1F2'], headline: 'Every project starts with a solid base.', designs: ['Bold Statement Over Dark Photo', 'Soft Mint Statement', 'Cinematic Double-Exposure'] },
  { key: 'fintech', name: 'Halden', domain: 'halden.co.uk', lang: 'en', locale: 'en-GB', language: 'British English', colors: ['#3B5BFF', '#0E1433', '#EEF1FF'], headline: 'Pay every supplier in one click.', designs: ['Industrial Backdrop Type', 'Soft Mint Statement', 'Cinematic Double-Exposure'] },
  { key: 'bakery', name: 'Le Fournil', domain: 'lefournil-lyon.fr', lang: 'fr', locale: 'fr-FR', language: 'French', colors: ['#B4612A', '#2A1A10', '#F6EDE1'], headline: 'Tout juste sorti du four.', designs: ['Cinematic Double-Exposure', 'Soft Mint Statement', 'Industrial Backdrop Type'] },
  { key: 'cleaning', name: 'Casa Clara', domain: 'casaclara.pt', lang: 'pt', locale: 'pt-PT', language: 'European Portuguese', colors: ['#1F7A5A', '#F5F1E8', '#FFD84D'], headline: 'Casa limpa, cabeça leve.', designs: ['Cinematic Double-Exposure', 'Soft Mint Statement', 'Industrial Backdrop Type'] },
  { key: 'studio', name: 'Estudio Mandarina', domain: 'estudiomandarina.es', lang: 'es', locale: 'es-ES', language: 'Spanish', colors: ['#E4572E', '#14131A', '#FBEDE4'], headline: 'Las buenas marcas se notan.', designs: ['Deep Forest Statement', 'Soft Mint Statement', 'Industrial Backdrop Type'] },
]
const N = BRANDS.length
// The fan, left to right: a design, the post itself, another design. Index into a brand's `designs`.
const FAN_DESIGN = [1, 0, 2]
const small = (b, i) => (i === 1 ? `/landing/posts/demo-${b.key}-${b.lang}.webp` : `/landing/hero/${b.key}-${FAN_DESIGN[i]}.webp`)
const large = (b, i) => (i === 1 ? `/landing/posts/demo-${b.key}-${b.lang}.webp` : `/landing/hero/${b.key}-${FAN_DESIGN[i]}-lg.webp`)

const CYCLE_MS = 5600
const FLIP_MS = 1000
const LABEL_DELAY_MS = 650 // the switcher changes once the cards are past edge-on
const SWIPE_PX = 40

const FAN = [
  { transform: 'translateX(calc(-50% - 58%)) rotate(-6deg)', z: 1, size: 'w-[42%]' },
  { transform: 'translateX(-50%)', z: 2, size: 'w-[54%]' },
  { transform: 'translateX(calc(-50% + 58%)) rotate(6deg)', z: 1, size: 'w-[42%]' },
]

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const even = n => ((n % 2) + 2) % 2 === 0
const roundButton = 'flex size-10 items-center justify-center rounded-full bg-bk-surface text-bk-fg shadow-bk-card transition-transform duration-200 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg'
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg'
const quietButton = cn('flex size-9 shrink-0 items-center justify-center rounded-lg text-bk-muted transition-colors hover:bg-bk-alt hover:text-bk-fg', focusRing)

function preload(brand) {
  for (let i = 0; i < 3; i++) { const image = new Image(); image.src = small(brand, i) }
}

const mark = brand => `/landing/brands/${brand.key}-mark.svg`

/** The app's brand switcher, for the sample brands: the card opens the brand list; the arrows step through it. */
function Switcher({ brand, onPick, onStep, onOpenChange, progress }) {
  return (
    <div className={cn(raisedClass, 'relative mx-auto mt-3 flex w-full max-w-[420px] items-center gap-1 overflow-hidden rounded-xl p-1.5 sm:mt-4')}>
      <DropdownMenu modal={false} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger aria-label={`${brand.name}: switch brand`} className={cn('flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 pr-2 text-left transition-colors hover:bg-bk-alt data-[state=open]:bg-bk-alt', focusRing)}>
          <BrandTile name={brand.name} logo={mark(brand)} size={36} />
          <span key={brand.key} className="min-w-0 flex-1 motion-safe:animate-[bk-crossfade_0.4s_ease-out_both]">
            <span className="block truncate text-[13.5px] font-bold leading-tight">{brand.name}</span>
            <span className="mt-1 flex items-center gap-1.5 text-[11.5px] text-bk-muted">
              <Flag code={flagOf(brand.locale)} title={brand.language} className="h-3 w-[18px] rounded-[2px]" />
              <span className="truncate">{brand.domain}</span>
            </span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-bk-muted" strokeWidth={1.6} aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={6} className={cn(appLayer, 'w-[var(--radix-dropdown-menu-trigger-width)] min-w-[248px] rounded-xl border-bk-line bg-bk-surface p-1.5 shadow-bk-pop')}>
          <DropdownMenuLabel className="px-2 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-bk-muted">Sample brands</DropdownMenuLabel>
          {BRANDS.map((b, i) => (
            <DropdownMenuItem key={b.key} onSelect={() => onPick(i)} className="gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold focus:bg-bk-alt focus:text-bk-fg">
              <BrandTile name={b.name} logo={mark(b)} size={24} />
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
              <Flag code={flagOf(b.locale)} title={b.language} className="h-3 w-[18px] rounded-[2px]" />
              <Check className={cn('size-4 text-bk-fg', b.key !== brand.key && 'invisible')} aria-label={b.key === brand.key ? 'Showing' : undefined} />
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span aria-hidden="true" className="mx-0.5 h-7 w-px shrink-0 bg-bk-line" />
      <button type="button" aria-label="Previous brand" onClick={() => onStep(-1)} className={quietButton}><ChevronLeft className="size-[18px]" strokeWidth={1.8} /></button>
      <button type="button" aria-label="Next brand" onClick={() => onStep(1)} className={quietButton}><ChevronRight className="size-[18px]" strokeWidth={1.8} /></button>
      {progress}
    </div>
  )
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
  const design = brand.designs[FAN_DESIGN[index]]
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${brand.name}: post ${index + 1} of 3`} className={cn('bk-root fixed inset-0 z-[100] flex items-center justify-center p-4 font-bk-body text-bk-fg antialiased sm:p-8', batkleFonts)}>
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[#0C0B10]/80 backdrop-blur-sm motion-safe:animate-[bk-crossfade_0.25s_ease-out_both]" />
      <div className="relative flex w-full max-w-[640px] flex-col items-center motion-safe:animate-bk-rise">
        <div className="relative w-full max-w-[min(100%,calc(78svh*0.8))]">
          <img key={`${brand.key}-${index}`} src={large(brand, index)} alt={index === 1 ? `Instagram post for ${brand.name}: ${brand.headline}` : `Instagram post for ${brand.name}, in the ${design} design`} lang={brand.locale} width={760} height={950} className="aspect-[4/5] w-full rounded-2xl object-cover shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] motion-safe:animate-[bk-crossfade_0.3s_ease-out_both]" />
          <button type="button" aria-label="Previous post" onClick={() => onIndex(i => (i + 2) % 3)} className={cn(roundButton, 'absolute left-2 top-1/2 -translate-y-1/2 sm:-left-14')}><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Next post" onClick={() => onIndex(i => (i + 1) % 3)} className={cn(roundButton, 'absolute right-2 top-1/2 -translate-y-1/2 sm:-right-14')}><ChevronRight className="size-5" /></button>
        </div>
        <div className="mt-4 flex w-full max-w-[min(100%,calc(78svh*0.8))] items-center gap-3 text-bk-cream">
          <img src={`/landing/brands/${brand.key}-mark.svg`} alt="" width={32} height={32} className="size-8 shrink-0" />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[14px] font-bold">{brand.name}</span>
            <span className="block truncate text-[12.5px] text-bk-cream/70">{design} design · {index + 1} of 3</span>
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
 * `turns` counts half-turns of the cards: on even turns they show their front face, on odd ones their back. Moving
 * loads the target brand on the face turned away, then turns the cards one way or the other. The carousel moves on its
 * own until someone uses it, pauses on hover, and stays still with reduced motion.
 */
export default function HeroPosts() {
  const root = useRef(null)
  const [turns, setTurns] = useState(0)
  const [faces, setFaces] = useState({ front: 0, back: 1 })
  const [direction, setDirection] = useState(1)
  const [label, setLabel] = useState(0)
  const [auto, setAuto] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [visible, setVisible] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [drag, setDrag] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const busy = useRef(false)
  const pointer = useRef(null)
  const swiped = useRef(false)
  const showing = even(turns) ? faces.front : faces.back
  const tagged = BRANDS[label]

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Both neighbours are ready before anyone asks for them, so a turn never shows an empty card.
  useEffect(() => {
    if (!visible) return
    preload(BRANDS[(showing + 1) % N])
    preload(BRANDS[(showing + N - 1) % N])
  }, [visible, showing])

  const go = useCallback((step, to) => {
    const target = to ?? (showing + step + N) % N
    if (busy.current || target === showing) return
    busy.current = true
    const turn = step || (target > showing ? 1 : -1)
    preload(BRANDS[target])
    setFaces(f => (even(turns) ? { ...f, back: target } : { ...f, front: target }))
    setDirection(turn)
    setTurns(t => t + turn)
    setTimeout(() => setLabel(target), reducedMotion() ? 0 : LABEL_DELAY_MS)
    setTimeout(() => { busy.current = false }, reducedMotion() ? 50 : FLIP_MS + 320)
  }, [showing, turns])

  const userGo = (step, to) => { setAuto(false); go(step, to) }
  // The automatic turn is timed by the switcher's progress line, so pausing the line pauses the carousel.
  const [motion, setMotion] = useState(false)
  useEffect(() => setMotion(!reducedMotion()), [])
  const running = auto && motion && !hovered && visible && expanded === null && !menuOpen

  // Swiping the fan: a horizontal drag past SWIPE_PX turns the cards; the fan leans with the finger meanwhile.
  const onPointerDown = e => {
    pointer.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
    swiped.current = false
  }
  const onPointerMove = e => {
    if (!pointer.current || pointer.current.id !== e.pointerId) return
    const dx = e.clientX - pointer.current.x
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - pointer.current.y)) setDrag(Math.max(-60, Math.min(60, dx * 0.35)))
  }
  const onPointerEnd = e => {
    if (!pointer.current || pointer.current.id !== e.pointerId) return
    const dx = e.clientX - pointer.current.x
    const dy = e.clientY - pointer.current.y
    pointer.current = null
    setDrag(0)
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true
      userGo(dx < 0 ? 1 : -1)
    }
  }
  const open = i => {
    if (swiped.current) { swiped.current = false; return }
    setAuto(false)
    setExpanded(i)
  }

  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Posts Batkle made from sample businesses' websites"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative mx-auto w-full max-w-[540px] pb-2 pt-6 sm:pt-8"
    >
      <p className="sr-only" aria-live="polite">{tagged.name}, {tagged.language}</p>
      <div
        className="relative aspect-[10/8.4] w-full touch-pan-y select-none [perspective:1600px]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: `translateX(${drag}px) rotate(${drag / 30}deg)` }}>
          {FAN.map((card, i) => {
            // Cards turn in a ripple, starting from the side the carousel is moving away from.
            const delay = (direction > 0 ? i : 2 - i) * 130
            const brand = BRANDS[showing]
            return (
              <button
                key={i}
                type="button"
                aria-label={`Expand ${brand.name}'s post ${i + 1} of 3`}
                onClick={() => open(i)}
                className={cn('group absolute left-1/2 top-0 aspect-[4/5] cursor-zoom-in rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bk-fg', card.size)}
                style={{ transform: card.transform, zIndex: card.z }}
              >
                <span
                  className="relative block size-full [transform-style:preserve-3d] motion-reduce:!transition-none"
                  style={{ transform: `rotateY(${turns * 180}deg)`, transition: `transform ${FLIP_MS}ms cubic-bezier(0.65, 0, 0.35, 1) ${delay}ms` }}
                >
                  {[faces.front, faces.back].map((b, side) => (
                    <img
                      key={side}
                      src={small(BRANDS[b], i)}
                      alt=""
                      draggable={false}
                      lang={BRANDS[b].locale}
                      width={i === 1 ? 760 : 480}
                      height={i === 1 ? 950 : 600}
                      className={cn('absolute inset-0 size-full rounded-xl object-cover shadow-bk-pop ring-1 ring-black/5 [backface-visibility:hidden] dark:ring-white/10', side === 1 && '[transform:rotateY(180deg)]')}
                    />
                  ))}
                </span>
                {/* Shown on hover; on touch screens the front post always shows it, so people know they can tap. */}
                <span aria-hidden="true" className={cn('absolute bottom-2.5 right-2.5 flex size-8 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100', i === 1 && '[@media(hover:none)]:opacity-100')}>
                  <Maximize2 className="size-3.5" />
                </span>
              </button>
            )
          })}
        </div>

      </div>

      <Switcher
        brand={tagged}
        onPick={i => userGo(0, i)}
        onStep={step => userGo(step)}
        onOpenChange={setMenuOpen}
        progress={auto && motion && (
          <span
            key={turns}
            aria-hidden="true"
            onAnimationEnd={() => go(1)}
            className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-bk-fg/60"
            style={{ animation: `bk-fill ${CYCLE_MS}ms linear both`, animationPlayState: running ? 'running' : 'paused' }}
          />
        )}
      />

      {expanded !== null && <Expanded brand={BRANDS[showing]} index={expanded} onIndex={setExpanded} onClose={() => setExpanded(null)} />}
    </div>
  )
}
