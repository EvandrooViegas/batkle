import Link from 'next/link'
import { ArrowRight, Check, Plus, X } from 'lucide-react'
import LandingHeader from './LandingHeader'
import HeroPosts from './HeroPosts'
import PostFlow from './PostFlow'
import { ApiMock, CutoutMock, EditorMock, LanguagePair } from './FeatureVisuals'
import AppPreview from './AppPreview'
import { PlatformIcon } from '@/components/app/schedule/platforms'
import ScrollReveal from './ScrollReveal'
import SmoothScroll from './SmoothScroll'
import PricingPlans from './PricingPlans'
import NewsletterForm from './NewsletterForm'
import { CONTACT, PLANS } from '@/lib/billing/plans'
import { contactHref } from '@/lib/client/billing'
import { creditFaqAnswer, creditPackNote, heroOffer, newsletterBlurb, newsletterTitle, pricingFaqAnswer, pricingIntro, trialNote } from './pricingText'
import {
  BatkleLogo,
  Card,
  CardTitle,
  Container,
  Eyebrow,
  HangingBat,
  Section,
  SectionTitle,
  arrowClass,
  buttonClass,
  cn,
  reveal,
} from './brand'

const START_HREF = '/app'

const AUDIENCES = [
  {
    title: 'Small businesses',
    body: 'Stay visible on Instagram without hiring a designer. Batkle already knows your services and your projects.',
  },
  {
    title: 'Agencies',
    body: 'Give every client their own workspace, brand profile and look, and keep each one consistent from post to post.',
  },
  {
    title: 'Marketers',
    body: 'Go from idea to a finished carousel in one click and keep your time for strategy.',
  },
]

const WITHOUT = [
  'Brief a designer for every post',
  'Write every caption from scratch',
  'Watch the brand look drift from post to post',
  'Go quiet when the week gets busy',
]
const WITH = [
  'Paste your website once',
  'Pick the designs you like',
  'Get on-brand posts in one click',
  'Edit anything you want',
  'Approve and schedule them for Instagram and TikTok',
]

// Real customers only: { quote: '…', by: 'Name, role, company' }. The section stays off the page while this is empty.
const QUOTES = []

const FAQS = [
  {
    q: 'How does Batkle learn my brand?',
    a: 'Paste your website URL. Batkle reads up to five pages and builds a brand profile with your services, projects, audience, tone of voice, language, colors, fonts and logo. You can edit every part of it.',
  },
  {
    q: "What if I don't have a website?",
    a: 'Set up your brand by hand instead: add its name and post language, then describe your services, audience, colors and fonts in the brand profile.',
  },
  {
    q: 'Can I edit the posts it creates?',
    a: 'Yes. Every text, shape, image and logo stays editable in the canvas editor. The AI drafts, you decide.',
  },
  {
    q: 'Which languages does it write in?',
    a: "Your brand's language, picked up from your website. A business in Lisbon gets European Portuguese, not a translation. You can change it in the brand profile.",
  },
  {
    q: 'Does every post look the same?',
    a: 'No. Each design in the Design Library is a visual language learned from real posts, not a fixed template, so every post varies while keeping one recognizable look.',
  },
  {
    q: 'Can I use my own photos?',
    a: `Yes. Add them when you write a post or story idea: up to ${PLANS.free.photosPerPost} photos a post on Free, ${PLANS.pro.photosPerPost} on Pro and ${PLANS.business.photosPerPost} on Business. Batkle puts each one on the slide it fits, alongside stock photos and AI cutouts.`,
  },
  {
    q: 'Can Batkle post to Instagram and TikTok for me?',
    a: "You approve posts and schedule them for Instagram, TikTok or both. Batkle doesn't publish on its own yet: when a post is due, the Schedule page has its slides ready to download and its caption ready to copy.",
  },
  {
    q: 'Can I manage more than one brand?',
    a: 'Yes. Each brand gets its own profile, designs, ideas, gallery and schedule, and you switch between them from the sidebar. Agencies give every client their own.',
  },
  {
    q: 'How much does it cost?',
    a: pricingFaqAnswer(),
  },
  {
    q: 'What is a credit?',
    a: creditFaqAnswer(),
  },
  {
    q: 'What if a post fails?',
    a: "If a post can't be made, its credits come back to your account automatically. You don't need to ask.",
  },
  {
    q: 'Is there an API?',
    a: 'Yes. Send the Batkle API a post or a carousel as JSON (its text, images, shapes and gradients) and it sends back the finished images, for one credit each. Developers, in the menu, has the docs.',
  },
]

