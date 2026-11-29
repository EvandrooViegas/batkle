'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, CalendarClock, Check, Globe, Loader2, Pause, Play, RotateCcw } from 'lucide-react'
import { RESEARCH_STEPS } from '@/lib/client/onboarding'
import { StageBar } from '@/components/app/creation/StageBar'
import { PlatformIcon } from '@/components/app/schedule/platforms'
import { raisedClass } from '@/components/app/ui'
import { cn } from './brand'

/** The languages the finished post can be switched to. */
const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português', lang: 'pt-PT' },
  { code: 'es', label: 'Español', lang: 'es-ES' },
  { code: 'fr', label: 'Français', lang: 'fr-FR' },
]

/**
 * Sample brands for illustration. Their logos were drawn for this page (public/landing/brands). Every post is a real
 * render from Batkle's design engine and PNG exporter with the logo in place, on Unsplash photos, in each of the
 * LANGUAGES (public/landing/posts). `native` is the language the brand posts in; `designs[0]` is the post's design.
 */
const BRANDS = [
  {
    key: 'construction',
    tab: 'Construction firm',
    name: 'Cedar Ridge Builders',
    domain: 'cedarridgebuilders.com',
    native: 'en',
    lang: 'en-US',
    language: 'American English',
    tone: 'Direct, trustworthy',
    fonts: 'Barlow Condensed · Barlow',
    colors: ['#1D5C7A', '#14212B', '#EEF1F2'],
    site: { pages: ['Home', 'Services', 'Projects', 'About', 'Contact'], hero: 'Renovations and new builds in Austin.', cta: 'Get a quote', services: ['Renovations', 'New builds', 'Extensions'], bg: '#EEF1F2', ink: '#14212B', accent: '#1D5C7A' },
    services: ['Renovations', 'New builds', 'Extensions'],
    idea: { kind: 'Service', title: 'Every project starts with a solid base' },
    designs: ['Bold Statement Over Dark Photo', 'Soft Mint Statement', 'Cinematic Double-Exposure'],
    when: 'Thu, 6:00 PM',
    posts: {
      en: { headline: 'Every project starts with a solid base.', caption: 'Renovating gives new life to what is already there. See how we work, from the first site visit to handing over the keys.', tags: '#renovation #construction #austin' },
      pt: { headline: 'Cada obra começa com uma boa base.', caption: 'Reabilitar é dar nova vida ao que já existe. Conheça o nosso processo, da vistoria à entrega das chaves.', tags: '#reabilitacao #construcao #austin' },
      es: { headline: 'Cada obra empieza con una buena base.', caption: 'Rehabilitar es dar nueva vida a lo que ya existe. Descubre cómo trabajamos, de la primera visita a la entrega de llaves.', tags: '#rehabilitacion #construccion #austin' },
      fr: { headline: 'Chaque chantier commence par de bonnes fondations.', caption: 'Rénover, c’est redonner vie à l’existant. Découvrez notre méthode, de la première visite à la remise des clés.', tags: '#renovation #construction #austin' },
    },
  },
  {
    key: 'fintech',
    tab: 'Fintech',
    name: 'Halden',
    domain: 'halden.co.uk',
    native: 'en',
    lang: 'en-GB',
    language: 'British English',
    tone: 'Clear, reassuring',
    fonts: 'Manrope · Inter',
    colors: ['#3B5BFF', '#0E1433', '#EEF1FF'],
    site: { pages: ['Home', 'Features', 'Pricing', 'Customers', 'Contact'], hero: 'Every supplier paid on time.', cta: 'Book a demo', services: ['Supplier payments', 'Invoice approvals', 'Cash-flow reports'], bg: '#EEF1FF', ink: '#0E1433', accent: '#3B5BFF' },
    services: ['Supplier payments', 'Invoice approvals', 'Cash-flow reports'],
    idea: { kind: 'Service', title: 'Pay every supplier in one click' },
    designs: ['Industrial Backdrop Type', 'Soft Mint Statement', 'Cinematic Double-Exposure'],
    when: 'Tue, 09:00',
    posts: {
      en: { headline: 'Pay every supplier in one click.', caption: "Month-end shouldn't eat your week. Approve every invoice in one place and Halden pays each supplier on time.", tags: '#smallbusiness #payments #fintech' },
      pt: { headline: 'Pague a todos os fornecedores num clique.', caption: 'O fecho do mês não tem de lhe ocupar a semana. Aprove todas as faturas num só lugar e a Halden paga a cada fornecedor a tempo.', tags: '#pequenasempresas #pagamentos #fintech' },
      es: { headline: 'Paga a todos tus proveedores en un clic.', caption: 'El cierre de mes no tiene por qué comerse tu semana. Aprueba todas las facturas en un solo lugar y Halden paga a cada proveedor a tiempo.', tags: '#pymes #pagos #fintech' },
      fr: { headline: 'Payez tous vos fournisseurs en un clic.', caption: 'La clôture du mois ne devrait pas vous prendre la semaine. Validez toutes vos factures au même endroit et Halden paie chaque fournisseur à temps.', tags: '#pme #paiements #fintech' },
    },
  },
  {
    key: 'cleaning',
    tab: 'Local services',
    name: 'Casa Clara',
    domain: 'casaclara.pt',
    native: 'pt',
    lang: 'pt-PT',
    language: 'European Portuguese',
    tone: 'Warm, friendly',
    fonts: 'Nunito · Nunito Sans',
    colors: ['#1F7A5A', '#F5F1E8', '#FFD84D'],
    site: { pages: ['Início', 'Serviços', 'Preços', 'Sobre nós', 'Marcar'], hero: 'Limpezas semanais no Porto.', cta: 'Marcar limpeza', services: ['Limpeza semanal', 'Limpeza profunda', 'Mudanças'], bg: '#F5F1E8', ink: '#1F7A5A', accent: '#1F7A5A' },
    services: ['Weekly cleaning', 'Deep cleans', 'Move-out cleans'],
    idea: { kind: 'Service', title: 'A clean home, a clear head' },
    designs: ['Cinematic Double-Exposure', 'Soft Mint Statement', 'Industrial Backdrop Type'],
    when: 'Sex, 18:00',
    posts: {
      pt: { headline: 'Casa limpa, cabeça leve.', caption: 'Chegue a casa e encontre tudo no sítio. Marque a sua limpeza semanal em dois minutos.', tags: '#limpezas #porto #casaclara' },
      en: { headline: 'Clean home, clear head.', caption: 'Come home to everything in its place. Book your weekly clean in two minutes.', tags: '#cleaning #porto #casaclara' },
      es: { headline: 'Casa limpia, mente tranquila.', caption: 'Llega a casa y encuentra todo en su sitio. Reserva tu limpieza semanal en dos minutos.', tags: '#limpieza #oporto #casaclara' },
      fr: { headline: 'Maison propre, esprit léger.', caption: 'Rentrez chez vous et retrouvez tout à sa place. Réservez votre ménage hebdomadaire en deux minutes.', tags: '#menage #porto #casaclara' },
    },
  },
  {
    key: 'studio',
    tab: 'Creative studio',
    name: 'Estudio Mandarina',
    domain: 'estudiomandarina.es',
    native: 'es',
    lang: 'es-ES',
    language: 'Spanish',
    tone: 'Playful, confident',
    fonts: 'Fraunces · Work Sans',
    colors: ['#E4572E', '#14131A', '#FBEDE4'],
    site: { pages: ['Inicio', 'Proyectos', 'Servicios', 'Estudio', 'Contacto'], hero: 'Diseño de marca en Valencia.', cta: 'Hablemos', services: ['Identidad', 'Packaging', 'Web'], bg: '#FBEDE4', ink: '#14131A', accent: '#E4572E' },
    services: ['Brand identity', 'Packaging', 'Web design'],
    idea: { kind: 'Strength', title: 'Good brands stand out' },
    designs: ['Deep Forest Statement', 'Soft Mint Statement', 'Industrial Backdrop Type'],
    when: 'Mié, 12:00',
    posts: {
      es: { headline: 'Las buenas marcas se notan.', caption: 'Una marca clara lo hace todo más fácil. Así construimos la identidad de cada cliente, paso a paso.', tags: '#branding #diseño #valencia' },
      en: { headline: 'Good brands stand out.', caption: 'A clear brand makes everything easier. This is how we build each client’s identity, step by step.', tags: '#branding #design #valencia' },
      pt: { headline: 'As boas marcas notam-se.', caption: 'Uma marca clara torna tudo mais fácil. É assim que construímos a identidade de cada cliente, passo a passo.', tags: '#branding #design #valencia' },
      fr: { headline: 'Les bonnes marques se voient.', caption: 'Une marque claire rend tout plus simple. Voici comment nous construisons l’identité de chaque client, étape par étape.', tags: '#branding #design #valence' },
    },
  },
]

