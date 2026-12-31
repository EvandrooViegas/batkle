import { randomInt, randomUUID } from 'node:crypto'
import { PLANS, isPaidPlanId } from './plans'
import type { PlanId } from './plans'
import { PLAN_RANK, activeGrant, applyGrant, endGrant, loadBilling, paidPlanId } from './account'

/**
 * Access codes (server only): the admin makes a code in /admin → Codes that gives Pro or Business for a while, with
 * no card, to people who promote or test Batkle. Someone signed in redeems it in Settings → Plan & billing, or by
 * opening its link (/app/settings?code=…, which survives signing up). A code has a plan, how long access lasts
 * (days from redeeming, or until a date), how many accounts can use it, optionally a last day to redeem it and its
 * own credits a month, and a note on who it is for. Each account uses a code once. When the access ends the account
 * is back on Free, or on the plan it pays for (account.ts: activeGrant, loadBilling).
 *
 * Codes never touch Stripe and never cost anything; Stripe's own discount codes are entered at checkout.
 *
 * Collections: `accessCodes` (the codes, with how often each was used), `accessRedemptions` (who used which code, for
 * how long) and `accessCodeAttempts` (tries per account per hour, so codes cannot be guessed).
 */

const DAY = 86_400_000
const HOUR = 3_600_000
/** Redeem tries per account per hour, right or wrong. */
export const ATTEMPTS_PER_HOUR = 10
export const LIMITS = { days: 365, uses: 1000, credits: 5000, note: 200, yearsAhead: 2 }
/** Made-up codes: BATKLE- and six characters, without ones that read alike (0/O, 1/I). */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE = /^[A-Z0-9][A-Z0-9-]{2,30}[A-Z0-9]$/

