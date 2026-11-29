'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, ChevronDown, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { GUIDE_CHANNEL, GUIDE_EVENT } from '@/lib/client/guide'
import { cn } from '@/lib/utils'
import { CREDITS_EVENT } from '../billing/useBilling'
import { appButton, appLayer, raisedClass } from '../ui'

const at = name => `[data-guide="${name}"]`

/**
 * The steps, in order (their ids match lib/guide.ts). A step with `targets` has a "Show me": it opens `page` and points
 * at the first target found there, with that target's hint; `missing` is said when none is on the page yet (no post
 * built). The last step follows the plan: scheduling where the plan has it, else downloading from the editor.
 */
function guideSteps(scheduling) {
  return [
    {
      id: 'brand', title: 'Set up your brand',
      body: 'Batkle read your website and saved what it learned in your brand profile, with the designs you picked. Every post is written from it, so check that it’s right.',
      link: { label: 'Open brand profile', page: 'brand-information' },
    },
    {
      id: 'post', title: 'Make your first post', page: 'creation',
      body: 'Write what the post is about and press Create post, or leave the box empty and Batkle picks the idea. It writes the post and designs the slides in your colours, fonts and logo. Each slide uses one credit.',
      targets: [{ selector: at('composer'), hint: 'Write what the post is about here and press Create post. Leave it empty and Batkle picks the idea.' }],
    },
    {
      id: 'editor', title: 'Open it in the editor', page: 'creation',
      body: 'Change any word, swap a photo or move things around. The editor opens in a new tab.',
      targets: [{ selector: at('open-editor'), hint: 'Press Open in editor to change the words, photos or layout. It opens in a new tab.' }],
      missing: 'Make a post first. Open in editor shows up on it once it’s built.',
    },
    {
      id: 'approve', title: 'Approve it', page: 'creation',
      body: 'Happy with the post? Approve it and it moves to the Schedule, with its slides and caption.',
      targets: [{ selector: at('approve'), hint: 'Press Approve when the post is ready to go out.' }],
      missing: 'Approve shows up on a post once it’s built.',
    },
    scheduling ? {
      id: 'publish', title: 'Schedule it', page: 'schedule',
      body: 'Give the post a day and time on the Schedule. Batkle doesn’t post for you: when the time comes, it reminds you, with the slides and caption ready to post.',
      targets: [
        { selector: at('schedule-post'), hint: 'Press Schedule to pick the day, the time and where it goes out.' },
        { selector: 'section[aria-labelledby="calendar-ready"]', hint: 'Approved posts wait here. Drag one onto a day, or press Schedule on it.' },
        { selector: at('schedule-empty'), hint: 'Approved posts wait here. Approve one in Posts & stories first.' },
      ],
      missing: 'Approved posts wait on this page. Press Schedule on one to pick its day and time.',
    } : {
      id: 'publish', title: 'Download it', page: 'creation',
      body: 'Batkle doesn’t post for you. Open the post in the editor and press Download slides, then post them on Instagram or TikTok.',
      targets: [{ selector: at('open-editor'), hint: 'Open the post in the editor, then press Download slides at the top right.' }],
      missing: 'Make a post first, then download it from the editor.',
    },
  ]
}

const GuideContext = createContext(null)
/** The getting-started guide, inside the studio (GuideProvider); null outside it. */
export const useGuide = () => useContext(GuideContext)

const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches
const PATCH = { open: { opened: true }, hide: { hidden: true }, show: { hidden: false, finished: false }, finish: { finished: true } }

/**
 * Holds the guide for the studio: its steps and which are done (GET /api/guide), the panel (a pop-up beside the
 * sidebar card on a large screen, a side panel on a phone) and the step being shown on the page. Only in the account's
 * own brands (`enabled`): someone working in a brand shared with them was not the one who set it up.
 * The guide opens by itself once, for an account that hasn't made a post yet. A step done while the studio is open
 * says so in a toast, with the next one.
 */
