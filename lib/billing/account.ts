import { randomUUID } from 'node:crypto'
import { PLANS, TRIAL, approxPosts, cheapestPlanForAdVariations, cheapestPlanForBrands, cheapestPlanForPhotos, cheapestPlanWith, planById } from './plans'
import type { Feature, ImageQuality, Interval, Plan, PlanId } from './plans'

/**
 * Each account's plan and credits, in `billingAccounts`, one record per Clerk user ID, opened on first use:
 * - plan, status, interval and the Stripe IDs, written by the Stripe webhook through applySubscription
 * - the month's credit use: credits renew every month from `creditAnchor` (the day the plan started), yearly plans too
 * - extraCredits: bought credit packs, used after the month's credits run out, never expiring
 * - textsUsed: text reminders sent this credit month
 * `creditCharges` records what each post took, so a post that fails can give its credits back, and `creditGrants`
 * makes a bought pack count once however often Stripe reports it. A post or ad is only paid for when it is made: its
 * charge is held while it is made, settled when it is, and given back when it fails or is never finished.
 *
 * Accounts without a subscription are on Free, unless an access code (lib/billing/codes.ts) gives them a plan for a
 * while: the `grant*` fields, applied by activeGrant. Payments not being set up changes nothing here.
 */

export type BillingStatus = 'none' | 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | 'incomplete_expired' | 'paused'

export interface BillingAccount {
  id: string
  plan: PlanId
  status: BillingStatus
  interval: Interval | null
  stripeCustomerId?: string | null
  stripeSubscriptionId?: string | null
  cancelAtPeriodEnd?: boolean
  currentPeriodEnd?: Date | null
  trialEnd?: Date | null
  /** Set once a trial has started: a trial runs once per account. */
  trialUsed?: boolean
  creditAnchor: Date
  creditPeriodStart: Date
  creditsUsed: number
  textsUsed: number
  extraCredits: number
  createdAt: Date
  updatedAt: Date
  /** Set in memory for an admin account (never saved): Business terms with ADMIN_CREDITS. */
  admin?: boolean
  /** An access code's plan, given without paying until grantEndsAt (applyGrant; activeGrant says when it applies). */
  grantPlan?: PlanId | null
  grantEndsAt?: Date | null
  /** Credits a month while the code's plan applies; null for the plan's own. */
  grantCredits?: number | null
  /** The code as people typed it, and its record in `accessCodes`. */
  grantCode?: string | null
  grantCodeId?: string | null
  grantStartedAt?: Date | null
  /** Set once the access ran out and loadBilling started the account's next credit month. */
  grantEndedAt?: Date | null
}

type GrantFields = Pick<BillingAccount, 'grantPlan' | 'grantEndsAt' | 'grantCredits' | 'grantCode'>
type PlanFields = Pick<BillingAccount, 'plan' | 'status'> & Partial<GrantFields>

/** Plans in order, lowest first: an access code only applies when it gives more than the account pays for. */
export const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, business: 2 }

/** The error codes the app shows as "upgrade" or "buy credits" prompts; their messages are written for people. */
export const BILLING_CODES = ['insufficient_credits', 'upgrade_required', 'limit_reached', 'payments_unavailable', 'trial_used']

/** Stripe statuses that keep the paid plan: past_due while Stripe retries the card. */
const PAID_STATUSES: BillingStatus[] = ['active', 'trialing', 'past_due']

// ─── Admin accounts ───────────────────────────────────────────────────────────
// Whoever signs in with a verified email in ADMIN_EMAILS (comma-separated) is an admin: every feature on Business
// terms, credits to spare and no brand limit. lib/admin.ts re-exports these; they live here so billing imports nothing.

export const ADMIN_CREDITS = 100_000