export interface AccessCode {
  id: string
  code: string
  plan: PlanId
  /** Access lasts this many days from redeeming, or until `endsOn` (the last moment of that day, UTC). */
  days: number | null
  endsOn: Date | null
  /** Credits a month while the access lasts; null for the plan's own. */
  credits: number | null
  maxUses: number
  uses: number
  /** The last moment the code can be redeemed (end of that day, UTC); null for no limit. */
  redeemBy: Date | null
  note: string
  active: boolean
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

const codeError = (status: number, message: string) => Object.assign(new Error(message), { status, expose: true })
const time = (value: unknown) => new Date(value as any).getTime()
const longDate = (date: Date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)

const codes = (db: any) => db.collection('accessCodes')
const redemptions = (db: any) => db.collection('accessRedemptions')

let indexes: Promise<unknown> | null = null
function ensureIndexes(db: any) {
  indexes ||= Promise.all([
    codes(db).createIndex({ id: 1 }, { unique: true }),
    codes(db).createIndex({ code: 1 }, { unique: true }),
    redemptions(db).createIndex({ id: 1 }, { unique: true }),
    redemptions(db).createIndex({ codeId: 1, userId: 1 }, { unique: true }),
    db.collection('accessCodeAttempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]).catch(error => { indexes = null; console.warn('[codes] could not create indexes:', error?.message) })
  return indexes
}

/** A code as people type it, made comparable: capitals, no spaces. Empty when it cannot be a code. */
export function normalizeCode(value: unknown): string {
  const text = typeof value === 'string' ? value.toUpperCase().replace(/\s+/g, '') : ''
  return CODE.test(text) ? text : ''
}

/** A new code nobody can guess, e.g. BATKLE-7KQ2MX. */
export function generateCode(): string {
  let tail = ''
  for (let i = 0; i < 6; i++) tail += ALPHABET[randomInt(ALPHABET.length)]
  return `BATKLE-${tail}`
}

/** The last moment of a YYYY-MM-DD day in UTC, or null when it is not a real date. */
function endOfDay(value: unknown): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T23:59:59.999Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date
}

const wholeNumber = (value: unknown, min: number, max: number) => {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max ? n : null
}

/**
 * The admin's new code, checked: `{ plan, days | until, uses, credits?, redeemBy?, note?, code? }`. Dates are
 * YYYY-MM-DD and count to the end of that day. A 400 with a message for the form otherwise.
 */
export function readCodeInput(body: any, now = new Date()): Omit<AccessCode, 'id' | 'uses' | 'active' | 'createdBy' | 'createdAt' | 'updatedAt'> {
  if (!isPaidPlanId(body?.plan)) throw codeError(400, 'Choose Pro or Business.')
  const latest = now.getTime() + LIMITS.yearsAhead * 365 * DAY
  let days: number | null = null, endsOn: Date | null = null
  if (body?.until != null && body.until !== '') {
    endsOn = endOfDay(body.until)
    if (!endsOn || endsOn.getTime() <= now.getTime()) throw codeError(400, 'That last day of access has passed. Choose a later one.')
    if (endsOn.getTime() > latest) throw codeError(400, `Access can last up to ${LIMITS.yearsAhead} years.`)
  } else {
    days = wholeNumber(body?.days, 1, LIMITS.days)
    if (days === null) throw codeError(400, `Access lasts from 1 to ${LIMITS.days} days.`)
  }
  const maxUses = wholeNumber(body?.uses, 1, LIMITS.uses)
  if (maxUses === null) throw codeError(400, `A code can be used by 1 to ${LIMITS.uses} accounts.`)
  let credits: number | null = null
  if (body?.credits != null && body.credits !== '') {
    credits = wholeNumber(body.credits, 1, LIMITS.credits)
    if (credits === null) throw codeError(400, `Credits a month go from 1 to ${LIMITS.credits}.`)
  }
  let redeemBy: Date | null = null
  if (body?.redeemBy != null && body.redeemBy !== '') {
    redeemBy = endOfDay(body.redeemBy)
    if (!redeemBy || redeemBy.getTime() <= now.getTime()) throw codeError(400, 'That last day to use the code has passed. Choose a later one.')
    if (redeemBy.getTime() > latest) throw codeError(400, `A code can stay open for up to ${LIMITS.yearsAhead} years.`)
  }
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, LIMITS.note) : ''
  let code = ''
  if (typeof body?.code === 'string' && body.code.trim()) {
    code = normalizeCode(body.code)
    if (!code) throw codeError(400, 'A code is 4 to 32 letters, numbers and dashes, starting and ending with a letter or number.')
  }
  return { code, plan: body.plan, days, endsOn, credits, maxUses, redeemBy, note }
}

/** Saves a new code (made up when none was typed). 409 when the typed code exists already. */
export async function createCode(db: any, adminId: string, body: any, now = new Date()): Promise<AccessCode> {
  await ensureIndexes(db)
  const input = readCodeInput(body, now)
  for (let attempt = 0; attempt < 5; attempt++) {
    const record: AccessCode = { ...input, code: input.code || generateCode(), id: `acc_${randomUUID()}`, uses: 0, active: true, createdBy: adminId, createdAt: now, updatedAt: now }
    try {
      await codes(db).insertOne({ ...record })
      return record
    } catch (error: any) {
      if (error?.code !== 11000) throw error
      if (input.code) throw codeError(409, `The code ${input.code} exists already. Choose another.`)
    }
  }
  throw codeError(500, 'No new code could be made. Please try again.')
}

/** Where a code stands: switched off, past its last day, used up, or open. */
export function codeStatus(code: AccessCode, now = new Date()): 'off' | 'expired' | 'used up' | 'active' {
  if (!code.active) return 'off'
  if ((code.redeemBy && time(code.redeemBy) < now.getTime()) || (code.endsOn && time(code.endsOn) <= now.getTime())) return 'expired'
  if (code.uses >= code.maxUses) return 'used up'
  return 'active'
}

/** Switches a code off (no one else can redeem it; access already given stays) or back on. */
export async function setCodeActive(db: any, id: string, active: boolean, now = new Date()): Promise<boolean> {
  const result = await codes(db).updateOne({ id }, { $set: { active: Boolean(active), updatedAt: now } })
  return Boolean(result.matchedCount)
}

/**
 * Every code, newest first, each with who redeemed it: their account, when, until when, and whether that access is
 * running now, ended (ran out or ended early) or replaced by another code they redeemed later.
 */
export async function listCodes(db: any, now = new Date()) {
  await ensureIndexes(db)
  const all: AccessCode[] = await codes(db).find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(500).toArray()
  const used = all.length ? await redemptions(db).find({ codeId: { $in: all.map(c => c.id) } }, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray() : []
  const userIds = [...new Set(used.map((r: any) => r.userId))]
  const [users, accounts] = userIds.length
    ? await Promise.all([
      db.collection('users').find({ id: { $in: userIds } }, { projection: { _id: 0, id: 1, email: 1, name: 1 } }).toArray(),
      db.collection('billingAccounts').find({ id: { $in: userIds } }, { projection: { _id: 0, id: 1, grantCodeId: 1, grantEndsAt: 1, grantEndedAt: 1 } }).toArray(),
    ])
    : [[], []]
  const userById = new Map(users.map((u: any) => [u.id, u]))
  const accountById = new Map(accounts.map((a: any) => [a.id, a]))
  return all.map(code => ({
    ...code,
    status: codeStatus(code, now),
    redemptions: used.filter((r: any) => r.codeId === code.id).map((r: any) => {
      const account: any = accountById.get(r.userId), user: any = userById.get(r.userId)
      const current = account?.grantCodeId === code.id
      const endsAt = current && account.grantEndsAt ? new Date(account.grantEndsAt) : new Date(r.endsAt)
      const running = current && !account.grantEndedAt && endsAt.getTime() > now.getTime()
      return {
        id: r.id,
        userId: r.userId,
        email: user?.email || '',
        name: user?.name || '',
        redeemedAt: r.createdAt,
        endsAt: r.endedAt && time(r.endedAt) < endsAt.getTime() ? new Date(r.endedAt) : endsAt,
        state: running ? 'active' : !current && new Date(r.endsAt).getTime() > now.getTime() && !r.endedAt ? 'replaced' : 'ended',
      }
    }),
  }))
}

/** Counts one redeem try for the account this hour: 429 past ATTEMPTS_PER_HOUR, so codes cannot be guessed. */
async function countAttempt(db: any, userId: string, now: Date) {
  const slot = Math.floor(now.getTime() / HOUR)
  const id = `${userId}:${slot}`
  const attempts = db.collection('accessCodeAttempts')
  await attempts.updateOne({ id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 2) * HOUR) } }, { upsert: true })
  const row = await attempts.findOne({ id }, { projection: { _id: 0, count: 1 } })
  if ((row?.count || 0) > ATTEMPTS_PER_HOUR) throw codeError(429, 'Too many tries. Please wait an hour and try again.')
}