export function GuideProvider({ brandId, enabled, scheduling, children }) {
  const router = useRouter()
  const pathname = usePathname()
  const [view, setView] = useState(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [spotlight, setSpotlight] = useState(null) // { id, key }
  const steps = useMemo(() => guideSteps(Boolean(scheduling)), [scheduling])
  const latest = useRef(0)
  const viewRef = useRef(view), stepsRef = useRef(steps), pathRef = useRef(pathname)
  viewRef.current = view; stepsRef.current = steps; pathRef.current = pathname

  const load = useCallback(async () => {
    const id = ++latest.current
    try {
      const res = await fetch('/api/guide', { cache: 'no-store' })
      const next = res.ok ? await res.json() : null
      if (id === latest.current && Array.isArray(next?.done)) setView(next)
    } catch {}
  }, [])

  const act = useCallback(async (action, step) => {
    if (PATCH[action]) setView(v => (v ? { ...v, ...PATCH[action] } : v))
    const id = ++latest.current
    try {
      const res = await fetch('/api/guide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, step }) })
      const next = res.ok ? await res.json() : null
      if (id === latest.current && Array.isArray(next?.done)) setView(next)
    } catch {}
  }, [])

  // Read again when the studio comes back into view (the editor opens in another tab), shortly after a post is made
  // (credits were spent), and when something a step looks at changed (lib/client/guide.js), in this tab or another.
  useEffect(() => {
    if (!enabled) return
    load()
    let soon
    const later = (wait = 400) => { clearTimeout(soon); soon = setTimeout(load, wait) }
    const visible = () => { if (document.visibilityState === 'visible') later(0) }
    const changed = () => later()
    const spent = () => later(1500)
    window.addEventListener('focus', visible)
    document.addEventListener('visibilitychange', visible)
    window.addEventListener(CREDITS_EVENT, spent)
    window.addEventListener(GUIDE_EVENT, changed)
    let channel = null
    try { channel = new BroadcastChannel(GUIDE_CHANNEL); channel.onmessage = changed } catch {}
    return () => {
      clearTimeout(soon)
      window.removeEventListener('focus', visible)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener(CREDITS_EVENT, spent)
      window.removeEventListener(GUIDE_EVENT, changed)
      channel?.close()
    }
  }, [enabled, load])

  const openGuide = useCallback(({ later = false } = {}) => {
    const current = viewRef.current
    if (current && (current.hidden || current.finished)) act('show')
    const open = () => (isDesktop() ? setPanelOpen(true) : setSheetOpen(true))
    // From search or a menu: wait for it to close, or the focus going back to the page would close the pop-up again.
    later ? setTimeout(open, 250) : open()
  }, [act])

  const close = useCallback(() => { setPanelOpen(false); setSheetOpen(false) }, [])
  const endSpotlight = useCallback(() => setSpotlight(null), [])
  const allSteps = useCallback(() => { setSpotlight(null); openGuide() }, [openGuide])

  const show = useCallback(id => {
    const step = stepsRef.current.find(s => s.id === id)
    if (!step?.targets) return
    close()
    const href = `/app/${brandId}/${step.page}`
    if (!pathRef.current.startsWith(href)) router.push(href)
    setSpotlight({ id, key: Date.now() })
  }, [brandId, close, router])

  // Opens by itself once, for an account that hasn't made a post yet.
  const loaded = Boolean(view)
  const autoOpened = useRef(false)
  useEffect(() => {
    if (!enabled || !loaded || autoOpened.current) return
    const current = viewRef.current
    if (current.opened || current.hidden || current.finished || current.done.includes('post')) { autoOpened.current = true; return }
    const timer = setTimeout(() => { autoOpened.current = true; openGuide(); act('open') }, 900)
    return () => clearTimeout(timer)
  }, [enabled, loaded, openGuide, act])

  // A step done while the studio is open: a toast says so and offers the next one.
  const seenDone = useRef(null)
  useEffect(() => {
    if (!view) return
    const before = seenDone.current
    seenDone.current = view.done
    if (!before || !enabled || view.hidden || view.finished) return
    const fresh = view.done.filter(id => !before.includes(id))
    if (!fresh.length) return
    const step = steps.find(s => s.id === fresh.at(-1))
    const next = steps.find(s => s.id === view.next)
    toast.success(`Step done: ${step.title}`, next
      ? { description: `Next: ${next.title}`, action: next.targets ? { label: 'Show me', onClick: () => show(next.id) } : undefined }
      : { description: 'That was the last step. You know the basics.', action: { label: 'See the guide', onClick: () => openGuide() } })
  }, [view, enabled, steps, show, openGuide])

  const visible = Boolean(enabled && view && !view.hidden && !view.finished)
  const value = useMemo(() => ({
    enabled, visible, view, steps, brandId, panelOpen, setPanelOpen, sheetOpen, setSheetOpen, openGuide, close, show, act,
  }), [enabled, visible, view, steps, brandId, panelOpen, sheetOpen, openGuide, close, show, act])

  const spotStep = spotlight && steps.find(s => s.id === spotlight.id)
  return (
    <GuideContext.Provider value={value}>
      {children}
      {enabled && view && <GuideSheet />}
      {enabled && spotStep && (
        <GuideSpotlight
          key={spotlight.key}
          step={spotStep}
          number={steps.indexOf(spotStep) + 1}
          total={steps.length}
          page={`/app/${brandId}/${spotStep.page}`}
          onClose={endSpotlight}
          onAllSteps={allSteps}
        />
      )}
    </GuideContext.Provider>
  )
}

/** One bar per step, filled when it's done, in step order. */
function StepBars({ steps, done, className = '' }) {
  return (
    <span aria-hidden="true" className={cn('grid gap-1', className)} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map(step => <span key={step.id} className={cn('h-[3px] rounded-full', done.includes(step.id) ? 'bg-bk-fg' : 'bg-bk-field')} />)}
    </span>
  )
}

/** How far along the guide is, as a ring, for the collapsed sidebar. */
function ProgressRing({ value }) {
  const r = 8, length = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 20 20" className="size-5 -rotate-90" aria-hidden="true">
      <circle cx="10" cy="10" r={r} fill="none" strokeWidth="2.4" className="stroke-bk-field" />
      <circle cx="10" cy="10" r={r} fill="none" strokeWidth="2.4" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - value)} className="stroke-bk-fg transition-[stroke-dashoffset] duration-500" />
    </svg>
  )
}

