'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Loader2 } from 'lucide-react'
import { PLANS } from '@/lib/billing/plans'
import { cn } from '@/lib/utils'
import { appField } from '@/components/app/field'
import { usePopup } from '@/components/app/popup'
import { Notice, SegmentedTabs, appButton } from '@/components/app/ui'
import { Card, number, plural } from './parts'

const longDate = value => (value ? new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : '')
const linkFor = (origin, code) => `${origin}/app/settings?code=${encodeURIComponent(code)}`
const label = 'block min-w-0 text-[12.5px] font-semibold'
const field = appField('mt-1 h-9 text-[13.5px] font-normal')
const hint = 'mt-1 block text-[12px] font-normal text-bk-muted'

const STATUS = {
  active: ['Open', 'text-[#1E8A5A] dark:text-[#4CC38A]'],
  off: ['Switched off', 'text-bk-muted'],
  expired: ['Expired', 'text-bk-muted'],
  'used up': ['Used up', 'text-bk-muted'],
}

async function request(path, body) {
  const res = await fetch(path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data
}

function CopyButton({ text, children, className = '' }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }}
      className={appButton('outline', 'xs', cn('shrink-0', className))}
    >
      {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
      {copied ? 'Copied' : children}
    </button>
  )
}

/** What a code gives, in one line: plan, how long, credits, how many accounts and until when it can be used. */
function terms(code) {
  return [
    PLANS[code.plan]?.name,
    code.days ? `${plural(code.days, 'day')} from using it` : `until ${longDate(code.endsOn)}`,
    code.credits ? `${number(code.credits)} credits a month` : `${number(PLANS[code.plan]?.credits)} credits a month (the plan’s)`,
    `${number(code.uses)} of ${plural(code.maxUses, 'account')} used`,
    code.redeemBy && `can be used until ${longDate(code.redeemBy)}`,
  ].filter(Boolean).join(' · ')
}

const EMPTY = { plan: 'pro', length: 'days', days: '30', until: '', uses: '1', credits: '', redeemBy: '', code: '', note: '' }

/** The form for a new code, and the code it made, ready to copy. */
function NewCode({ origin, onCreated }) {
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [made, setMade] = useState(null)
  const set = key => e => setForm({ ...form, [key]: e.target.value })

  const submit = async event => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { code } = await request('/api/admin/codes', {
        plan: form.plan,
        ...(form.length === 'days' ? { days: form.days } : { until: form.until }),
        uses: form.uses,
        credits: form.credits,
        redeemBy: form.redeemBy,
        code: form.code,
        note: form.note,
      })
      setMade(code)
      setForm({ ...EMPTY, plan: form.plan, length: form.length, days: form.days, until: form.until, uses: form.uses, credits: form.credits })
      onCreated()
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  return (
    <Card title="New access code" description="Gives Pro or Business for a set time, with no card: for people who promote or test Batkle. They use it in Settings → Plan & billing, or by opening its link.">
      <form onSubmit={submit}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div>
            <p className="text-[12.5px] font-semibold">Plan</p>
            <SegmentedTabs className="mt-1" label="Plan" value={form.plan} onChange={plan => setForm({ ...form, plan })} items={[['pro', 'Pro'], ['business', 'Business']]} />
          </div>
          <div>
            <p className="text-[12.5px] font-semibold">Access lasts</p>
            <SegmentedTabs className="mt-1" label="Access lasts" value={form.length} onChange={length => setForm({ ...form, length })} items={[['days', 'A number of days'], ['until', 'Until a date']]} />
          </div>
          {form.length === 'days'
            ? <label className={cn(label, 'w-[150px]')}>Days, from using it<input type="number" min="1" max="365" required value={form.days} onChange={set('days')} className={field} /></label>
            : <label className={cn(label, 'w-[180px]')}>Last day of access<input type="date" required value={form.until} onChange={set('until')} className={field} /></label>}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className={label}>Accounts that can use it
            <input type="number" min="1" max="1000" required value={form.uses} onChange={set('uses')} className={field} />
            <span className={hint}>1 for one person.</span>
          </label>
          <label className={label}>Credits a month
            <input type="number" min="1" max="5000" value={form.credits} onChange={set('credits')} placeholder={String(PLANS[form.plan].credits)} className={field} />
            <span className={hint}>Empty: {PLANS[form.plan].name}’s {number(PLANS[form.plan].credits)}.</span>
          </label>
          <label className={label}>Last day to use the code
            <input type="date" value={form.redeemBy} onChange={set('redeemBy')} className={field} />
            <span className={hint}>Empty: no limit.</span>
          </label>
          <label className={label}>Code
            <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, '') })} maxLength={32} placeholder="Made up for you" autoComplete="off" spellCheck={false} className={field} />
            <span className={hint}>Or your own, like ANA-30.</span>
          </label>
        </div>

        <label className={cn(label, 'mt-4')}>Who it’s for
          <input value={form.note} onChange={set('note')} maxLength={200} placeholder="Ana Silva, Instagram partner" className={field} />
        </label>

        {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className={appButton('primary', 'md')}>
            {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {busy ? 'Creating…' : 'Create code'}
          </button>
        </div>
      </form>

      {made && (
        <div aria-live="polite" className="mt-5 rounded-xl bg-bk-alt p-4">
          <p className="text-[12.5px] font-semibold text-bk-muted">New code</p>
          <p className="mt-1 text-[20px] font-bold tracking-[0.06em]">{made.code}</p>
          <p className="mt-1 text-[12.5px] text-bk-muted">{terms(made)}</p>
          <div className="mt-3 flex min-w-0 items-center gap-2 rounded-lg bg-bk-surface px-3 py-2">
            <code className="min-w-0 flex-1 truncate text-[12.5px]">{linkFor(origin, made.code)}</code>
            <CopyButton text={linkFor(origin, made.code)}>Copy link</CopyButton>
            <CopyButton text={made.code}>Copy code</CopyButton>
          </div>
        </div>
      )}
    </Card>
  )
}