// Full paths, so the footer also works on the other pages that share it (such as /developers).
const FOOTER_LINKS = [
  {
    title: 'Product',
    links: [
      ['How it works', '/#how-it-works'],
      ['Features', '/#features'],
      ['Pricing', '/#pricing'],
      ['FAQ', '/#faq'],
    ],
  },
  {
    title: 'Developers',
    links: [
      ['API docs', '/developers'],
      ['API & usage', '/developers/dashboard'],
    ],
  },
  {
    title: 'Company',
    links: [
      // NEXT_PUBLIC_CONTACT_EMAIL, once it is set.
      ['Contact', contactHref() || '#'],
      ['Terms', '/terms'],
      ['Privacy', '/privacy'],
      ['Refunds', '/refunds'],
    ],
  },
]


function WebsiteForm() {
  // A plain GET form, so it works before hydration: /app?website=...
  return (
    <form
      action={START_HREF}
      method="get"
      className="mx-auto mt-8 flex w-full max-w-[520px] items-center gap-2 rounded-xl border-2 border-bk-fg bg-bk-surface p-1.5 pl-4 transition-shadow focus-within:shadow-[0_0_0_4px_rgb(255_216_77/0.55)] motion-safe:animate-bk-enter sm:p-2 sm:pl-5 lg:mx-0"
      style={{ animationDelay: '280ms' }}
    >
      <label htmlFor="bk-hero-website" className="sr-only">
        Your website
      </label>
      <input
        id="bk-hero-website"
        name="website"
        type="text"
        inputMode="url"
        autoComplete="url"
        spellCheck={false}
        placeholder="yourwebsite.com"
        className="h-11 sm:h-[52px] min-w-0 flex-1 bg-transparent text-[16px] text-bk-fg outline-none placeholder:text-bk-muted/80 sm:text-[18px]"
      />
      <button
        type="submit"
        className="h-11 sm:h-[52px] shrink-0 rounded-lg bg-bk-ink px-3.5 text-[15px] min-[380px]:px-4 min-[380px]:text-[16px] font-bold text-bk-butter transition-[background-color,transform] duration-200 hover:bg-black active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg dark:bg-bk-butter dark:text-bk-ink dark:hover:bg-[#FFCD24] sm:px-6 sm:text-[17px]"
      >
        Add your brand
      </button>
    </form>
  )
}

/**
 * The hero: what Batkle does, the website field and what it costs to start, beside posts it made from a website
 * (HeroPosts, over a sun in the brand's colour). A faint dot grid fills the right side, fading out behind the text. The
 * section runs up behind the floating header (64 px, 72 px from sm).
 */
function Hero() {
  return (
    <section className="relative -mt-16 overflow-hidden bg-bk-bg sm:-mt-[72px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(var(--bk-field))_1.2px,transparent_1.2px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,transparent,black_40%,black_70%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent_30%,black_75%)]"
      />
      <Container className="relative grid items-center gap-10 pb-14 pt-[calc(64px_+_44px)] sm:pt-[calc(72px_+_56px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:pb-14 lg:pt-[calc(72px_+_48px)]">
        <div className="text-center lg:text-left">
          <h1 className="mx-auto max-w-[11em] font-bk-display text-[length:clamp(36px,9.4vw,52px)] font-bold leading-[1] tracking-[-0.03em] motion-safe:animate-bk-enter lg:mx-0 lg:text-[length:clamp(52px,5vw,76px)]">
            Paste your website. Get posts that feel{' '}
            {/* A yellow band under the words; in dark mode it fills them, with ink text. */}
            <span className="whitespace-nowrap bg-[linear-gradient(transparent_64%,#FFD84D_64%,#FFD84D_96%,transparent_96%)] dark:bg-[linear-gradient(#FFD84D,#FFD84D)] dark:px-[0.06em] dark:text-bk-ink">
              like you.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-[30em] text-[17px] leading-[1.5] text-bk-muted motion-safe:animate-bk-enter sm:text-[19px] lg:mx-0" style={{ animationDelay: '80ms' }}>
            Batkle reads your site, then writes and designs Instagram and TikTok posts in your language, colors, fonts and logo.
          </p>
          <WebsiteForm />
          <p className="mt-3.5 text-[13.5px] font-semibold text-bk-fg/80 motion-safe:animate-bk-enter sm:text-[14px]" style={{ animationDelay: '360ms' }}>
            <Check aria-hidden="true" className="mr-1.5 inline-block size-4 align-[-3px] text-[#1E8A5A] dark:text-[#4CC38A]" strokeWidth={3} />
            {heroOffer()}
          </p>
        </div>
        <HeroPosts />
      </Container>
    </section>
  )
}