export function adminEmails(env: Record<string, string | undefined> = process.env): string[] {
  return String(env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(e => e.includes('@'))
}

export const isAdminEmail = (email: unknown, env: Record<string, string | undefined> = process.env) =>
  typeof email === 'string' && adminEmails(env).includes(email.trim().toLowerCase())

// Billing asks on most requests; a minute of memory spares the read, and a removed email stops working within a minute.
const adminCache = new Map<string, { admin: boolean; at: number }>()

/** Whether this account is an admin: its verified email is in ADMIN_EMAILS. */
export async function isAdminUser(db: any, userId: string | null | undefined): Promise<boolean> {
  if (!userId || !adminEmails().length) return false
  const hit = adminCache.get(userId)
  if (hit && Date.now() - hit.at < 60_000) return hit.admin
  const user = await db.collection('users').findOne({ id: userId }, { projection: { _id: 0, email: 1, emailVerified: 1 } })
  const admin = Boolean(user?.emailVerified) && isAdminEmail(user?.email)
  adminCache.set(userId, { admin, at: Date.now() })
  return admin
}

export function billingError(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
  return Object.assign(new Error(message), { status, code, billing: true, details })
}

/** The JSON body for a billing error, or null for any other error. */
export function billingErrorBody(error: any): Record<string, unknown> | null {
  if (!error?.billing || !BILLING_CODES.includes(error.code)) return null
  return { error: error.message, code: error.code, ...(error.details || {}) }
}

// ─── Credit months ───────────────────────────────────────────────────────────

/** `date` moved by whole months in UTC, keeping the day where the month has it (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear(), month = date.getUTCMonth() + months
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), last), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds()))
}

/** The credit month `now` falls in, counted from `anchor`: each month starts on the anchor's day. */
export function creditPeriod(anchor: Date, now = new Date()): { start: Date; end: Date } {
  const from = new Date(anchor)
  if (now.getTime() < from.getTime()) return { start: from, end: addMonths(from, 1) }
  let months = (now.getUTCFullYear() - from.getUTCFullYear()) * 12 + now.getUTCMonth() - from.getUTCMonth()
  if (addMonths(from, months).getTime() > now.getTime()) months--
  return { start: addMonths(from, months), end: addMonths(from, months + 1) }
}

// ─── Reading the account ─────────────────────────────────────────────────────

let indexes: Promise<unknown> | null = null
function ensureIndexes(db: any) {
  indexes ||= Promise.all([
    db.collection('billingAccounts').createIndex({ id: 1 }, { unique: true }),
    db.collection('billingAccounts').createIndex({ stripeCustomerId: 1 }, { sparse: true }),
    db.collection('creditCharges').createIndex({ id: 1 }, { unique: true }),
    db.collection('creditCharges').createIndex({ ownerId: 1, ref: 1 }),
    db.collection('creditCharges').createIndex({ status: 1, createdAt: 1 }),
    db.collection('creditCharges').createIndex({ ownerId: 1, status: 1, createdAt: 1 }),
    db.collection('creditGrants').createIndex({ ref: 1 }, { unique: true }),
    db.collection('uploads').createIndex({ ownerId: 1 }, { sparse: true }),
  ]).catch(error => { indexes = null; console.warn('[billing] could not create indexes:', error?.message) })
  return indexes
}

const accounts = (db: any) => db.collection('billingAccounts')
const time = (value: unknown) => new Date(value as any).getTime()

/** The plan the account pays for: its subscription's while in good standing, otherwise Free. */
export function paidPlanId(account: Pick<BillingAccount, 'plan' | 'status'>): PlanId {
  return account.plan !== 'free' && PAID_STATUSES.includes(account.status) ? planById(account.plan).id : 'free'
}

export interface ActiveGrant { plan: PlanId; endsAt: Date; credits: number | null; code: string | null }

/**
 * The access code's plan, while it lasts and gives more than the account pays for: a higher plan, or the same plan
 * as a free trial (so starting a trial never cuts the code's credits to the trial's). Null otherwise.
 */
export function activeGrant(account: PlanFields, now = new Date()): ActiveGrant | null {
  if (!account.grantPlan || !account.grantEndsAt || time(account.grantEndsAt) <= now.getTime()) return null
  const plan = planById(account.grantPlan).id
  const paid = paidPlanId(account)
  if (plan === 'free' || PLAN_RANK[plan] < PLAN_RANK[paid] || (plan === paid && account.status !== 'trialing')) return null
  return { plan, endsAt: new Date(account.grantEndsAt), credits: account.grantCredits ?? null, code: account.grantCode || null }
}

/** The plan the account has now: an access code's while it applies, else the paid plan in good standing, else Free. */
export function effectivePlanId(account: PlanFields, now = new Date()): PlanId {
  return activeGrant(account, now)?.plan || paidPlanId(account)
}

export function effectivePlan(account: PlanFields, now = new Date()): Plan {
  return PLANS[effectivePlanId(account, now)]
}

/** This month's allowances: the plan's (or the access code's credits), capped during a free trial. */
export function allowances(account: PlanFields & Pick<BillingAccount, 'admin'>, now = new Date()): { credits: number; textReminders: number } {
  const plan = effectivePlan(account, now)
  if (account.admin) return { credits: ADMIN_CREDITS, textReminders: plan.textReminders }
  const grant = activeGrant(account, now)
  if (grant) return { credits: grant.credits ?? plan.credits, textReminders: plan.textReminders }
  if (account.status !== 'trialing') return { credits: plan.credits, textReminders: plan.textReminders }
  return { credits: Math.min(plan.credits, TRIAL.credits), textReminders: Math.min(plan.textReminders, TRIAL.textReminders) }
}

/**
 * The account's billing record, opened on Free the first time it is needed. When a new credit month has begun, the
 * month's use starts again from zero (once, however many requests arrive together). Posts and ads of the account that
 * never finished give their credits back first (releaseStaleCharges), so the balance never counts a failed one, even
 * when the scheduled job is not running.
 */
export async function loadBilling(db: any, userId: string, now = new Date()): Promise<BillingAccount> {
  if (!userId) throw billingError(401, 'unauthenticated', 'Sign in to continue.')
  await ensureIndexes(db)
  await releaseStaleCharges(db, { now, ownerId: userId })
  let account: BillingAccount | null = await accounts(db).findOne({ id: userId }, { projection: { _id: 0 } })
  if (!account) {
    const period = creditPeriod(now, now)
    try {
      await accounts(db).updateOne(
        { id: userId },
        { $setOnInsert: { id: userId, plan: 'free', status: 'none', interval: null, creditAnchor: now, creditPeriodStart: period.start, creditsUsed: 0, textsUsed: 0, extraCredits: 0, createdAt: now, updatedAt: now } },
        { upsert: true },
      )
    } catch (error: any) {
      // Another request opened the record first.
      if (error?.code !== 11000) throw error
    }
    account = await accounts(db).findOne({ id: userId }, { projection: { _id: 0 } })
  }
  const period = creditPeriod(new Date(account!.creditAnchor), now)
  const current = time(account!.creditPeriodStart)
  // Only a later month resets: a request whose clock is behind, or a late webhook applied at its event's time, never
  // turns the month back (which would wipe what was used since).
  if (Number.isNaN(current) || current < period.start.getTime()) {
    // Only the first request of the new month resets it: the filter names the month it read.
    await accounts(db).updateOne(
      { id: userId, creditPeriodStart: account!.creditPeriodStart },
      { $set: { creditPeriodStart: period.start, creditsUsed: 0, textsUsed: 0, updatedAt: now } },
    )
    account = await accounts(db).findOne({ id: userId }, { projection: { _id: 0 } })
  }
  // An access code that ran out: once, a new credit month starts on the plan the account has now, as when a
  // subscription ends (only when the code was giving more than that plan).
  const ended = account!.grantPlan && account!.grantEndsAt && !account!.grantEndedAt && time(account!.grantEndsAt) <= now.getTime()
  if (ended) {
    const lifted = activeGrant(account!, new Date(time(account!.grantEndsAt) - 1)) !== null
    const set: Record<string, unknown> = { grantEndedAt: now, updatedAt: now }
    if (lifted) Object.assign(set, { creditAnchor: now, creditPeriodStart: now, creditsUsed: 0, textsUsed: 0 })
    await accounts(db).updateOne({ id: userId, grantEndsAt: account!.grantEndsAt, grantEndedAt: null }, { $set: set })
    account = await accounts(db).findOne({ id: userId }, { projection: { _id: 0 } })
  }
  // An admin works on Business terms; only this copy says so, so Stripe and the saved plan are untouched.
  if (await isAdminUser(db, userId)) return { ...account!, plan: 'business', status: 'active', interval: account!.interval || 'month', admin: true }
  return account!
}

/** Credits left: the month's first, then bought ones. */
export function creditsLeft(account: BillingAccount): { monthly: number; extra: number; total: number } {
  const monthly = Math.max(0, allowances(account).credits - (account.creditsUsed || 0))
  const extra = Math.max(0, account.extraCredits || 0)
  return { monthly, extra, total: monthly + extra }
}

export interface BillingSummary {
  plan: PlanId
  planName: string
  status: BillingStatus
  interval: Interval | null
  trial: { active: boolean; endsAt: Date | null; available: boolean }
  cancelAtPeriodEnd: boolean
  currentPeriodEnd: Date | null
  hasSubscription: boolean
  credits: { allowance: number; used: number; extra: number; left: number; approxPosts: number; renewsAt: Date }
  texts: { allowance: number; used: number; left: number }
  brands: { used: number; max: number }
  /** The person's own photos one post or story can use. */
  photosPerPost: number
  /** Variations one ad can have (each its own hook and picture); 0 without ads. */
  adVariations: number
  features: Record<Feature, boolean>
  imageQuality: ImageQuality
  /** An admin account: every feature, no subscription needed. */
  admin: boolean
  /** The plan the account pays for; `plan` differs from it while an access code applies. */
  paidPlan: PlanId
  /** The access code giving `plan` now, until `endsAt`; null when none applies. */
  grant: { plan: PlanId; endsAt: Date; code: string | null } | null
}

/** What the plan settings, the credits meter and upgrade prompts show. */
export async function getBillingSummary(db: any, userId: string, now = new Date()): Promise<BillingSummary> {
  const account = await loadBilling(db, userId, now)
  const brands = await db.collection('flows').countDocuments({ ownerId: userId })
  return summarize(account, brands, now)
}

export function summarize(account: BillingAccount, brands: number, now = new Date()): BillingSummary {
  const plan = effectivePlan(account, now)
  const paid = paidPlanId(account)
  const grant = activeGrant(account, now)
  const allowance = allowances(account, now)
  const left = creditsLeft(account)
  const textsUsed = account.textsUsed || 0
  return {
    plan: plan.id,
    planName: plan.name,
    status: account.status,
    // What the subscription says (its billing period, renewal date) only while there is one paid for.
    interval: paid === 'free' ? null : account.interval || null,
    trial: { active: account.status === 'trialing', endsAt: account.status === 'trialing' ? account.trialEnd || null : null, available: canStartTrial(account) },
    cancelAtPeriodEnd: Boolean(account.cancelAtPeriodEnd),
    currentPeriodEnd: paid === 'free' ? null : account.currentPeriodEnd || null,
    hasSubscription: Boolean(account.stripeSubscriptionId) && paid !== 'free',
    credits: { allowance: allowance.credits, used: Math.min(account.creditsUsed || 0, allowance.credits), extra: left.extra, left: left.total, approxPosts: approxPosts(left.total), renewsAt: creditPeriod(new Date(account.creditAnchor), now).end },
    texts: { allowance: allowance.textReminders, used: Math.min(textsUsed, allowance.textReminders), left: Math.max(0, allowance.textReminders - textsUsed) },
    brands: { used: brands, max: plan.brands },
    photosPerPost: plan.photosPerPost,
    adVariations: plan.adVariations,
    features: { scheduling: plan.scheduling, emailReminders: plan.emailReminders, textReminders: plan.textReminders > 0, customDesigns: plan.customDesigns, adDesigns: plan.adDesigns, postVoice: plan.postVoice },
    imageQuality: plan.imageQuality,
    admin: Boolean(account.admin),
    paidPlan: paid,
    grant: grant && { plan: grant.plan, endsAt: grant.endsAt, code: grant.code },
  }
}

/** A trial runs once per account, and only for an account that never had a subscription. */
export function canStartTrial(account: BillingAccount): boolean {
  return !account.trialUsed && !account.stripeSubscriptionId
}

// ─── Credits ─────────────────────────────────────────────────────────────────

export interface CreditCharge {
  id: string
  ownerId: string
  credits: number
  fromMonthly: number
  fromExtra: number
  periodStart: Date
  reason: string
  ref: string | null
  status: 'held' | 'settled' | 'refunded'
  createdAt: Date
}

const s = (n: number) => (n === 1 ? '' : 's')

/**
 * Takes `credits` from the account, the month's first, then bought ones, and records the charge. Refuses with
 * insufficient_credits (402) when the account has fewer left. Concurrent charges never overspend: each update only
 * applies to the balance it read.
 */
export async function chargeCredits(db: any, userId: string, credits: number, { reason = 'post', ref = null }: { reason?: string; ref?: string | null } = {}): Promise<CreditCharge> {
  if (!Number.isInteger(credits) || credits < 1) throw new Error('credits must be a positive whole number')
  for (let attempt = 0; attempt < 8; attempt++) {
    const account = await loadBilling(db, userId)
    const left = creditsLeft(account)
    if (credits > left.total) {
      const plan = effectivePlan(account)
      throw billingError(402, 'insufficient_credits',
        left.total
          ? `This needs ${credits} credit${s(credits)} and you have ${left.total} left. Buy extra credits or upgrade your plan to keep creating.`
          : `You've used all your credits${plan.id === 'free' ? ' for this month' : ''}. Buy extra credits or upgrade your plan to keep creating.`,
        { needed: credits, available: left.total, plan: plan.id, renewsAt: creditPeriod(new Date(account.creditAnchor)).end })
    }
    const fromMonthly = Math.min(credits, left.monthly), fromExtra = credits - fromMonthly
    const now = new Date()
    const result = await accounts(db).updateOne(
      { id: userId, creditPeriodStart: account.creditPeriodStart, creditsUsed: account.creditsUsed || 0, extraCredits: account.extraCredits || 0 },
      { $inc: { creditsUsed: fromMonthly, extraCredits: -fromExtra }, $set: { updatedAt: now } },
    )
    if (!result.matchedCount) continue
    const charge: CreditCharge = { id: `chg_${randomUUID()}`, ownerId: userId, credits, fromMonthly, fromExtra, periodStart: account.creditPeriodStart, reason, ref, status: 'held', createdAt: now }
    await db.collection('creditCharges').insertOne({ ...charge })
    return charge
  }
  throw Object.assign(new Error('Batkle is busy right now. Please try again in a minute.'), { status: 409 })
}

/** Gives a held charge back, once: the month's part only if it is still the same credit month. */
export async function refundCharge(db: any, userId: string, chargeId: string): Promise<boolean> {
  const result = await db.collection('creditCharges').updateOne({ id: chargeId, ownerId: userId, status: 'held' }, { $set: { status: 'refunded', refundedAt: new Date() } })
  if (!result.matchedCount) return false
  const charge: CreditCharge | null = await db.collection('creditCharges').findOne({ id: chargeId, ownerId: userId }, { projection: { _id: 0 } })
  if (!charge) return false
  const now = new Date()
  if (charge.fromMonthly > 0) {
    await accounts(db).updateOne({ id: userId, creditPeriodStart: charge.periodStart, creditsUsed: { $gte: charge.fromMonthly } }, { $inc: { creditsUsed: -charge.fromMonthly }, $set: { updatedAt: now } })
  }
  if (charge.fromExtra > 0) await accounts(db).updateOne({ id: userId }, { $inc: { extraCredits: charge.fromExtra }, $set: { updatedAt: now } })
  return true
}

/** Marks a held charge as used for good: it can no longer be refunded. */
export async function settleCharge(db: any, userId: string, chargeId: string): Promise<boolean> {
  const result = await db.collection('creditCharges').updateOne({ id: chargeId, ownerId: userId, status: 'held' }, { $set: { status: 'settled', settledAt: new Date() } })
  return Boolean(result.matchedCount)
}

/**
 * How many posts or ads a day an account gets its credits back for after their AI images were made. A post that fails
 * still costs nothing; past this, starting posts and dropping them after the images step would be a way to get AI
 * images for nothing, so the images count as paid for.
 */
export const IMAGE_REFUNDS_PER_DAY = 3

/**
 * Gives back the credits of a post or ad that was not made. When its AI images were made already (`aiImages`, set by
 * /resolve-assets) and the account had IMAGE_REFUNDS_PER_DAY such refunds in the last day, the charge is settled
 * instead. Answers 'refunded', 'settled', or null when the charge is not held (already settled or given back).
 */
export async function giveBackCharge(db: any, userId: string, chargeId: string, now = new Date()): Promise<'refunded' | 'settled' | null> {
  const charges = db.collection('creditCharges')
  const charge = await charges.findOne({ id: chargeId, ownerId: userId }, { projection: { _id: 0, status: 1, aiImages: 1 } })
  if (!charge || charge.status !== 'held') return null
  if ((charge.aiImages || 0) > 0) {
    const since = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const recent = await charges.countDocuments({ ownerId: userId, status: 'refunded', aiImages: { $gt: 0 }, refundedAt: { $gte: since } })
    if (recent >= IMAGE_REFUNDS_PER_DAY) return (await settleCharge(db, userId, chargeId)) ? 'settled' : null
  }
  return (await refundCharge(db, userId, chargeId)) ? 'refunded' : null
}

/** The latest charge for `ref` (a post's ID) that was not refunded, or null. */
export async function findCharge(db: any, userId: string, ref: string): Promise<CreditCharge | null> {
  if (!ref) return null
  const found = await db.collection('creditCharges').find({ ownerId: userId, ref, status: { $in: ['held', 'settled'] } }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(1).toArray()
  return found[0] || null
}

/**
 * How long a charge may stay held before it counts as a post or ad that failed. Each step of making one is a request
 * of a few minutes at most, and a finished post settles its charge at once, so after this nothing is still working on it.
 */
export const STALE_CHARGE_MS = 30 * 60 * 1000

/**
 * Gives back the credits of posts and ads that were never finished: a step failed without answering (a time-out or a
 * crash), the connection dropped, or the tab was closed mid-way. Nothing is charged for a post that was not made, even
 * when its images were, up to IMAGE_REFUNDS_PER_DAY a day (giveBackCharge). Run by the scheduled job for every account,
 * and by loadBilling for one (`ownerId`).
 */
export async function releaseStaleCharges(db: any, { now = new Date(), olderThanMs = STALE_CHARGE_MS, limit = 200, ownerId }: { now?: Date; olderThanMs?: number; limit?: number; ownerId?: string } = {}): Promise<{ refunded: number }> {
  const filter = { ...(ownerId ? { ownerId } : {}), status: 'held', createdAt: { $lt: new Date(now.getTime() - olderThanMs) } }
  const stale = await db.collection('creditCharges').find(filter, { projection: { _id: 0, id: 1, ownerId: 1 } }).limit(limit).toArray()
  let refunded = 0
  for (const charge of stale) if ((await giveBackCharge(db, charge.ownerId, charge.id, now)) === 'refunded') refunded++
  return { refunded }
}

/**
 * A post or ad whose making failed gives its credits back at once (POST /api/billing/release, sent by the browser when
 * a step failed or never answered). A post that was made keeps its charge. Returns what became of the charge:
 * 'refunded' (now, or already by the step that failed), 'settled' (the post was made, or its AI images count as paid
 * for: see giveBackCharge), or null when there is none.
 */
export async function releaseCharge(db: any, userId: string, ref: unknown): Promise<'refunded' | 'settled' | null> {
  if (typeof ref !== 'string' || !ref) return null
  const charges = db.collection('creditCharges')
  const [charge] = await charges.find({ ownerId: userId, ref }, { projection: { _id: 0, id: 1, status: 1 } }).sort({ createdAt: -1 }).limit(1).toArray()
  if (!charge) return null
  if (charge.status === 'held') await giveBackCharge(db, userId, charge.id)
  const now = await charges.findOne({ id: charge.id, ownerId: userId }, { projection: { _id: 0, status: 1 } })
  return now?.status === 'settled' ? 'settled' : 'refunded'
}

/** Adds bought credits once per `ref` (the Stripe checkout session): false when that ref was already counted. */
export async function grantExtraCredits(db: any, userId: string, credits: number, { ref, note = 'Credit pack' }: { ref: string; note?: string }): Promise<boolean> {
  if (!Number.isInteger(credits) || credits < 1) throw new Error('credits must be a positive whole number')
  if (!ref) throw new Error('ref is required')
  await loadBilling(db, userId)
  try {
    await db.collection('creditGrants').insertOne({ ref, ownerId: userId, credits, note: String(note).slice(0, 200), createdAt: new Date() })
  } catch (error: any) {
    if (error?.code === 11000) return false
    throw error
  }
  await accounts(db).updateOne({ id: userId }, { $inc: { extraCredits: credits }, $set: { updatedAt: new Date() } })
  return true
}

/** Counts one text reminder against this month's allowance: false when none are left (nothing is counted then). */
export async function takeTextReminder(db: any, userId: string): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const account = await loadBilling(db, userId)
    const used = account.textsUsed || 0
    if (used >= allowances(account).textReminders) return false
    const result = await accounts(db).updateOne({ id: userId, creditPeriodStart: account.creditPeriodStart, textsUsed: used }, { $inc: { textsUsed: 1 }, $set: { updatedAt: new Date() } })
    if (result.matchedCount) return true
  }
  return false
}