/** One code: what it gives, its link, switching it off, and everyone who used it, with "End now" for running access. */
function CodeRow({ code, origin, onChanged }) {
  const popup = usePopup()
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const [status, tone] = STATUS[code.status] || STATUS.off

  const run = async (key, path, body) => {
    setBusy(key)
    setError('')
    try { await request(path, body); await onChanged() } catch (e) { setError(e.message) }
    setBusy(null)
  }
  const endNow = async r => {
    const who = r.name || r.email || 'This person'
    const ok = await popup.confirm({
      title: `End ${who}’s ${PLANS[code.plan]?.name} access now?`,
      description: 'They go back to Free, or to the plan they pay for. Their brands and posts stay.',
      tone: 'danger',
      confirmLabel: 'End access',
    })
    if (ok) run(r.id, `/api/admin/redemptions/${r.id}/end`, {})
  }

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="text-[15px] font-bold tracking-[0.06em]">{code.code}</span>
            <span className={cn('text-[12.5px] font-semibold', tone)}>{status}</span>
          </p>
          {code.note && <p className="mt-0.5 text-[13.5px]">{code.note}</p>}
          <p className="mt-0.5 text-[12.5px] text-bk-muted">{terms(code)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={linkFor(origin, code.code)}>Copy link</CopyButton>
          <button type="button" disabled={Boolean(busy)} onClick={() => run('switch', `/api/admin/codes/${code.id}`, { active: !code.active })} className={appButton('outline', 'xs')}>
            {busy === 'switch' && <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />}
            {code.active ? 'Switch off' : 'Switch on'}
          </button>
        </div>
      </div>
      {error && <Notice tone="error" className="mt-3">{error}</Notice>}
      {code.redemptions.length > 0 && (
        <ul className="mt-3 divide-y divide-bk-line rounded-xl bg-bk-alt px-3.5">
          {code.redemptions.map(r => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2.5 text-[13px]">
              <span className="min-w-0">
                <span className="font-semibold">{r.name || r.email.split('@')[0] || 'Deleted account'}</span>
                {r.email && <span className="text-bk-muted"> · {r.email}</span>}
                <span className="block text-[12px] text-bk-muted">
                  Used {longDate(r.redeemedAt)} · {r.state === 'active' ? `ends ${longDate(r.endsAt)}` : r.state === 'ended' ? `ended ${longDate(r.endsAt)}` : 'replaced by another code'}
                </span>
              </span>
              {r.state === 'active' && (
                <button type="button" disabled={Boolean(busy)} onClick={() => endNow(r)} className={appButton('outline', 'xs', 'text-[#C2412F] dark:text-[#F0826F]')}>
                  {busy === r.id && <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />}
                  End now
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

/**
 * The admin's access codes (/admin#codes): make a code that gives Pro or Business for a set time with no card, share
 * its link, see who used it and end anyone's access early. Server side: lib/billing/codes.ts.
 */
export default function AccessCodes() {
  const [codes, setCodes] = useState(null)
  const [error, setError] = useState('')
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])

  const load = useCallback(async () => {
    try {
      const data = await request('/api/admin/codes')
      setCodes(data.codes)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])
  useEffect(() => { load() }, [load])

  const running = (codes || []).reduce((n, c) => n + c.redemptions.filter(r => r.state === 'active').length, 0)
  return (
    <div className="space-y-5">
      <NewCode origin={origin} onCreated={load} />
      <Card
        title="Codes"
        description={codes ? `${plural(codes.length, 'code')} · ${plural(running, 'person', 'people')} with access running now. Switching a code off stops new uses; access already given runs until it ends, or until you end it.` : 'Loading…'}
      >
        {error && (
          <Notice tone="error" className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button type="button" onClick={load} className={appButton('outline', 'sm')}>Try again</button>
          </Notice>
        )}
        {codes && !codes.length && <p className="text-[13px] text-bk-muted">No codes yet. Make one above.</p>}
        {codes && codes.length > 0 && (
          <ul className="divide-y divide-bk-line">
            {codes.map(code => <CodeRow key={code.id} code={code} origin={origin} onChanged={load} />)}
          </ul>
        )}
      </Card>
    </div>
  )
}