function HowItWorks() {
  return (
    <Section id="how-it-works" tone="alt">
      <Eyebrow>How it works</Eyebrow>
      <SectionTitle className="max-w-[12em]">From your website to a finished post.</SectionTitle>
      <p {...reveal(2)} className="mt-4 max-w-[720px] text-[17px] leading-relaxed text-bk-muted">
        Watch Batkle set up a business and make its first post in that business’s language, logo and colours. Pick
        another business to watch it again. Sample brands, for illustration.
      </p>
      {/* The old #demo links land here. */}
      <div id="demo" className="scroll-mt-24">
        <PostFlow />
      </div>
      <div {...reveal(2)} className="mt-10 sm:mt-12">
        <Link href={START_HREF} className={buttonClass('primary', 'lg')}>
          Add your brand <ArrowRight className={arrowClass} aria-hidden="true" />
        </Link>
      </div>
    </Section>
  )
}

/** The app as it is: the Creation page of one brand, with the sidebar every brand shares. */
function Studio() {
  return (
    <Section id="studio">
      <Eyebrow>Inside Batkle</Eyebrow>
      <SectionTitle className="max-w-[13em]">One studio per brand, from first idea to scheduled post.</SectionTitle>
      <p {...reveal(2)} className="mt-4 max-w-[720px] text-[17px] leading-relaxed text-bk-muted">
        Every brand gets its own workspace: Creation for ideas and posts, a Schedule for what goes out when, a Gallery of
        AI cutouts, its brand profile and the designs it uses. Switch brands from the sidebar.
      </p>
      <div {...reveal(3)} className="mt-10 sm:mt-12">
        <AppPreview />
      </div>
      <ol {...reveal(4)} className="mt-6 grid gap-x-8 gap-y-4 text-[15px] leading-relaxed text-bk-muted md:grid-cols-3">
        <li><span className="font-bold text-bk-fg">Watch it build.</span> Each post goes through its content and design plan, its visuals, then the build.</li>
        <li><span className="font-bold text-bk-fg">Approve what you like.</span> Approved posts move on to the schedule; the rest you rebuild or edit.</li>
        <li><span className="font-bold text-bk-fg">See what’s next.</span> Scheduled posts show their day, time and platforms right in the idea list.</li>
      </ol>
    </Section>
  )
}

const pill = 'inline-flex items-center rounded-full border border-bk-field px-3 py-1 text-[13px]'
const pillOn = 'inline-flex items-center rounded-full border border-transparent bg-bk-butter px-3 py-1 text-[13px] font-bold text-bk-ink'
const bodyText = 'mt-3 text-[17px] leading-[1.65] text-bk-muted'

// The brand profile's chapters, in the order the app shows them.
const PROFILE_CHAPTERS = ['About the business', 'Services & products', 'Projects & work', 'Ideal customers', 'Voice & tone']
const PROFILE_COLORS = ['#1D5C7A', '#14212B', '#EEF1F2']