/** Gives back a text reminder that could not be sent. */
export async function returnTextReminder(db: any, userId: string) {
  await accounts(db).updateOne({ id: userId, textsUsed: { $gte: 1 } }, { $inc: { textsUsed: -1 }, $set: { updatedAt: new Date() } })
}

// ─── Plan features and limits ────────────────────────────────────────────────

/** How upgrade messages name each feature, and whether the name is plural ("are part of", "use them"). */
const FEATURE_NAMES: Record<Feature, [string, boolean]> = {
  scheduling: ['Scheduling posts', false],
  emailReminders: ['Email reminders', true],
  textReminders: ['Text reminders', true],
  customDesigns: ['Creating your own designs', false],
  adDesigns: ['Facebook and Instagram ads', true],
  postVoice: ['Writing in the voice of your own posts', false],
}

export async function hasFeature(db: any, userId: string, feature: Feature): Promise<boolean> {
  const plan = effectivePlan(await loadBilling(db, userId))
  return feature === 'textReminders' ? plan.textReminders > 0 : Boolean(plan[feature])
}

/** Refuses with upgrade_required (402) unless the account's plan includes `feature`. */
export async function requireFeature(db: any, userId: string, feature: Feature) {
  if (await hasFeature(db, userId, feature)) return
  const needed = cheapestPlanWith(feature)
  const [name, plural] = FEATURE_NAMES[feature]
  throw billingError(402, 'upgrade_required', `${name} ${plural ? 'are' : 'is'} part of ${needed.name}${needed.id === 'business' ? '' : ' and Business'}. Upgrade to use ${plural ? 'them' : 'it'}.`, { feature, requiredPlan: needed.id })
}