const tooltipClass = cn(appLayer, 'rounded-md border-0 bg-bk-ink px-2.5 py-1.5 text-[12px] font-semibold text-bk-cream shadow-bk-pop')
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg'
const closeClass = appButton('outline', 'xs', 'size-8 shrink-0 px-0')

/**
 * The guide in the sidebar, under the pages: how many steps are done and the next one; on the collapsed rail, a ring.
 * It opens the guide: as a pop-up beside it when `popover` (the large-screen sidebar), else through `openGuide` (the
 * phone menu, which `onNavigate` closes first). Gone once the guide is hidden or finished.
 */
export function GuideCard({ collapsed = false, popover = false, onNavigate }) {
  const guide = useGuide()
  if (!guide?.visible) return null
  const { view, steps } = guide
  const count = view.done.length, total = steps.length
  const next = steps.find(s => s.id === view.next)
  const label = `Getting started: ${count} of ${total} steps done`
  const onClick = popover ? undefined : () => { onNavigate?.(); guide.openGuide() }

  let trigger = collapsed ? (
    <button type="button" onClick={onClick} aria-label={label} className={cn('flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-bk-surface/70 data-[state=open]:bg-bk-surface', focusRing)}>
      <ProgressRing value={count / total} />
    </button>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} className={cn(raisedClass, 'block w-full rounded-xl p-3 text-left ring-1 ring-transparent transition-shadow hover:ring-bk-line data-[state=open]:ring-bk-field', focusRing)}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-bold">Getting started</span>
        <span className="text-[12px] tabular-nums text-bk-muted">{count} of {total}</span>
      </span>
      <StepBars steps={steps} done={view.done} className="mt-2" />
      <span className="mt-2 block truncate text-[12px] text-bk-muted">
        {next ? <>Next: <span className="font-semibold text-bk-fg/85">{next.title}</span></> : 'All done. Close the guide.'}
      </span>
    </button>
  )
  if (popover) trigger = <PopoverTrigger asChild>{trigger}</PopoverTrigger>
  if (collapsed) trigger = (
    <Tooltip>
      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10} className={tooltipClass}>Getting started · {count} of {total}</TooltipContent>
    </Tooltip>
  )
  if (!popover) return trigger
  return (
    <Popover open={guide.panelOpen} onOpenChange={guide.setPanelOpen}>
      {trigger}
      <PopoverContent side="right" align="end" sideOffset={12} collisionPadding={16} aria-label="Getting started"
        // The panel takes the focus, not its close button, so opening it (by itself on the first visit) draws no ring.
        onOpenAutoFocus={event => { event.preventDefault(); event.currentTarget?.focus?.({ preventScroll: true }) }}
        className={cn(appLayer, 'max-h-[calc(100vh-32px)] w-[372px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-2xl border-bk-line bg-bk-bg p-0 text-bk-fg shadow-bk-pop')}>
        <GuidePanel closeButton={<button type="button" onClick={guide.close} className={closeClass} aria-label="Close the guide"><X className="size-4" /></button>} />
      </PopoverContent>
    </Popover>
  )
}