/** The brand profile's header and chapters, as the app shows them for a researched brand. */
function BrandBookMock() {
  return (
    <div aria-hidden="true" className="w-full max-w-[300px] shrink-0 overflow-hidden rounded-2xl bg-bk-surface shadow-bk-card">
      <div className="flex items-center justify-between gap-3 bg-bk-ink px-4 py-3.5 text-bk-cream dark:bg-[#0C0B10]">
        <span className="min-w-0">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.14em] text-bk-cream/60">Brand book</span>
          <span className="block truncate font-bk-display text-[18px] font-bold tracking-[-0.03em]">Cedar Ridge Builders</span>
        </span>
        <img src="/landing/brands/construction-mark.svg" alt="" className="size-9 shrink-0" />
      </div>
      <ul className="divide-y divide-bk-line px-4 text-[13px]">
        {PROFILE_CHAPTERS.map((chapter, i) => (
          <li key={chapter} className="flex items-center justify-between gap-3 py-2">
            <span className="flex items-center gap-2.5">
              <span className="text-[11px] font-bold tabular-nums text-bk-muted">{String(i + 1).padStart(2, '0')}</span>
              {chapter}
            </span>
            <Check className="size-3.5 text-[#1E8A5A] dark:text-[#4CC38A]" strokeWidth={3} />
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 py-2">
          <span className="flex items-center gap-2.5">
            <span className="text-[11px] font-bold tabular-nums text-bk-muted">06</span>Colors, fonts and logo
          </span>
          <span className="flex gap-1">
            {PROFILE_COLORS.map((color) => <span key={color} className="size-3.5 rounded-full ring-1 ring-inset ring-bk-ink/15" style={{ backgroundColor: color }} />)}
          </span>
        </li>
      </ul>
    </div>
  )
}

// Three designs from the library, rendered for the sample brand, as the design step shows them.
const DESIGN_PICKS = [
  { name: 'Bold Statement Over Dark Photo', src: '/landing/posts/design-construction-0.webp', on: true },
  { name: 'Soft Mint Statement', src: '/landing/posts/design-construction-1.webp', on: true },
  { name: 'Cinematic Double-Exposure', src: '/landing/posts/design-construction-2.webp', on: false },
]

function DesignPicksMock() {
  return (
    <ul aria-hidden="true" className="grid w-full max-w-[330px] shrink-0 grid-cols-3 gap-2">
      {DESIGN_PICKS.map((design) => (
        <li key={design.name} className={cn('min-w-0 rounded-xl bg-bk-surface p-1.5 shadow-bk-card', design.on && 'ring-2 ring-bk-butter')}>
          <span className="relative block aspect-[4/5] overflow-hidden rounded-lg [container-type:inline-size]">
            <img src={design.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
            <span className={cn('absolute right-[6cqw] top-[6cqw] flex size-[18cqw] items-center justify-center rounded-full border-2', design.on ? 'border-bk-butter bg-bk-butter text-bk-ink' : 'border-white/80 bg-black/20 text-transparent')}>
              <Check className="size-[62%]" strokeWidth={3} />
            </span>
          </span>
          <span className="mt-1.5 block truncate px-0.5 text-[11px] font-bold">{design.name}</span>
        </li>
      ))}
    </ul>
  )
}

/** The schedule dialog after approving a post: both platforms on, tomorrow evening chosen. */
function ScheduleMock() {
  return (
    <div aria-hidden="true" className="w-full max-w-[320px] shrink-0 rounded-2xl bg-bk-surface p-4 shadow-bk-card">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-bk-muted">Approved · Schedule it</p>
      <p className="mt-1 font-bk-display text-[15px] font-bold leading-snug tracking-[-0.02em]">Before and after: a full rehab in Austin</p>
      <p className="mt-3 text-[12px] font-bold">Where</p>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        {[['instagram', 'Instagram'], ['tiktok', 'TikTok']].map(([id, label]) => (
          <span key={id} className="flex h-10 items-center gap-2 rounded-lg border border-bk-fg px-2 text-[12.5px] font-bold shadow-[0_0_0_2px_rgb(255_216_77/0.55)]">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-bk-fg text-bk-bg"><PlatformIcon id={id} className="size-3.5" /></span>
            {label}
            <Check className="ml-auto size-3 shrink-0" strokeWidth={3} />
          </span>
        ))}
      </div>
      <p className="mt-3 text-[12px] font-bold">When</p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {['Tomorrow, 10:00', 'Tomorrow, 18:00', 'Monday, 10:00'].map((option) => (
          <span key={option} className={cn('rounded-full border px-2.5 py-1 text-[11px] font-semibold', option === 'Tomorrow, 18:00' ? 'border-bk-fg bg-bk-fg text-bk-bg' : 'border-bk-field')}>{option}</span>
        ))}
      </div>
      <span className="mt-4 inline-flex h-9 items-center rounded-lg bg-bk-butter px-3.5 text-[12.5px] font-bold text-bk-ink">Schedule post</span>
    </div>
  )
}

function Features() {
  return (
    <Section id="features" tone="alt">
      <Eyebrow>Features</Eyebrow>
      <SectionTitle>
        Built around your brand, <br className="hidden sm:inline" />
        not around templates.
      </SectionTitle>

      <div className="mt-12 grid gap-5 sm:mt-14 lg:grid-cols-[minmax(0,1.59fr)_minmax(0,1fr)]">
        <Card i={2} lift className="flex flex-col gap-7 p-6 sm:flex-row sm:items-center sm:gap-9 sm:p-8">
          <div className="sm:max-w-[320px]">
            <CardTitle>It learns your brand from your website</CardTitle>
            <p className={bodyText}>
              No long setup. Batkle reads your site and writes your brand profile, grounded in your real services and
              projects. Every chapter stays editable.
            </p>
          </div>
          <BrandBookMock />
        </Card>

        <Card i={3} lift className="p-6 sm:p-8">
          <CardTitle>Your language, your tone</CardTitle>
          <p className={bodyText}>Posts come out in your brand&apos;s language, European Portuguese and Spanish included, in the tone your website uses.</p>
          <LanguagePair />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.59fr)]">
        <Card i={0} lift className="p-6 sm:p-8">
          <CardTitle>Ideas from your own business</CardTitle>
          <p className={bodyText}>Suggestions rotate across your services, projects and strengths. Or describe the post you want.</p>
          <ul className="mt-5 divide-y divide-bk-line overflow-hidden rounded-xl bg-bk-alt text-[14px]" aria-label="Example ideas">
            {[
              ['Service', 'Why every project starts with a site visit'],
              ['Project', 'Before and after: an Austin rehab'],
              ['Strength', 'Meet the team behind the work'],
            ].map(([kind, idea]) => (
              <li key={kind} className="flex items-center gap-2.5 px-3.5 py-3">
                <span className="shrink-0 rounded-[5px] bg-bk-surface px-2 py-0.5 text-[12px] font-bold">{kind}</span>
                <span className="min-w-0">{idea}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card i={1} lift className="flex flex-col gap-7 p-6 sm:flex-row sm:items-center sm:gap-9 sm:p-8">
          <div className="sm:max-w-[320px]">
            <CardTitle>Designs you choose, in your look</CardTitle>
            <p className={bodyText}>
              Pick styles from the Design Library, each learned from real posts and previewed in your colors, fonts and
              logo. Layouts adapt to every post, so nothing looks like a template.
            </p>
          </div>
          <DesignPicksMock />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.59fr)_minmax(0,1fr)]">
        <Card i={0} lift className="flex scroll-mt-24 flex-col gap-7 p-6 sm:flex-row sm:items-center sm:gap-9 sm:p-8">
          <div id="schedule" className="scroll-mt-24 sm:max-w-[320px]">
            <CardTitle>Approve, then schedule</CardTitle>
            <p className={bodyText}>
              Approve the posts you&apos;re happy with and pick the day, time and platform: Instagram, TikTok or both.
              Batkle doesn&apos;t publish for you yet. When a post is due, its slides and caption are ready to post.
            </p>
          </div>
          <ScheduleMock />
        </Card>

        <Card i={1} lift className="p-6 sm:p-8">
          <CardTitle>Nothing is a flat image</CardTitle>
          <p className={bodyText}>Text, shapes, images and logo stay editable in the editor, slide by slide. The AI drafts, you decide.</p>
          <EditorMock />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <Card i={0} lift className="p-6 sm:p-8">
          <CardTitle>AI images and cutouts</CardTitle>
          <p className={bodyText}>Batkle cuts subjects out of AI images, keeps them in your gallery and builds posts around them. Stock photos and your own photos work too.</p>
          <CutoutMock />
        </Card>

        <Card i={1} lift className="p-6 sm:p-8">
          <CardTitle>Render through an API</CardTitle>
          <p className={bodyText}>Describe a post as JSON (its text, images and shapes) and get the finished image back with a single API call.</p>
          <ApiMock />
          <Link href="/developers" className="group mt-5 inline-flex items-center gap-1.5 text-[15px] font-bold underline-offset-4 hover:underline">
            Read the API docs <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </Card>
      </div>
    </Section>
  )
}

function WhoItsFor() {
  return (
    <Section id="who-its-for">
      <Eyebrow>Who it&apos;s for</Eyebrow>
      <SectionTitle>
        For teams that post regularly but <br className="hidden md:inline" />
        don&apos;t want to design every post.
      </SectionTitle>
      <p {...reveal(2)} className="mt-4 text-[17px] leading-relaxed text-bk-muted">
        Construction firms, fintechs, local service companies, creative studios and everyone in between.
      </p>
      <div className="mt-12 grid gap-5 sm:mt-14 md:grid-cols-3">
        {AUDIENCES.map((a, i) => (
          <Card key={a.title} i={i + 3} lift className="p-6 sm:p-7">
            <CardTitle>{a.title}</CardTitle>
            <p className="mt-3 text-[17px] leading-relaxed text-bk-muted">{a.body}</p>
          </Card>
        ))}
      </div>
    </Section>
  )
}

function BeforeAfter() {
  return (
    <Section tone="alt">
      <SectionTitle>
        Your posting routine, <br className="hidden sm:inline" />
        before and after.
      </SectionTitle>
      <div className="mt-12 grid gap-5 sm:mt-14 md:grid-cols-2">
        <Card i={2} className="p-6 sm:p-9">
          <CardTitle className="text-[21px] text-bk-muted">Without Batkle</CardTitle>
          <ul className="mt-5 space-y-3.5">
            {WITHOUT.map((item) => (
              <li key={item} className="flex gap-3 text-[17px] text-bk-muted">
                <X className="mt-[3px] size-[18px] shrink-0" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Card>
        <div {...reveal(3)} className="rounded-2xl bg-bk-surface p-6 shadow-bk-pop ring-2 ring-bk-butter sm:p-9">
          <CardTitle className="text-[21px]">With Batkle</CardTitle>
          <ul className="mt-5 space-y-3.5">
            {WITH.map((item) => (
              <li key={item} className="flex gap-3 text-[17px]">
                <span className="mt-[2px] flex size-5 shrink-0 items-center justify-center rounded-full bg-bk-butter text-bk-ink">
                  <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}

function Testimonials() {
  if (!QUOTES.length) return null
  return (
    <Section>
      <SectionTitle>What customers say.</SectionTitle>
      <div className="mt-12 grid gap-5 sm:mt-14 md:grid-cols-2">
        {QUOTES.map(({ quote, by }, i) => (
          <Card as="figure" key={quote} i={i + 2} className="p-6 sm:p-9">
            <blockquote className="font-bk-display text-[21px] font-bold leading-snug tracking-[-0.02em] sm:text-[24px]">
              {quote}
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 text-[15px] text-bk-muted">
              <span aria-hidden="true" className="size-[42px] rounded-full border border-bk-field/70 bg-bk-alt" />
              {by}
            </figcaption>
          </Card>
        ))}
      </div>
    </Section>
  )
}

const noteLink =
  'font-bold text-bk-fg underline decoration-bk-field underline-offset-4 transition-colors hover:decoration-bk-fg focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg'

/** What the plans leave out: extra credits, the trial's terms, more brands, the API; and the newsletter discount. */
function PricingNotes() {
  const contact = contactHref()
  const notes = [creditPackNote(), trialNote()]
  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-12">
      <ul {...reveal(2)} className="self-start rounded-2xl border border-bk-line bg-bk-surface px-5 text-[16px] leading-relaxed text-bk-muted sm:px-6">
        {notes.map((note) => (
          <li key={note.title} className="border-b border-bk-line py-4 last:border-0">
            <span className="font-bold text-bk-fg">{note.title}</span> {note.text}
          </li>
        ))}
        <li className="border-b border-bk-line py-4 last:border-0">
          {contact ? (
            <a href={contact} className={noteLink}>
              {CONTACT.label}
            </a>
          ) : (
            <span className="font-bold text-bk-fg">{CONTACT.label}</span>
          )}
        </li>
        <li className="border-b border-bk-line py-4 last:border-0">
          <Link href="/developers" className={noteLink}>
            Developer API
          </Link>
          : separate, pay-as-you-go.
        </li>
      </ul>
      <div {...reveal(3)} className="rounded-2xl border border-bk-line bg-bk-surface p-6 sm:p-8">
        <CardTitle className="text-[21px]">{newsletterTitle()}</CardTitle>
        <p className="mt-2 text-[16px] leading-relaxed text-bk-muted">{newsletterBlurb()}</p>
        <NewsletterForm />
      </div>
    </div>
  )
}

function Pricing() {
  return (
    <Section id="pricing">
      <Eyebrow>Pricing</Eyebrow>
      <SectionTitle>Simple pricing, no surprises.</SectionTitle>
      <PricingPlans startHref={START_HREF} intro={pricingIntro()} />
      <PricingNotes />
    </Section>
  )
}

function Faq() {
  return (
    <Section id="faq" tone="alt">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,740px)] lg:gap-16">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <SectionTitle className="max-w-[7.6em]">Frequently asked questions</SectionTitle>
        </div>
        <div {...reveal(2)} className="self-start rounded-2xl bg-bk-surface px-5 shadow-bk-card sm:px-7">
          {FAQS.map((item) => (
            <details key={item.q} className="bk-faq group border-b border-bk-line last:border-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-[22px] text-[17px] font-bold transition-colors can-hover:text-bk-fg/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg sm:text-[18px] [&::-webkit-details-marker]:hidden">
                {item.q}
                <Plus className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="bk-faq-answer -mt-1 max-w-[620px] pb-6 text-[17px] leading-relaxed text-bk-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  )
}

function FinalCta() {
  return (
    <section className="bg-bk-bg pb-20 sm:pb-28 lg:pb-[120px]">
      <Container>
        <div {...reveal(0)} className="relative overflow-hidden rounded-[20px] bg-bk-ink px-6 pb-14 pt-32 sm:px-12 sm:py-20 lg:px-16 lg:py-[84px] dark:bg-bk-surface dark:ring-1 dark:ring-inset dark:ring-bk-line">
          <HangingBat
            className="absolute right-8 top-0 text-[44px] text-bk-butter sm:right-[10%] sm:text-[60px]"
            stemClassName="h-[44px] sm:h-[96px]"
          />
          <h2 className="font-bk-display text-[clamp(34px,4vw,54px)] font-bold leading-[1.05] tracking-[-0.02em] text-bk-cream">
            Paste your website. <br className="hidden sm:inline" />
            Get your first post.
          </h2>
          <p className="mt-6 max-w-[520px] text-[18px] leading-relaxed text-[#C4C1CE] sm:text-[19px]">
            Batkle learns your brand, drafts the ideas and designs the posts. You review, approve and schedule them.
          </p>
          <Link href={START_HREF} className={buttonClass('primary', 'lg', 'mt-8')}>
            Add your brand <ArrowRight className={arrowClass} aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="bg-bk-alt">
      <Container className="flex flex-col gap-12 py-14 sm:py-16 md:flex-row md:justify-between">
        <div>
          <BatkleLogo size={34} />
          <p className="mt-4 max-w-[300px] text-[15px] leading-relaxed text-bk-muted">
            On-brand Instagram posts and carousels, drafted by AI and finished by you.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-10 sm:flex sm:gap-16">
          {FOOTER_LINKS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-bk-muted">{group.title}</p>
              <ul className="mt-5 space-y-3.5">
                {group.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-[15px] text-bk-fg/90 transition-colors hover:text-bk-fg hover:underline hover:underline-offset-4">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </Container>
      <div>
        <Container className="pb-8 text-[14px] text-bk-muted">© {new Date().getFullYear()} Batkle. All rights reserved.</Container>
      </div>
    </footer>
  )
}

export default function LandingPage({ className = '' }) {
  return (
    <div className={cn('bk-root min-h-screen bg-bk-bg font-bk-body text-bk-fg antialiased', className)}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-bk-butter focus:px-4 focus:py-2 focus:font-bold focus:text-bk-ink"
      >
        Skip to content
      </a>
      <ScrollReveal />
      <SmoothScroll />
      <LandingHeader />
      <main id="main">
        <Hero />
        <HowItWorks />
        <Studio />
        <Features />
        <WhoItsFor />
        <BeforeAfter />
        <Testimonials />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}
