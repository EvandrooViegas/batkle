import { ArrowRight, CalendarClock, CalendarDays, Check, ImageIcon, ImagePlus, LayoutGrid, LayoutTemplate, Megaphone, Search, SlidersHorizontal, Tag } from 'lucide-react'
import { BrandTile, appButton, panelClass, raisedClass } from '@/components/app/ui'
import { StageBar } from '@/components/app/creation/StageBar'
import { PlatformIcon } from '@/components/app/schedule/platforms'
import { cn } from '@/lib/utils'
import { BatkleLogo } from './brand'

// A sample brand, as in the demo. Its posts are real renders, like the demo's.
const BRAND = { name: 'Cedar Ridge Builders' }

// The app's navigation sections (components/app/AppShell.jsx), with Posts & stories open.
const NAV = [
  ['Create', [{ label: 'Posts & stories', Icon: LayoutGrid, count: 12, active: true }, { label: 'Ads', Icon: Megaphone }]],
  ['Plan', [{ label: 'Schedule', Icon: CalendarDays, count: 3 }, { label: 'Gallery', Icon: ImageIcon, count: 48 }]],
  ['Brand', [{ label: 'Brand profile', Icon: Tag }, { label: 'Design Library', Icon: LayoutTemplate }]],
]

const DONE = ['content', 'visuals', 'build'].map(key => ({ key, state: 'done' }))
const NOT_STARTED = ['content', 'visuals', 'build'].map(key => ({ key, state: 'pending' }))

/** A finished 4:5 slide. The whole preview is decorative, so it has no alt text. */
function Slide({ src, className = '' }) {
  return <img src={src} alt="" loading="lazy" decoding="async" className={cn('block aspect-[4/5] rounded-md object-cover', className)} />
}

