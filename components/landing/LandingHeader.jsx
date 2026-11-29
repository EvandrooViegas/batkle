'use client'
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useAuth } from '@clerk/nextjs'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { BatkleLogo, buttonClass, cn } from './brand'

// Full paths, so the section links also work from the other pages that share this header (such as /developers).
export const NAV_LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#features', label: 'Features' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/developers', label: 'Developers' },
]

const iconButton =
  'inline-flex size-10 items-center justify-center rounded-lg text-bk-fg transition-[background-color,transform] duration-200 hover:bg-bk-alt active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg'

const iconSwap = 'size-[18px] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:spin-in-90 motion-safe:zoom-in-50 motion-safe:duration-500'

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const isDark = mounted && resolvedTheme === 'dark'

  // Grow the new theme out of the button with a View Transition; plain switch where unsupported.
  const toggle = (e) => {
    const next = isDark ? 'light' : 'dark'
    const html = document.documentElement
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(next)
      return
    }
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    html.style.setProperty('--bk-vt-x', `${x}px`)
    html.style.setProperty('--bk-vt-y', `${y}px`)
    html.style.setProperty('--bk-vt-r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
    html.classList.add('bk-theme-vt')
    const transition = document.startViewTransition(() => {
      flushSync(() => setTheme(next))
      // Apply the class now so the new snapshot already has the new theme.
      html.classList.toggle('dark', next === 'dark')
      html.style.colorScheme = next
    })
    transition.finished.finally(() => html.classList.remove('bk-theme-vt'))
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={iconButton}
    >
      {isDark ? <Sun key="sun" className={iconSwap} /> : <Moon key="moon" className={mounted ? iconSwap : 'size-[18px]'} />}
    </button>
  )
}

export default function LandingHeader() {
  const [open, setOpen] = useState(false)
  // Until Clerk has loaded, show what a visitor sees; most people here are not signed in yet.
  const { isSignedIn } = useAuth()
  const startLabel = isSignedIn ? 'Open app' : 'Add your brand'
  // "Add your brand" doesn't fit beside the logo and menu button on a phone.
  const phoneStartLabel = isSignedIn ? 'Open app' : 'Start free'
  const pathname = usePathname()
  const current = (href) => (href === pathname ? 'page' : undefined)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const onResize = () => window.innerWidth >= 1024 && setOpen(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  return (
    // A raised bar floating over the page, like the app's cards: 64 px tall with its gap above, 72 px from sm. The landing
    // hero runs up behind it (LandingPage.jsx Hero).
    <header className="sticky top-0 z-50 px-2.5 pt-2 sm:px-4 sm:pt-3">
      <div className="mx-auto flex h-14 max-w-[1232px] items-center justify-between gap-4 rounded-2xl bg-bk-surface/90 px-3 shadow-bk-card backdrop-blur-md sm:h-[60px] sm:gap-6 sm:px-5">
        <Link href="/" aria-label="Batkle home" className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bk-fg">
          <BatkleLogo size={32} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-3">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={current(l.href)}
                  className="relative rounded-md px-2 py-2 text-[15px] font-medium text-bk-fg/85 transition-colors after:absolute after:inset-x-2 after:bottom-0.5 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-full after:bg-bk-butter after:transition-transform after:duration-300 hover:text-bk-fg hover:after:scale-x-100 aria-[current=page]:font-semibold aria-[current=page]:text-bk-fg aria-[current=page]:after:scale-x-100 xl:px-2.5 xl:after:inset-x-2.5"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* On phones this moves into the menu, to leave room for the start button. */}
          <div className="hidden sm:flex">
            <ThemeToggle />
          </div>
          {!isSignedIn && (
            <Link
              href="/sign-in"
              className="hidden rounded-md px-2.5 py-2 text-[15px] font-semibold text-bk-fg/85 transition-colors hover:text-bk-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-bk-fg sm:inline-block"
            >
              Sign in
            </Link>
          )}
          {/* Below 360 px there's no room for it; the menu has the same link. */}
          <Link href="/app" className={buttonClass('primary', 'sm', 'hidden min-[360px]:inline-flex max-sm:px-3.5')}>
            <span className="sm:hidden">{phoneStartLabel}</span>
            <span className="hidden sm:inline">{startLabel}</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="bk-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className={cn(iconButton, 'lg:hidden')}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div
        id="bk-mobile-nav"
        hidden={!open}
        className="mx-auto mt-2 max-w-[1232px] rounded-2xl bg-bk-surface px-4 py-2 shadow-bk-pop motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-200 lg:hidden"
      >
        <div>
          <ul className="divide-y divide-bk-line">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={current(l.href)}
                  className="block py-3.5 text-[17px] font-semibold text-bk-fg aria-[current=page]:underline aria-[current=page]:decoration-bk-butter aria-[current=page]:decoration-[3px] aria-[current=page]:underline-offset-8"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-bk-line py-2 sm:hidden">
            <span className="text-[17px] font-semibold text-bk-fg">Theme</span>
            <ThemeToggle />
          </div>
          <Link href="/app" className={buttonClass('primary', 'md', 'mb-2 mt-4 w-full sm:hidden')}>
            {startLabel}
          </Link>
          {!isSignedIn && (
            <Link href="/sign-in" className={buttonClass('outline', 'md', 'mb-2 w-full sm:hidden')}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