export const UNKNOWN_CODE = 'That code doesn’t exist. Check it and try again. A discount code goes in at checkout, when you choose a plan.'

/**
 * Redeems a code for the account: checks it is open, that the account has not used it and that it gives more than the
 * account has (a higher plan than it pays for, or more time on the plan a code already gives), takes one use and gives
 * the access. Each refusal is a message for the person. Returns the plan and until when.
 */
export async function redeemCode(db: any, userId: string, value: unknown, now = new Date()): Promise<{ plan: PlanId; planName: string; endsAt: Date }> {
  await ensureIndexes(db)
  await countAttempt(db, userId, now)
  if (typeof value !== 'string' || !value.trim()) throw codeError(400, 'Enter your code.')
  const text = normalizeCode(value)
  const code: AccessCode | null = text ? await codes(db).findOne({ code: text }, { projection: { _id: 0 } }) : null
  if (!code || !code.active) throw codeError(404, UNKNOWN_CODE)
  if (code.redeemBy && time(code.redeemBy) < now.getTime()) throw codeError(410, 'This code has expired.')
  const endsAt = code.days ? new Date(now.getTime() + code.days * DAY) : new Date(code.endsOn as Date)
  if (Number.isNaN(endsAt.getTime()) || endsAt.getTime() <= now.getTime()) throw codeError(410, 'This code has expired.')
  if (await redemptions(db).findOne({ codeId: code.id, userId }, { projection: { _id: 0, id: 1 } })) throw codeError(409, 'You’ve already used this code.')
  if (code.uses >= code.maxUses) throw codeError(410, 'This code has been used up.')

  const account = await loadBilling(db, userId, now)
  if (account.admin) throw codeError(409, 'Your admin account has every feature already.')
  const paid = paidPlanId(account)
  if (PLAN_RANK[code.plan] < PLAN_RANK[paid] || (code.plan === paid && account.status !== 'trialing')) {
    throw codeError(409, `Your ${PLANS[paid].name} plan already includes everything this code gives.`)
  }
  const current = activeGrant(account, now)
  if (current && (PLAN_RANK[code.plan] < PLAN_RANK[current.plan] || (code.plan === current.plan && endsAt.getTime() <= current.endsAt.getTime()))) {
    throw codeError(409, `You already have ${PLANS[current.plan].name} until ${longDate(current.endsAt)}, which this code wouldn’t add to.`)
  }

  // One use, taken only while one is left: two accounts racing for the last use can't both get it.
  const claimed = await codes(db).updateOne({ id: code.id, active: true, uses: { $lt: code.maxUses } }, { $inc: { uses: 1 }, $set: { updatedAt: now } })
  if (!claimed.matchedCount) throw codeError(410, 'This code has been used up.')
  try {
    await redemptions(db).insertOne({ id: `red_${randomUUID()}`, codeId: code.id, code: code.code, userId, plan: code.plan, credits: code.credits, endsAt, endedAt: null, createdAt: now })
  } catch (error: any) {
    await codes(db).updateOne({ id: code.id }, { $inc: { uses: -1 } })
    if (error?.code === 11000) throw codeError(409, 'You’ve already used this code.')
    throw error
  }
  await applyGrant(db, userId, { plan: code.plan, endsAt, credits: code.credits, code: code.code, codeId: code.id }, now)
  return { plan: code.plan, planName: PLANS[code.plan].name, endsAt }
}

/** Ends one person's access from a code now (the admin's "End now"). 404 when there is no such redemption. */
export async function endRedemption(db: any, redemptionId: string, now = new Date()): Promise<void> {
  const redemption = await redemptions(db).findOne({ id: redemptionId }, { projection: { _id: 0 } })
  if (!redemption) throw codeError(404, 'Not found')
  const account = await db.collection('billingAccounts').findOne({ id: redemption.userId }, { projection: { _id: 0, grantCodeId: 1 } })
  if (account?.grantCodeId === redemption.codeId) await endGrant(db, redemption.userId, now)
  await redemptions(db).updateOne({ id: redemption.id, endedAt: null }, { $set: { endedAt: now } })
}