/** Refuses with limit_reached (402) when the account already has as many brands as its plan allows. */
export async function requireBrandSlot(db: any, userId: string) {
  const account = await loadBilling(db, userId)
  const plan = effectivePlan(account)
  const used = await db.collection('flows').countDocuments({ ownerId: userId })
  if (used < plan.brands || account.admin) return
  const next = cheapestPlanForBrands(used + 1)
  throw billingError(402, 'limit_reached', next
    ? `Your ${plan.name} plan includes ${plan.brands} brand${s(plan.brands)}. Upgrade to ${next.name} to add another, or delete a brand you no longer use.`
    : `Your ${plan.name} plan includes ${plan.brands} brands. Contact us to add more, or delete a brand you no longer use.`,
  { limit: 'brands', max: plan.brands, used, requiredPlan: next?.id || null })
}

/** Refuses with limit_reached (402) when a post has more of the person's own photos than their plan adds to one. */
export async function requirePhotoRoom(db: any, userId: string, photos: number) {
  const plan = effectivePlan(await loadBilling(db, userId))
  if (photos <= plan.photosPerPost) return
  const next = cheapestPlanForPhotos(photos)
  throw billingError(402, 'limit_reached', next
    ? `A post on the ${plan.name} plan takes up to ${plan.photosPerPost} photos. Upgrade to ${next.name} to add up to ${next.photosPerPost}.`
    : `A post can use up to ${plan.photosPerPost} of your photos.`,
  { limit: 'photos', max: plan.photosPerPost, wanted: photos, requiredPlan: next?.id || null })
}