/** The guide on a phone: a side panel, opened from the menu, by itself on the first visit, or from search. */
function GuideSheet() {
  const guide = useGuide()
  return (
    <Sheet open={guide.sheetOpen} onOpenChange={guide.setSheetOpen}>
      <SheetContent
        side="right"
        onOpenAutoFocus={event => { event.preventDefault(); event.currentTarget?.focus?.({ preventScroll: true }) }}
        className={cn(appLayer, 'w-[400px] max-w-[94vw] gap-0 overflow-y-auto border-bk-line bg-bk-bg p-0 text-bk-fg outline-none sm:max-w-[400px] [&>button:first-child]:hidden')}
      >
        <SheetTitle className="sr-only">Getting started</SheetTitle>
        <SheetDescription className="sr-only">The first steps in Batkle, from your brand to your first post.</SheetDescription>
        <GuidePanel closeButton={<SheetClose className={closeClass} aria-label="Close the guide"><X className="size-4" /></SheetClose>} />
      </SheetContent>
    </Sheet>
  )
}

/** The step's number, a tick once it's done; the next step to do is filled. */
function StepMarker({ number, done, next }) {
  return (
    <span aria-hidden="true" className={cn(
      'flex size-7 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold tabular-nums',
      done ? 'bg-bk-fg text-bk-bg' : next ? 'bg-bk-butter text-bk-ink' : 'border border-bk-field text-bk-muted',
    )}>
      {done ? <Check className="size-3.5" strokeWidth={3} /> : number}
    </span>
  )
}

/**
 * The steps: each one's title, and for the open one (the next to do, at first) what to do and a "Show me" that points
 * at it on the page. Hiding the guide or, with every step done, closing it for good.
 */