const postSrc = (brand, code) => `/landing/posts/demo-${brand.key}-${code}.webp`
const designSrc = (brand, i) => `/landing/posts/design-${brand.key}-${i}.webp`
const logoSrc = (brand, tone = '') => `/landing/brands/${brand.key}${tone}.svg`
const langOf = (brand, code) => (code === brand.native ? brand.lang : LANGUAGES.find(l => l.code === code)?.lang || code)

/** The five steps and how long each plays. Times inside a step are ms from its start. */
const STEPS = [
  { title: 'Paste your website', text: 'One address is all Batkle needs to start.', ms: 3000 },
  { title: 'Batkle reads it', text: 'Up to five pages, in about a minute.', ms: 4200 },
  { title: 'Your brand profile', text: 'Logo, colours, services and tone of voice, all editable.', ms: 3400 },
  { title: 'An idea and a design', text: 'Ideas come from your services and projects, in the designs you pick.', ms: 3800 },
  { title: 'The finished post', text: 'In your language, or any other. Edit anything, then approve it.', ms: 6000 },
]
const LAST = STEPS.length - 1
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const label = 'text-[11.5px] font-bold uppercase tracking-[0.14em] text-bk-muted'

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

function useIsMac() {
  const [mac, setMac] = useState(false)
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)), [])
  return mac
}