/** Refuses with limit_reached (402) when an ad asks for more variations than the account's plan makes. */
export async function requireAdVariations(db: any, userId: string, variations: number) {
  const plan = effectivePlan(await loadBilling(db, userId))
  if (variations <= plan.adVariations) return
  const next = cheapestPlanForAdVariations(variations)
  throw billingError(402, 'limit_reached', next
    ? `An ad on the ${plan.name} plan has up to ${plan.adVariations} variation${s(plan.adVariations)}. Upgrade to ${next.name} for up to ${next.adVariations}.`
    : `An ad can have up to ${plan.adVariations} variations.`,
  { limit: 'adVariations', max: plan.adVariations, wanted: variations, requiredPlan: next?.id || null })
}

/** Standard images on Free, the best model on paid plans. */
export async function imageQualityFor(db: any, userId: string | null | undefined): Promise<ImageQuality> {
  if (!userId) return 'standard'
  return effectivePlan(await loadBilling(db, userId)).imageQuality
}

// ─── Subscriptions (written by the Stripe webhook) ───────────────────────────

export interface SubscriptionUpdate {
  planId: PlanId
  status: BillingStatus
  interval: Interval | null
  stripeCustomerId?: string | null
  stripeSubscriptionId?: string | null
  currentPeriodStart?: Date | null
  currentPeriodEnd?: Date | null
  cancelAtPeriodEnd?: boolean
  trialEnd?: Date | null
}