function GuidePanel({ closeButton }) {
  const guide = useGuide()
  const { view, steps, brandId } = guide
  const [openId, setOpenId] = useState(view?.next || null)
  if (!view) return null
  const count = view.done.length, total = steps.length
  const allDone = !view.next
  const hide = () => {
    guide.close()
    guide.act('hide')
    toast('Guide hidden', { description: 'Open it again from search or your account menu.' })
  }
  const textLink = 'font-semibold text-bk-fg underline decoration-bk-field underline-offset-4 hover:decoration-bk-fg'

  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
        <div className="min-w-0">
          <h2 className="font-bk-display text-[20px] font-bold tracking-[-0.02em]">{allDone ? 'You know the basics' : 'Getting started'}</h2>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-bk-muted">
            {allDone ? 'Every step is done.' : `From your brand to your first post on Instagram or TikTok. ${count} of ${total} done.`}
          </p>
        </div>
        {closeButton}
      </div>
      <StepBars steps={steps} done={view.done} className="mx-5" />

      <ol className="px-3 pb-3 pt-3">
        {steps.map((step, index) => {
          const done = view.done.includes(step.id)
          const open = openId === step.id
          return (
            <li key={step.id}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`guide-step-${step.id}`}
                onClick={() => setOpenId(open ? null : step.id)}
                className={cn('flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-bk-alt', focusRing)}
              >
                <StepMarker number={index + 1} done={done} next={step.id === view.next} />
                <span className={cn('min-w-0 flex-1 text-[14px] font-semibold', done && 'text-bk-muted')}>
                  {step.title}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
                <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 text-bk-muted transition-transform duration-200', open && 'rotate-180')} />
              </button>
              {open && (
                <div id={`guide-step-${step.id}`} className="pb-3 pl-[48px] pr-2 motion-safe:animate-bk-page">
                  <p className="text-[13px] leading-relaxed text-bk-fg/75">{step.body}</p>
                  <div className="mt-2.5">
                    {step.link ? (
                      <Link href={`/app/${brandId}/${step.link.page}`} onClick={guide.close} className={appButton('outline', 'xs')}>{step.link.label}</Link>
                    ) : (
                      <button type="button" onClick={() => guide.show(step.id)} className={appButton(done ? 'outline' : 'primary', 'xs')}>
                        {done ? 'Show me again' : 'Show me'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {allDone ? (
        <div className="border-t border-bk-line px-5 py-4">
          <p className="text-[13px] leading-relaxed text-bk-fg/75">
            When you want more: <Link href={`/app/${brandId}/ads`} onClick={guide.close} className={textLink}>Ads</Link> for Facebook and Instagram,
            more looks in the <Link href={`/app/${brandId}/design-library`} onClick={guide.close} className={textLink}>Design Library</Link>, and
            people to help you in <Link href={`/app/${brandId}/team`} onClick={guide.close} className={textLink}>Team</Link>.
          </p>
          <button type="button" onClick={() => { guide.close(); guide.act('finish') }} className={appButton('primary', 'sm', 'mt-3.5')}>Close the guide</button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 border-t border-bk-line px-5 py-3">
          <p className="text-[12px] leading-snug text-bk-muted">Steps tick off as you do them.</p>
          <button type="button" onClick={hide} className={appButton('quiet', 'xs', 'text-bk-muted hover:text-bk-fg')}>Hide guide</button>
        </div>
      )}
    </div>
  )
}

const PAD = 6
const CARD_ROOM = 210

/**
 * "Show me": once `page` is open and its content has loaded, the first of the step's targets is scrolled into view and
 * lit up, the rest of the page dimmed, with a card saying what to do there. Without a target (no post built yet) the
 * card says what comes first. The page stays usable: pressing the lit-up button does it, and any press outside the
 * card, Escape or leaving the page closes it.
 */
function GuideSpotlight({ step, number, total, page, onClose, onAllSteps }) {
  const pathname = usePathname()
  const onPage = pathname.startsWith(page)
  const [found, setFound] = useState(undefined) // undefined while looking, null when the page has none
  const [rect, setRect] = useState(null)
  const [size, setSize] = useState(null)
  const card = useRef(null)
  const button = useRef(null)
  const arrived = useRef(false)

  // Leaving the page closes it; if the page never opens (the person went elsewhere), it gives up.
  useEffect(() => {
    if (onPage) { arrived.current = true; return }
    if (arrived.current) { onClose(); return }
    const timer = setTimeout(onClose, 8000)
    return () => clearTimeout(timer)
  }, [onPage, onClose])

  // Pages load their posts after they open: look for a while before saying there's nothing to point at.
  useEffect(() => {
    if (!onPage) return
    let tries = 0, timer
    const look = () => {
      for (const target of step.targets) {
        const el = document.querySelector(target.selector)
        if (el && el.getClientRects().length) {
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
          setFound({ el, hint: target.hint })
          return
        }
      }
      if (++tries >= 30) setFound(null)
      else timer = setTimeout(look, 150)
    }
    look()
    return () => clearTimeout(timer)
  }, [onPage, step])

  // Follow the target as the page scrolls, resizes or changes; one that disappears ends the spotlight.
  useEffect(() => {
    if (!found) return
    let frame
    const measure = () => {
      if (!found.el.isConnected) { onClose(); return }
      const r = found.el.getBoundingClientRect()
      setRect(prev => (prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height ? prev : { top: r.top, left: r.left, width: r.width, height: r.height }))
      setSize(prev => (prev && prev.w === window.innerWidth && prev.h === window.innerHeight ? prev : { w: window.innerWidth, h: window.innerHeight }))
      frame = requestAnimationFrame(measure)
    }
    measure()
    return () => cancelAnimationFrame(frame)
  }, [found, onClose])

  // The card takes the focus once it shows, so Enter or Escape answers it straight away.
  const shown = onPage && found !== undefined && (!found || Boolean(rect && size))
  useEffect(() => { if (shown) button.current?.focus({ preventScroll: true }) }, [shown])

  useEffect(() => {
    if (found === undefined) return
    const key = e => { if (e.key === 'Escape') onClose() }
    const press = e => { if (!card.current?.contains(e.target)) onClose() }
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', press, true)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', press, true)
    }
  }, [found, onClose])

  if (!shown) return null
  const dark = document.documentElement.classList.contains('dark')

  const hole = found && { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
  let place = { left: '50%', bottom: 24, transform: 'translateX(-50%)' }
  if (hole) {
    const width = Math.min(340, size.w - 32)
    const left = Math.max(16, Math.min(hole.left, size.w - width - 16))
    if (size.h - (hole.top + hole.height) >= CARD_ROOM) place = { left, top: hole.top + hole.height + 12 }
    else if (hole.top >= CARD_ROOM) place = { left, bottom: size.h - hole.top + 12 }
    else place = { left, bottom: 16 }
  }

  return createPortal(
    <div className={cn(appLayer, 'pointer-events-none fixed inset-0 z-[70]')}>
      {hole && (
        <div
          aria-hidden="true"
          className="absolute rounded-2xl transition-[top,left,width,height] duration-150"
          // One shadow draws both the butter outline and the dimmed page around it (a ring class would be replaced).
          style={{ ...hole, boxShadow: `0 0 0 2px #FFD84D, 0 0 0 9999px ${dark ? 'rgba(0, 0, 0, 0.62)' : 'rgba(12, 11, 16, 0.5)'}` }}
        />
      )}
      <div
        ref={card}
        role="dialog"
        aria-labelledby="guide-spot-title"
        aria-describedby="guide-spot-text"
        className="pointer-events-auto absolute w-[340px] max-w-[calc(100vw-32px)] rounded-2xl bg-bk-surface p-4 text-bk-fg shadow-bk-pop motion-safe:animate-bk-page"
        style={place}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-bk-muted">Step {number} of {total}</p>
        <h2 id="guide-spot-title" className="mt-1 font-bk-display text-[16px] font-bold tracking-[-0.02em]">{step.title}</h2>
        <p id="guide-spot-text" className="mt-1.5 text-[13.5px] leading-relaxed text-bk-fg/80">{found ? found.hint : step.missing}</p>
        <div className="mt-3.5 flex items-center gap-2">
          <button ref={button} type="button" onClick={onClose} className={appButton('primary', 'sm')}>Got it</button>
          <button type="button" onClick={onAllSteps} className={appButton('quiet', 'sm')}>All steps</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