/** Fades and lifts its content in once `show` turns true. */
function Appear({ show, className = '', children }) {
  return (
    <div className={cn('transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none', show ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0', className)}>
      {children}
    </div>
  )
}

/** A pointer that glides onto its parent's centre and clicks. Hidden with reduced motion. */
function Cursor({ show, arrived, click, from = [80, 64] }) {
  if (!show) return null
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 z-20 motion-reduce:hidden"
      style={{ transform: arrived ? 'translate(0, 0)' : `translate(${from[0]}px, ${from[1]}px)`, transition: `transform 650ms ${EASE}` }}
    >
      <svg width="20" height="22" viewBox="0 0 20 22" className={cn('drop-shadow-[0_2px_3px_rgba(0,0,0,0.3)] transition-transform duration-150', click && 'scale-90')}>
        <path d="M2 1.5 L2 17.5 L6.4 13.6 L9.3 20.2 L12.4 18.8 L9.6 12.4 L15.6 12.4 Z" fill="#14131A" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      {click && <span className="absolute -left-2.5 -top-2.5 size-6 rounded-full border-2 border-bk-butter motion-safe:animate-[bk-ripple_0.6s_ease-out_forwards]" />}
    </span>
  )
}

function WebsitePanel({ brand, t, flip }) {
  const mac = useIsMac()
  const live = Number.isFinite(t)
  const pasted = t >= 800
  const clicked = t >= 2150
  return (
    <div className="mx-auto w-full max-w-[540px]">
      <div className="motion-safe:animate-bk-rise">
        <p className={label}>Step 1 of 4 · Website</p>
        <p className="mt-2 font-bk-display text-[26px] font-bold leading-tight tracking-[-0.03em] sm:text-[30px]">Let’s add your first brand</p>
      </div>
      <div className="relative mt-12">
        {live && t >= 400 && t < 1500 && (
          <span aria-hidden="true" className="absolute -top-10 right-[38%] flex gap-1 motion-safe:animate-bk-pop">
            {[mac ? '⌘' : 'Ctrl', 'V'].map(key => (
              <kbd
                key={key}
                className={cn(
                  'inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-bk-field bg-bk-surface px-1.5 font-sans text-[12.5px] font-bold transition-[transform,box-shadow] duration-150',
                  t >= 700 ? 'translate-y-[2px] shadow-none' : 'shadow-[0_2px_0_rgb(var(--bk-field))]',
                )}
              >
                {key}
              </kbd>
            ))}
          </span>
        )}
        <div className="flex items-center gap-2 rounded-xl border-2 border-bk-fg bg-bk-surface p-1.5 pl-3.5 sm:pl-4">
          <Globe aria-hidden="true" className="size-5 shrink-0 text-bk-muted" />
          <span className="min-w-0 flex-1 truncate text-[15px] sm:text-[17px]">
            {pasted
              ? <span ref={flip('url')} className={cn('inline-block rounded-[4px] px-0.5 transition-colors duration-700', live && t < 1350 ? 'bg-bk-butter/60' : 'bg-transparent')}>{brand.domain}</span>
              : <span className="text-bk-muted/80">yourbrand.com</span>}
            {!pasted && <span aria-hidden="true" className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-bk-fg motion-safe:animate-bk-blink" />}
          </span>
          <span className="relative shrink-0">
            <span
              className={cn(
                'inline-flex h-10 items-center gap-1.5 rounded-lg bg-bk-ink px-3 text-[14px] font-bold text-bk-butter transition-[transform,box-shadow] duration-200 sm:h-11 sm:px-4 sm:text-[15px] dark:bg-bk-butter dark:text-bk-ink',
                clicked && 'scale-[0.96] shadow-[0_0_0_4px_rgb(255_216_77/0.55)]',
              )}
            >
              {clicked && live ? <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
              Start research
              {!(clicked && live) && <ArrowRight aria-hidden="true" className="size-4" />}
            </span>
            <Cursor show={live && t >= 1250} arrived={t >= 1400} click={clicked} from={[60, 70]} />
          </span>
        </div>
      </div>
      <p className="mt-2.5 text-[14px] text-bk-muted">Takes about a minute.</p>
    </div>
  )
}

/** The brand's own website, as Batkle reads it: a scan line passes and tags what it finds. */
function SiteMock({ brand, t, running, flip }) {
  const at = ms => t >= ms
  const live = Number.isFinite(t)
  const { site } = brand
  const glow = (from, to) => (at(from) && !at(to) ? 'shadow-[0_0_0_2px_#FFD84D]' : 'shadow-[0_0_0_0_transparent]')
  const tag = (show, text) => (
    <span className={cn('whitespace-nowrap rounded-full bg-bk-butter px-1.5 py-px text-[9.5px] font-bold text-bk-ink transition-[opacity,transform] duration-300 motion-reduce:transition-none', show ? 'scale-100 opacity-100' : 'scale-75 opacity-0')}>
      {text}
    </span>
  )
  return (
    <div aria-hidden="true" lang={brand.lang} className="relative overflow-hidden rounded-xl bg-white text-[#14131A] shadow-bk-card ring-1 ring-black/10">
      <div className="flex items-center gap-2 border-b border-black/10 bg-[#F3F2EF] px-3 py-2">
        <span className="flex gap-1">{['#FF5F57', '#FEBC2E', '#28C840'].map(c => <span key={c} className="size-2 rounded-full" style={{ backgroundColor: c }} />)}</span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-white px-2 py-0.5 text-center text-[10.5px] text-black/60">
          <span ref={flip('url')} className="inline-block">{brand.domain}</span>
        </span>
      </div>
      <div className="px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5">
            <img ref={flip('logo')} src={logoSrc(brand)} alt="" className={cn('h-5 w-auto rounded-[3px] transition-shadow duration-300', glow(650, 1350))} />
            {tag(at(650), 'Logo')}
          </span>
          <span className="hidden gap-2.5 text-[10px] font-semibold text-black/70 sm:flex">
            {site.pages.map((page, i) => (
              <span key={page} className="relative">
                {page}
                <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left rounded-full bg-bk-butter transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${at(500 + i * 260) ? 1 : 0})` }} />
              </span>
            ))}
          </span>
        </div>
        <div className="mt-3 rounded-lg p-3 sm:p-3.5" style={{ backgroundColor: site.bg }}>
          <div className="flex items-start justify-between gap-2">
            <p className={cn('max-w-[14em] rounded-[3px] text-[15px] font-bold leading-tight transition-shadow duration-300 sm:text-[17px]', glow(1250, 1900))} style={{ color: site.ink }}>{site.hero}</p>
            {tag(at(1250), 'Tone of voice')}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="rounded-md px-2.5 py-1 text-[10.5px] font-bold text-white" style={{ backgroundColor: site.accent }}>{site.cta}</span>
            <span className="flex items-center gap-1.5">
              {tag(at(1900), 'Colours')}
              <span className={cn('flex gap-1 rounded-full p-0.5 transition-shadow duration-300', glow(1900, 2500))}>
                {brand.colors.map((color, i) => <span key={color} ref={flip(`color-${i}`)} className="size-3.5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: color }} />)}
              </span>
            </span>
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className={cn('grid flex-1 grid-cols-3 gap-1.5 rounded-md transition-shadow duration-300', glow(2500, 3100))}>
            {site.services.map(service => <span key={service} className="truncate rounded-md bg-black/[0.045] px-2 py-2 text-[10px] font-semibold leading-tight">{service}</span>)}
          </span>
          {tag(at(2500), 'Services')}
        </div>
      </div>
      {live && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full motion-reduce:hidden" style={{ animation: 'bk-scan 2.8s linear 0.3s both', animationPlayState: running ? 'running' : 'paused' }}>
          <div className="h-14 bg-gradient-to-b from-transparent to-[#FFD84D]/25" />
          <div className="h-[2px] bg-bk-butter shadow-[0_0_10px_#FFD84D]" />
        </div>
      )}
    </div>
  )
}

function ResearchPanel({ brand, t, running, flip }) {
  const rows = RESEARCH_STEPS
  const finished = Math.max(0, Math.min(rows.length, Math.floor((t - 450) / 560) + 1))
  const done = finished >= rows.length
  return (
    <div className="grid w-full items-center gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8">
      <SiteMock brand={brand} t={t} running={running} flip={flip} />
      <div className="motion-safe:animate-bk-rise">
        <p className={label}>Step 2 of 4 · Research</p>
        <p className="mt-1.5 font-bk-display text-[21px] font-bold leading-tight tracking-[-0.03em] sm:text-[24px]">{done ? 'Your brand is ready to review' : 'Reading your website'}</p>
        <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-bk-line" aria-hidden="true">
          {done ? <div className="h-full w-full bg-bk-butter" /> : <div className="h-full w-2/5 rounded-full bg-bk-butter motion-safe:animate-bk-indeterminate motion-reduce:w-full" />}
        </div>
        <ol className="mt-3.5 space-y-2">
          {rows.map((row, i) => {
            const state = i < finished ? 'done' : i === finished ? 'active' : 'pending'
            return (
              <li key={row.id} className={cn('flex items-center gap-2.5 text-[13.5px] transition-colors duration-300', state === 'pending' ? 'text-bk-muted/70' : 'text-bk-fg', state === 'active' && 'font-semibold')}>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300',
                    state === 'done' && 'border-transparent bg-bk-fg text-bk-bg',
                    state === 'active' && 'border-bk-fg',
                    state === 'pending' && 'border-bk-field',
                  )}
                >
                  {state === 'done' && <Check className="size-3" strokeWidth={3} />}
                  {state === 'active' && <Loader2 className="size-3 motion-safe:animate-spin" />}
                </span>
                <span className="min-w-0 truncate">{row.label(brand.domain)}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

function ProfileRow({ show, name, children }) {
  return (
    <Appear show={show}>
      <div className="flex items-center justify-between gap-4 border-b border-bk-line py-2.5 text-[14.5px]">
        <dt className="text-bk-muted">{name}</dt>
        <dd className="min-w-0 text-right font-bold">{children}</dd>
      </div>
    </Appear>
  )
}

function ProfilePanel({ brand, t, flip }) {
  const at = ms => t >= ms
  const versions = [
    { ground: 'bg-white ring-1 ring-inset ring-bk-ink/10', src: logoSrc(brand), img: 'h-5 w-auto max-w-full' },
    { ground: 'bg-[#16151C] dark:ring-1 dark:ring-inset dark:ring-white/15', src: logoSrc(brand, '-dark'), img: 'h-5 w-auto max-w-full' },
    { ground: 'bg-bk-alt ring-1 ring-inset ring-bk-line', src: logoSrc(brand, '-mark'), img: 'size-7' },
  ]
  return (
    <div className="grid w-full items-center gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:gap-8">
      <div>
        <p className={cn(label, 'motion-safe:animate-bk-rise')}>Step 3 of 4 · Review</p>
        <div className="mt-3 flex aspect-[2/1] items-center justify-center rounded-xl bg-white px-6 ring-1 ring-inset ring-bk-ink/10 md:aspect-[16/10] dark:bg-[#F7F5F0]">
          <img ref={flip('logo')} src={logoSrc(brand)} alt={`${brand.name} logo`} className="h-12 w-auto max-w-full sm:h-14" />
        </div>
        <Appear show={at(300)} className="mt-3">
          <p className="text-[12.5px] font-semibold text-bk-muted">Logo versions for light and dark posts</p>
        </Appear>
        <div className="mt-2 grid grid-cols-3 gap-2 [perspective:600px]" aria-hidden="true">
          {versions.map((v, i) => (
            <span
              key={v.src}
              className={cn('flex h-11 items-center justify-center rounded-lg px-2 motion-reduce:transition-none', v.ground)}
              style={{ transform: at(450 + i * 160) ? 'rotateY(0deg)' : 'rotateY(85deg)', opacity: at(450 + i * 160) ? 1 : 0, transition: `transform 550ms ${EASE}, opacity 300ms` }}
            >
              <img src={v.src} alt="" className={v.img} />
            </span>
          ))}
        </div>
      </div>
      <div>
        <Appear show={at(150)}>
          <p className="font-bk-display text-[24px] font-bold leading-tight tracking-[-0.03em]">{brand.name}</p>
        </Appear>
        <p className="mt-0.5 text-[14px] text-bk-muted"><span ref={flip('url')} className="inline-block">{brand.domain}</span></p>
        <dl className="mt-3">
          <div className="flex items-center justify-between gap-4 border-b border-bk-line py-2.5 text-[14.5px]">
            <dt className="text-bk-muted">Colours</dt>
            <dd className="flex gap-1.5">
              {brand.colors.map((color, i) => <span key={color} ref={flip(`color-${i}`)} className="size-6 rounded-full ring-1 ring-inset ring-black/15 dark:ring-white/30" style={{ backgroundColor: color }} />)}
            </dd>
          </div>
          <ProfileRow show={at(600)} name="Fonts">{brand.fonts}</ProfileRow>
          <ProfileRow show={at(850)} name="Post language">{brand.language}</ProfileRow>
          <ProfileRow show={at(1100)} name="Tone of voice">{brand.tone}</ProfileRow>
        </dl>
        <Appear show={at(1350)} className="mt-3">
          <p className="text-[14.5px] text-bk-muted">Services</p>
        </Appear>
        <p className="mt-1.5 flex flex-wrap gap-1.5">
          {brand.services.map((service, i) => (
            <span key={service} className={cn('rounded-[6px] bg-bk-chip px-2 py-0.5 text-[12.5px] font-bold transition-[opacity,transform] duration-300 motion-reduce:transition-none', at(1450 + i * 150) ? 'scale-100 opacity-100' : 'scale-75 opacity-0')}>
              {service}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}

function IdeaPanel({ brand, t, flip }) {
  const at = ms => t >= ms
  const live = Number.isFinite(t)
  const title = brand.idea.title
  const typed = live ? title.slice(0, Math.max(0, Math.floor((t - 250) / 30))) : title
  const picked = at(2950)
  // The three designs arrive as a stacked hand, then fan out into their places.
  const stack = ['translateX(calc(100% + 0.75rem)) rotate(-7deg) scale(0.92)', 'rotate(3deg) scale(0.92)', 'translateX(calc(-100% - 0.75rem)) rotate(8deg) scale(0.92)']
  return (
    <div className="mx-auto w-full max-w-[600px]">
      <p className={cn(label, 'motion-safe:animate-bk-rise')}>Creation · Idea</p>
      <div className="mt-3 rounded-xl bg-bk-alt p-4 motion-safe:animate-bk-rise">
        <p className="flex items-center gap-2 text-[12.5px] text-bk-muted">
          <span className="rounded-[5px] bg-bk-chip px-2 py-0.5 text-[12px] font-bold text-bk-fg">{brand.idea.kind}</span>
          From your {brand.idea.kind === 'Strength' ? 'strengths' : 'services'}: {brand.services[0]}
        </p>
        <p className="mt-2 min-h-[1.3em] font-bk-display text-[19px] font-bold leading-snug tracking-[-0.02em] sm:text-[21px]">
          <span ref={flip('idea')} className="inline-block">{typed}</span>
          {live && typed.length < title.length && <span aria-hidden="true" className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-bk-fg motion-safe:animate-bk-blink" />}
        </p>
      </div>
      <Appear show={at(1050)} className="mt-6">
        <p className="text-[13px] font-semibold text-bk-muted">Your designs</p>
      </Appear>
      <ul className="mt-2.5 grid grid-cols-3 gap-2.5 sm:gap-3">
        {brand.designs.map((name, i) => {
          const chosen = i === 0
          const dealt = at(1550 + i * 110)
          return (
            <li
              key={name}
              className="relative min-w-0 motion-reduce:transition-none"
              style={{ transform: dealt ? 'none' : stack[i], opacity: at(1150) ? 1 : 0, zIndex: 3 - i, transition: `transform 650ms ${EASE}, opacity 250ms` }}
            >
              <span
                className={cn(
                  'relative block overflow-hidden rounded-lg bg-bk-surface p-1 shadow-bk-card transition-[box-shadow,opacity,transform] duration-300',
                  picked && chosen && '-translate-y-1 ring-2 ring-bk-butter',
                  picked && !chosen && 'opacity-55',
                )}
              >
                <img ref={chosen ? flip('post') : undefined} src={designSrc(brand, i)} alt="" width={220} height={275} className="block aspect-[4/5] w-full rounded-md object-cover" />
                <span
                  aria-hidden="true"
                  className={cn('absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-bk-butter text-bk-ink transition-[opacity,transform] duration-300 motion-reduce:transition-none', picked && chosen ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}
                >
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              </span>
              <span className="mt-1.5 block truncate text-[11.5px] font-bold">{name}</span>
              {chosen && <Cursor show={live && t >= 2150} arrived={t >= 2300} click={at(2900)} from={[110, 90]} />}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function PostPanel({ brand, t, flip, code, setCode }) {
  const at = ms => t >= ms
  const live = Number.isFinite(t)
  const stage = (start, end) => (t >= end ? 'done' : t >= start ? 'active' : 'pending')
  const steps = [{ key: 'content', state: stage(0, 1300) }, { key: 'visuals', state: stage(1300, 2600) }, { key: 'build', state: stage(2600, 3700) }]
  const built = at(2600)
  const ready = at(3700)
  const approved = at(5000)
  const post = brand.posts[code]
  const lang = langOf(brand, code)
  return (
    <div className="grid w-full items-center gap-5 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[minmax(0,290px)_minmax(0,1fr)]">
      <div className="relative mx-auto w-full max-w-[190px] sm:max-w-none">
        <div ref={flip('post')} className="relative aspect-[4/5] overflow-hidden rounded-xl bg-bk-alt shadow-bk-card">
          {/* While it is made, the post comes into focus; then the build line reveals the finished image. */}
          <img
            src={postSrc(brand, brand.native)}
            alt=""
            className="absolute inset-0 size-full scale-[1.08] object-cover"
            style={{ filter: `blur(${at(1300) ? 5 : 16}px) saturate(${at(1300) ? 0.9 : 0.5})`, transition: `filter 1200ms ${EASE}` }}
          />
          <img
            key={code}
            src={postSrc(brand, code)}
            alt={`Instagram post for ${brand.name}: ${post.headline}`}
            width={760}
            height={950}
            lang={lang}
            className={cn('absolute inset-0 size-full object-cover', code !== brand.native && 'motion-safe:animate-[bk-swap_0.45s_ease-out]')}
            style={{ clipPath: built ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)', transition: live ? 'clip-path 1000ms linear' : 'none' }}
          />
          {live && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-full motion-reduce:hidden" style={{ transform: built ? 'translateY(100%)' : 'translateY(0)', opacity: built && !ready ? 1 : 0, transition: 'transform 1000ms linear, opacity 200ms' }}>
              <div className="h-[2px] bg-bk-butter shadow-[0_0_12px_#FFD84D]" />
            </div>
          )}
        </div>
        {/* Outside the frame, so it never covers the post's own logo in a corner. */}
        <span className={cn('absolute -right-2.5 -top-2.5 flex size-8 items-center justify-center rounded-full bg-bk-butter text-bk-ink shadow-md ring-4 ring-bk-surface transition-[opacity,transform] duration-300 motion-reduce:transition-none', ready ? 'scale-100 opacity-100' : 'scale-50 opacity-0')} aria-hidden="true">
          <Check className="size-4" strokeWidth={3} />
        </span>
      </div>
      <div className="min-w-0">
        <p className={label}>{ready ? 'Post ready · Single' : 'Making your post'}</p>
        <p className="mt-1.5 font-bk-display text-[20px] font-bold leading-snug tracking-[-0.02em] sm:text-[23px]">
          <span ref={flip('idea')} className="inline-block">{brand.idea.title}</span>
        </p>
        <StageBar steps={steps} className="mt-3.5" />
        <Appear show={ready} className="mt-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="text-[12.5px] font-semibold text-bk-muted">Post language</span>
            <div className="inline-flex max-w-full overflow-x-auto rounded-xl border border-bk-field bg-bk-surface p-0.5 [scrollbar-width:none]" role="group" aria-label="Post language">
            {LANGUAGES.map(l => (
              <button
                key={l.code}
                type="button"
                aria-pressed={code === l.code}
                onClick={() => setCode(l.code)}
                className={cn(
                  'h-7 shrink-0 rounded-lg px-2.5 text-[12.5px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg',
                  code === l.code ? 'bg-bk-fg font-bold text-bk-bg' : 'text-bk-fg hover:bg-bk-alt',
                )}
              >
                {l.label}
              </button>
            ))}
            </div>
          </div>
        </Appear>
        <Appear show={at(3900)} className="mt-3.5">
          <p key={code} lang={lang} className="text-[14px] leading-[1.55] motion-safe:animate-[bk-swap_0.45s_ease-out]">{post.caption}</p>
          <p lang={lang} className="mt-1 flex flex-wrap gap-x-1.5 text-[13px] text-bk-muted">
            {post.tags.split(' ').map((tag, i) => (
              <span key={`${code}-${tag}`} className={cn('transition-[opacity,transform] duration-300 motion-reduce:transition-none', at(4050 + i * 120) ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0')}>{tag}</span>
            ))}
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2" aria-hidden="true">
            <span className="relative">
              <span className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-bold transition-colors duration-300', approved ? 'bg-bk-fg text-bk-bg' : 'bg-bk-butter text-bk-ink')}>
                <Check className="size-3.5" strokeWidth={3} />{approved ? 'Approved' : 'Approve'}
              </span>
              <Cursor show={live && t >= 4300} arrived={t >= 4450} click={at(4950)} from={[90, 50]} />
            </span>
            <span
              className={cn('inline-flex h-8 items-center gap-1.5 rounded-full bg-bk-chip px-3 text-[12.5px] font-bold transition-[opacity,transform] duration-500 motion-reduce:transition-none', at(5150) ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0')}
            >
              <CalendarClock className="size-3.5" />Scheduled · {brand.when} · <PlatformIcon id="instagram" className="size-3.5" />
            </span>
          </div>
        </Appear>
      </div>
    </div>
  )
}

const PANELS = [WebsitePanel, ResearchPanel, ProfilePanel, IdeaPanel, PostPanel]

/** A step's progress line: full once done, filling while it plays (paused with the demo), empty before. */
function Fill({ state, ms, running, playKey }) {
  if (state === 'done') return <span className="block h-full w-full rounded-full bg-bk-fg" />
  if (state !== 'active') return null
  return (
    <span
      key={playKey}
      className="block h-full w-full origin-left rounded-full bg-bk-fg"
      style={{ animation: `bk-fill ${ms}ms linear both`, animationPlayState: running ? 'running' : 'paused' }}
    />
  )
}

/**
 * The flow from a website to a finished post, played for a sample brand. Steps hand over to each other: the address
 * moves into the website, the logo, colours and address move from the website into the profile, and the picked design
 * grows into the post (FLIP animations on elements tagged with `flip(name)`). It plays once on screen, pauses off
 * screen, and can be paused, replayed or stepped through. The finished post can be switched to other languages.
 * With reduced motion it opens on the finished post and every step shows its end state.
 */
export default function PostFlow() {
  const root = useRef(null)
  const reduced = useReducedMotion()
  const [brandIndex, setBrandIndex] = useState(0)
  const [step, setStep] = useState(0)
  const [t, setT] = useState(0)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState(false)
  const [playKey, setPlayKey] = useState(0)
  const [code, setCode] = useState(BRANDS[0].native)
  const brand = BRANDS[brandIndex]
  const running = visible && !paused && !done && !reduced

  // Elements that carry over from one step to the next, by name, and where they were before the step changed.
  const flipEls = useRef(new Map())
  const flipFrom = useRef(null)
  const flip = name => el => { if (el) flipEls.current.set(name, el) }

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reduced) { setStep(LAST); setDone(true) }
  }, [reduced])

  const changeStep = next => {
    flipFrom.current = reduced ? null : new Map([...flipEls.current].filter(([, el]) => el.isConnected).map(([name, el]) => [name, el.getBoundingClientRect()]))
    setStep(next)
    setT(0)
    setPlayKey(k => k + 1)
  }

  // Each carried-over element starts where it was and glides into its new place.
  useLayoutEffect(() => {
    const from = flipFrom.current
    flipFrom.current = null
    if (!from) return
    for (const [name, el] of flipEls.current) {
      const a = from.get(name)
      if (!a || !el.isConnected) continue
      const b = el.getBoundingClientRect()
      if (!b.width || !b.height || !a.width || !a.height) continue
      const transform = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`
      el.animate([{ transformOrigin: 'top left', transform }, { transformOrigin: 'top left', transform: 'none' }], { duration: 700, easing: EASE })
    }
  }, [step])

  // One clock for the playing step; it resumes from where a pause left it.
  useEffect(() => {
    if (!running) return
    const started = performance.now() - t
    const id = setInterval(() => {
      const elapsed = performance.now() - started
      if (elapsed < STEPS[step].ms) return setT(elapsed)
      if (step < LAST) changeStep(step + 1)
      else { setT(STEPS[step].ms); setDone(true) }
    }, 90)
    return () => clearInterval(id)
  }, [running, step, brandIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  // The images the later steps show, fetched while the first steps play; the other languages once the post is shown.
  useEffect(() => {
    if (!visible) return
    const languages = step === LAST ? LANGUAGES.map(l => l.code) : [brand.native]
    const sources = [...languages.map(code => postSrc(brand, code)), ...brand.designs.map((_, i) => designSrc(brand, i)), logoSrc(brand), logoSrc(brand, '-dark'), logoSrc(brand, '-mark')]
    for (const src of sources) {
      const image = new Image()
      image.src = src
    }
  }, [visible, brand, step])

  const start = index => {
    flipFrom.current = null
    setBrandIndex(index)
    setCode(BRANDS[index].native)
    setStep(reduced ? LAST : 0)
    setT(0)
    setDone(reduced)
    setPaused(false)
    setPlayKey(k => k + 1)
  }
  const go = i => {
    changeStep(i)
    setDone(reduced)
  }

  const shownT = reduced || done ? Infinity : t
  const stateOf = i => (i < step || (i === step && (done || reduced)) ? 'done' : i === step ? 'active' : 'pending')
  const Panel = PANELS[step]

  return (
    <div ref={root} className="mt-9" role="region" aria-label="Demo: from a website to a finished post">
      {/* On phones the businesses scroll sideways in one row, so the pause button stays beside them. */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 gap-1 overflow-x-auto rounded-xl border border-bk-field bg-bk-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Type of business">
          {BRANDS.map((b, i) => (
            <button
              key={b.key}
              type="button"
              aria-pressed={brandIndex === i}
              onClick={() => start(i)}
              className={cn(
                'h-10 shrink-0 whitespace-nowrap rounded-lg px-3.5 text-[14px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg sm:px-4 sm:text-[14.5px]',
                brandIndex === i ? 'bg-bk-fg font-bold text-bk-bg' : 'text-bk-fg hover:bg-bk-alt',
              )}
            >
              {b.tab}
            </button>
          ))}
        </div>
        {!reduced && (
          <button
            type="button"
            onClick={() => (done ? start(brandIndex) : setPaused(p => !p))}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-3 text-[14px] font-bold text-bk-fg/80 transition-colors hover:text-bk-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg"
          >
            {done ? <RotateCcw aria-hidden="true" className="size-4" /> : paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
            {done ? 'Replay' : paused ? 'Play' : 'Pause'}
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
        <ol className="hidden lg:block">
          {STEPS.map((s, i) => {
            const state = stateOf(i)
            return (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === step ? 'step' : undefined}
                  className={cn('group flex w-full gap-3.5 rounded-xl px-3 py-3 text-left transition-[background-color,box-shadow] focus-visible:outline focus-visible:outline-2 focus-visible:outline-bk-fg', i === step ? raisedClass : 'hover:bg-bk-surface/60')}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full border text-[12.5px] font-bold tabular-nums transition-colors duration-300',
                      state === 'done' && 'border-transparent bg-bk-fg text-bk-bg',
                      state === 'active' && 'border-transparent bg-bk-butter text-bk-ink',
                      state === 'pending' && 'border-bk-field text-bk-muted',
                    )}
                  >
                    {state === 'done' && i !== step ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[15.5px] font-bold leading-snug', state === 'pending' && 'text-bk-fg/60')}>{s.title}</span>
                    <span className={cn('grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none', i === step ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                      <span className="overflow-hidden">
                        <span className="mt-1 block text-[14px] leading-snug text-bk-muted">{s.text}</span>
                        <span className="mt-2.5 block h-[3px] overflow-hidden rounded-full bg-bk-field" aria-hidden="true">
                          <Fill state={state} ms={s.ms} running={running} playKey={playKey} />
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>

        <div className="min-w-0">
          <div className="mb-4 lg:hidden">
            <ol className="grid grid-cols-5 gap-1.5">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${s.title}`} className="block w-full py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-bk-fg">
                    <span className="block h-[3px] overflow-hidden rounded-full bg-bk-field" aria-hidden="true">
                      <Fill state={stateOf(i)} ms={s.ms} running={running} playKey={playKey} />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-1.5 text-[15px] font-bold">{step + 1} · {STEPS[step].title}</p>
            <p className="mt-0.5 text-[14px] leading-snug text-bk-muted">{STEPS[step].text}</p>
          </div>

          {/* Tall enough for the tallest step, so the page below never moves while the demo plays. */}
          <div className="relative flex min-h-[700px] items-center overflow-hidden rounded-2xl bg-bk-surface bg-[radial-gradient(rgb(var(--bk-line))_1px,transparent_1px)] p-5 shadow-bk-card [background-size:18px_18px] sm:min-h-[540px] sm:p-8 lg:min-h-[520px]">
            <div key={`${brandIndex}-${step}`} className="flex w-full">
              <Panel brand={brand} t={shownT} running={running} flip={flip} code={code} setCode={setCode} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