/** The account that Stripe customer belongs to, or null. */
export async function findBillingByCustomer(db: any, stripeCustomerId: string): Promise<BillingAccount | null> {
  if (!stripeCustomerId) return null
  await ensureIndexes(db)
  return accounts(db).findOne({ stripeCustomerId }, { projection: { _id: 0 } })
}

export async function setStripeCustomer(db: any, userId: string, stripeCustomerId: string) {
  await loadBilling(db, userId)
  await accounts(db).updateOne({ id: userId }, { $set: { stripeCustomerId, updatedAt: new Date() } })
}

/**
 * Records the subscription's state. When the plan the account has changes (an upgrade, a downgrade, a trial that
 * starts or turns paid, a subscription that ends), a new credit month starts from that moment with nothing used.
 */
export async function applySubscription(db: any, userId: string, update: SubscriptionUpdate, now = new Date()) {
  const account = await loadBilling(db, userId, now)
  // Both with the account's access code, so subscribing to the plan a code already gives keeps the month's credits. A
  // trial counts only where its credit cap applies, which a code lifts.
  const next = { ...account, plan: update.planId, status: update.status }
  const before = { plan: effectivePlanId(account, now), trialing: account.status === 'trialing' && !activeGrant(account, now) }
  const after = { plan: effectivePlanId(next, now), trialing: update.status === 'trialing' && !activeGrant(next, now) }
  const set: Record<string, unknown> = {
    plan: update.planId,
    status: update.status,
    interval: update.interval,
    cancelAtPeriodEnd: Boolean(update.cancelAtPeriodEnd),
    currentPeriodEnd: update.currentPeriodEnd || null,
    trialEnd: update.trialEnd || null,
    updatedAt: now,
  }
  if (update.stripeCustomerId !== undefined) set.stripeCustomerId = update.stripeCustomerId
  if (update.stripeSubscriptionId !== undefined) set.stripeSubscriptionId = update.stripeSubscriptionId
  if (update.status === 'trialing') set.trialUsed = true
  if (before.plan !== after.plan || before.trialing !== after.trialing) {
    const start = update.currentPeriodStart && time(update.currentPeriodStart) <= now.getTime() ? new Date(update.currentPeriodStart) : now
    const anchor = after.plan === 'free' ? now : start
    Object.assign(set, { creditAnchor: anchor, creditPeriodStart: creditPeriod(anchor, now).start, creditsUsed: 0, textsUsed: 0 })
  }
  await accounts(db).updateOne({ id: userId }, { $set: set })
  return loadBilling(db, userId, now)
}