function Sidebar() {
  return (
    <div className="hidden w-[216px] shrink-0 flex-col px-3 pb-3.5 pt-3.5 lg:flex">
      <BatkleLogo size={24} />
      <div className={cn(raisedClass, 'mt-3.5 flex items-center gap-2 rounded-xl p-2')}>
        <BrandTile name={BRAND.name} logo="/landing/brands/construction-mark.svg" size={28} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-bold leading-tight">{BRAND.name}</span>
          <span className="block text-[10.5px] text-bk-muted">Brand · EN</span>
        </span>
        <span className={appButton('outline', 'xs', 'h-6 px-1.5 text-[11px]')}>Switch</span>
      </div>
      <div className={cn(raisedClass, 'mt-2.5 flex h-8 items-center gap-2 rounded-lg px-2.5 text-[12px] text-bk-muted')}>
        <Search className="size-3.5" />
        <span className="flex-1">Search</span>
        <span className="rounded-md border border-bk-line bg-bk-alt px-1.5 text-[10px] font-semibold">Ctrl K</span>
      </div>
      {NAV.map(([section, items]) => (
        <div key={section} className="mt-4">
          <p className="mb-1 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-bk-muted/80">{section}</p>
          <ul className="space-y-0.5">
            {items.map(({ label, Icon, count, active }) => (
              <li key={label} className={cn('flex h-8 items-center gap-2 rounded-lg px-2.5 text-[12.5px]', active ? cn(raisedClass, 'font-semibold text-bk-fg') : 'text-bk-fg/70')}>
                <Icon className={cn('size-3.5 shrink-0', active ? 'text-bk-fg' : 'text-bk-muted')} strokeWidth={1.8} />
                <span className="flex-1 truncate">{label}</span>
                {count !== undefined && <span className={cn('text-[11px] tabular-nums', active ? 'font-semibold text-bk-fg/70' : 'text-bk-muted')}>{count}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className={cn(raisedClass, 'mt-auto flex items-center gap-2 rounded-xl p-2')}>
        {/* Photo: Alexandra Tudor on Unsplash. */}
        <img src="/landing/people/ana.webp" alt="" width={28} height={28} className="size-7 shrink-0 rounded-full object-cover ring-2 ring-bk-butter ring-offset-2 ring-offset-bk-surface" />
        <span className="min-w-0">
          <span className="block truncate text-[12px] font-bold leading-tight">Ana Brooks</span>
          <span className="block truncate text-[10.5px] text-bk-muted">ana@cedarridgebuilders.com</span>
        </span>
      </div>
    </div>
  )
}

function FeaturedCard() {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl bg-bk-ink text-bk-cream shadow-bk-pop sm:grid sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] dark:ring-1 dark:ring-inset dark:ring-white/10">
      <div className="p-4 sm:p-5">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-bk-butter">
          <span className="size-1.5 rounded-full bg-bk-butter" />Post ready · Carousel · Projects
        </p>
        <p className="mt-2.5 font-bk-display text-[17px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[19px]">Before and after: a full rehab in Austin</p>
        <p className="mt-2 text-[12px] italic text-bk-cream/75">“Same walls, a whole new home.”</p>
        <StageBar steps={DONE} tone="dark" className="mt-4" />
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className={appButton('primary', 'sm')}><Check className="size-3.5" strokeWidth={3} />Approve</span>
          <span className={appButton('onDark', 'sm')}>Open in editor</span>
          <span className="ml-1 text-[11.5px] font-semibold text-bk-cream/75 underline underline-offset-4">New version</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 bg-[#0C0B10] px-4 py-5">
        <Slide src="/landing/posts/carousel-1.webp" className="w-[44%] max-w-[170px] shadow-bk-pop" />
        <Slide src="/landing/posts/carousel-2.webp" className="w-[30%] max-w-[118px] opacity-60" />
      </div>
    </div>
  )
}

function IdeaRows() {
  return (
    <ul className={cn(panelClass, 'mt-4 divide-y divide-bk-line overflow-hidden')}>
      <li className="flex items-center gap-3 px-3.5 py-3">
        <span className="hidden font-bk-display text-[18px] font-bold tabular-nums text-bk-field sm:block">02</span>
        <Slide src="/landing/posts/idea.webp" className="w-[46px] shrink-0 rounded-[4px]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[10.5px] font-semibold text-bk-muted">Single</span>
          <span className="block truncate font-bk-display text-[13px] font-bold">Why every project starts with a site visit</span>
          <span className="mt-1 flex items-center gap-1 text-[11px] font-bold">
            <CalendarClock className="size-3" />Scheduled · Thu 16 Oct, 18:00 · <PlatformIcon id="instagram" className="size-3" /><PlatformIcon id="tiktok" className="size-3" />
          </span>
        </span>
        <span className={appButton('outline', 'xs', 'hidden sm:inline-flex')}><CalendarClock className="size-3" />Edit schedule</span>
      </li>
      <li className="flex items-center gap-3 px-3.5 py-3">
        <span className="hidden font-bk-display text-[18px] font-bold tabular-nums text-bk-field sm:block">03</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10.5px] font-semibold text-bk-muted">Carousel</span>
          <span className="block truncate font-bk-display text-[13px] font-bold">Meet the team behind every renovation</span>
          <StageBar steps={NOT_STARTED} className="mt-2 hidden max-w-[300px] sm:grid" />
        </span>
        <span className={appButton('primary', 'xs')}>Generate post</span>
      </li>
    </ul>
  )
}

/**
 * The Creation page of the app, scaled down: the sidebar with its brand switcher and studio sections, the idea box,
 * the featured post with its build progress and Approve, and the idea list with a scheduled post. Decorative: the
 * section around it says what it shows.
 */
export default function AppPreview() {
  return (
    <div aria-hidden="true" className="bk-app pointer-events-none select-none overflow-hidden rounded-2xl bg-bk-alt shadow-bk-pop">
      <div className="flex items-center gap-3 bg-bk-surface px-4 py-2.5">
        <span className="flex gap-1.5">
          {['#FF5F57', '#FEBC2E', '#28C840'].map(color => <span key={color} className="size-2.5 rounded-full" style={{ backgroundColor: color }} />)}
        </span>
        <span className="mx-auto max-w-[60%] truncate rounded-md bg-bk-alt px-3 py-1 text-[11px] text-bk-muted">batkle.app/app/cedar-ridge/posts</span>
        <span className="w-[46px]" />
      </div>
      <div className="flex">
        <Sidebar />
        <div className="min-w-0 flex-1 px-4 pb-5 pt-4 sm:px-6 sm:pt-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-bk-muted">{BRAND.name} · Posts & stories</p>
          <p className="mt-1 font-bk-display text-[22px] font-bold leading-tight tracking-[-0.04em] sm:text-[24px]">Posts & stories</p>
          <div className="mt-3.5 rounded-xl border border-bk-line bg-bk-surface p-3">
            <p className="text-[12px] text-bk-muted">Describe a post idea, or leave it empty and let Batkle suggest one.</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className={appButton('outline', 'xs')}><SlidersHorizontal className="size-3" />Settings · Auto</span>
              <span className={appButton('quiet', 'xs', 'hidden sm:inline-flex')}><ImagePlus className="size-3" />Add photos</span>
              <span className={appButton('primary', 'xs', 'ml-auto')}>Create post<ArrowRight className="size-3" /></span>
            </div>
          </div>
          <FeaturedCard />
          <IdeaRows />
        </div>
      </div>
    </div>
  )
}