// ─── Access codes (redeemed through lib/billing/codes.ts) ───────────────────

export interface GrantInput { plan: PlanId; endsAt: Date; credits?: number | null; code?: string | null; codeId?: string | null }

/**
 * Gives the account `grant.plan` until `grant.endsAt` without paying, replacing an earlier code's access. When the plan
 * the account has changes, a new credit month starts now with nothing used, as when a subscription starts.
 */
export async function applyGrant(db: any, userId: string, grant: GrantInput, now = new Date()) {
  const account = await loadBilling(db, userId, now)
  const fields = {
    grantPlan: grant.plan,
    grantEndsAt: grant.endsAt,
    grantCredits: grant.credits ?? null,
    grantCode: grant.code ?? null,
    grantCodeId: grant.codeId ?? null,
    grantStartedAt: now,
    grantEndedAt: null,
  }
  const set: Record<string, unknown> = { ...fields, updatedAt: now }
  if (effectivePlanId(account, now) !== effectivePlanId({ ...account, ...fields }, now)) {
    Object.assign(set, { creditAnchor: now, creditPeriodStart: now, creditsUsed: 0, textsUsed: 0 })
  }
  await accounts(db).updateOne({ id: userId }, { $set: set })
  return loadBilling(db, userId, now)
}

/** Ends an access code's access now (the admin's "End now"); false when the account has none running. */
export async function endGrant(db: any, userId: string, now = new Date()): Promise<boolean> {
  const result = await accounts(db).updateOne({ id: userId, grantEndedAt: null, grantEndsAt: { $gt: now } }, { $set: { grantEndsAt: now, updatedAt: now } })
  if (!result.matchedCount) return false
  await loadBilling(db, userId, now)
  return true
}
