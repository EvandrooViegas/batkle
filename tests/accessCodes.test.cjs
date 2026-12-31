const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { randomInt, randomUUID } = require('node:crypto')
const { stripTypeScriptTypes } = require('node:module')
const { setup } = require('./billingAccount.test.cjs')

// Access codes (lib/billing/codes.ts) on the billing account (lib/billing/account.ts), against the fake database the
// billing tests use.

const strip = file => stripTypeScriptTypes(fs.readFileSync(file, 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, ''))
const { PLANS, isPaidPlanId } = new Function(strip('lib/billing/plans.ts') + ';return { PLANS, isPaidPlanId }')()
const CODE_EXPORTS = ['normalizeCode', 'generateCode', 'readCodeInput', 'createCode', 'codeStatus', 'setCodeActive', 'listCodes', 'redeemCode', 'endRedemption', 'ATTEMPTS_PER_HOUR', 'UNKNOWN_CODE']

/** lib/billing/codes.ts on the given billing module, reading time from its clock. */
function loadCodes(billing, clock) {
  const deps = { randomInt, randomUUID, Date: clock.Date, PLANS, isPaidPlanId, PLAN_RANK: billing.PLAN_RANK, activeGrant: billing.activeGrant, applyGrant: billing.applyGrant, endGrant: billing.endGrant, loadBilling: billing.loadBilling, paidPlanId: billing.paidPlanId }
  return new Function(...Object.keys(deps), strip('lib/billing/codes.ts') + `;return {${CODE_EXPORTS.join(',')}}`)(...Object.values(deps))
}

const DAY = 86_400_000
const START = '2026-12-08T10:00:00Z'
const ADMIN = 'admin_1'

function world(options = {}) {
  const env = setup({ start: START, ...options })
  return { ...env, codes: loadCodes(env.billing, env.clock) }
}
const make = (w, body) => w.codes.createCode(w.db, ADMIN, { plan: 'pro', days: 30, uses: 1, ...body })
const summary = (w, user) => w.billing.getBillingSummary(w.db, user)
const rejects = async (promise, status, pattern) => {
  await assert.rejects(promise, error => {
    assert.equal(error.status, status)
    if (pattern) assert.match(error.message, pattern)
    return true
  })
}

test('a code is checked before it is saved', () => {
  const { codes } = world()
  const now = new Date(START)
  const read = body => codes.readCodeInput({ plan: 'pro', days: 30, uses: 1, ...body }, now)
  assert.throws(() => read({ plan: 'free' }), /Pro or Business/)
  assert.throws(() => read({ days: 0 }), /1 to 365 days/)
  assert.throws(() => read({ days: 400 }), /1 to 365 days/)
  assert.throws(() => read({ days: undefined, until: '2026-12-07' }), /has passed/)
  assert.throws(() => read({ days: undefined, until: '2026-02-30' }), /has passed/)
  assert.equal(read({ days: undefined, until: '2026-12-08' }).endsOn.toISOString(), '2026-12-08T23:59:59.999Z', 'today is a last day')
  assert.throws(() => read({ uses: 0 }), /1 to 1000 accounts/)
  assert.throws(() => read({ credits: -5 }), /Credits a month/)
  assert.throws(() => read({ code: 'a b' }), /4 to 32 letters/)
  assert.throws(() => read({ redeemBy: '2020-01-01' }), /last day to use the code has passed/)

  const fixed = read({ days: undefined, until: '2027-01-31', code: ' ana-30 ', credits: '80', uses: '5', note: '  Ana  ' })
  assert.equal(fixed.code, 'ANA-30')
  assert.equal(fixed.days, null)
  assert.equal(fixed.endsOn.toISOString(), '2027-01-31T23:59:59.999Z')
  assert.equal(fixed.credits, 80)
  assert.equal(fixed.maxUses, 5)
  assert.equal(fixed.note, 'Ana')
  assert.match(codes.generateCode(), /^BATKLE-[A-HJ-NP-Z2-9]{6}$/)
})

test('a made-up code is unique, and a typed code that exists already is refused', async () => {
  const w = world()
  const a = await make(w), b = await make(w)
  assert.notEqual(a.code, b.code)
  await make(w, { code: 'ANA-30' })
  await rejects(make(w, { code: 'ana-30' }), 409, /exists already/)
})

test('redeeming gives the plan for the code’s days, with the plan’s credits and features, and no card', async () => {
  const w = world()
  const code = await make(w, { plan: 'business', days: 30 })
  // Free credits partly used before.
  const charge = await w.billing.chargeCredits(w.db, 'u1', 10)
  await w.billing.settleCharge(w.db, 'u1', charge.id)

  const result = await w.codes.redeemCode(w.db, 'u1', ` ${code.code.toLowerCase()} `)
  assert.equal(result.plan, 'business')
  assert.equal(new Date(result.endsAt).getTime(), Date.parse(START) + 30 * DAY)

  const s = await summary(w, 'u1')
  assert.equal(s.plan, 'business')
  assert.equal(s.paidPlan, 'free')
  assert.equal(s.hasSubscription, false)
  assert.equal(s.grant.code, code.code)
  assert.equal(s.credits.allowance, PLANS.business.credits)
  assert.equal(s.credits.left, PLANS.business.credits, 'a new credit month starts with the code')
  assert.equal(s.brands.max, PLANS.business.brands)
  assert.equal(await w.billing.hasFeature(w.db, 'u1', 'adDesigns'), true)
})

test('a code’s own credits replace the plan’s while it runs', async () => {
  const w = world()
  const code = await make(w, { credits: 40 })
  await w.codes.redeemCode(w.db, 'u1', code.code)
  const s = await summary(w, 'u1')
  assert.equal(s.plan, 'pro')
  assert.equal(s.credits.allowance, 40)
})

test('when access ends the account is back on Free, once, with a fresh Free month', async () => {
  const w = world()
  const code = await make(w, { days: 7 })
  await w.codes.redeemCode(w.db, 'u1', code.code)
  const charge = await w.billing.chargeCredits(w.db, 'u1', 120)
  await w.billing.settleCharge(w.db, 'u1', charge.id)

  w.clock.advance(7 * DAY + 1000)
  const s = await summary(w, 'u1')
  assert.equal(s.plan, 'free')
  assert.equal(s.grant, null)
  assert.equal(s.credits.left, PLANS.free.credits, 'Pro use does not leave Free at zero')
  assert.equal(await w.billing.hasFeature(w.db, 'u1', 'scheduling'), false)

  const stored = w.db.table('billingAccounts').find(a => a.id === 'u1')
  const endedAt = stored.grantEndedAt
  assert.ok(endedAt)
  // Later reads leave it alone: spending Free credits isn't undone by another reset.
  const spent = await w.billing.chargeCredits(w.db, 'u1', 5)
  await w.billing.settleCharge(w.db, 'u1', spent.id)
  w.clock.advance(1000)
  assert.equal((await summary(w, 'u1')).credits.left, PLANS.free.credits - 5)
  assert.equal(w.db.table('billingAccounts').find(a => a.id === 'u1').grantEndedAt.getTime(), endedAt.getTime())
})

test('a code with a fixed last day ends then, whenever it was used', async () => {
  const w = world()
  const code = await make(w, { days: undefined, until: '2026-12-20' })
  w.clock.advance(5 * DAY)
  const result = await w.codes.redeemCode(w.db, 'u1', code.code)
  assert.equal(new Date(result.endsAt).toISOString(), '2026-12-20T23:59:59.999Z')
  w.clock.set('2026-12-21T00:00:00Z')
  await rejects(w.codes.redeemCode(w.db, 'u2', code.code), 410, /expired/)
  assert.equal((await summary(w, 'u1')).plan, 'free')
})

test('each account uses a code once, and no more accounts than it allows', async () => {
  const w = world()
  const code = await make(w, { uses: 2 })
  await w.codes.redeemCode(w.db, 'u1', code.code)
  await rejects(w.codes.redeemCode(w.db, 'u1', code.code), 409, /already used this code/)
  await w.codes.redeemCode(w.db, 'u2', code.code)
  await rejects(w.codes.redeemCode(w.db, 'u3', code.code), 410, /used up/)
  assert.equal(w.db.table('accessCodes')[0].uses, 2)
  assert.equal((await summary(w, 'u3')).plan, 'free')
})

test('accounts racing for a code’s last use: only one gets it', async () => {
  const w = world({ interleave: true })
  const code = await make(w, { uses: 1 })
  const results = await Promise.allSettled(['u1', 'u2', 'u3'].map(user => w.codes.redeemCode(w.db, user, code.code)))
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal(w.db.table('accessCodes')[0].uses, 1)
  assert.equal(w.db.table('accessRedemptions').length, 1)
})

test('a code that gives nothing more is refused; a higher plan or more time is taken', async () => {
  const w = world()
  const pro = await make(w, { plan: 'pro', days: 30, uses: 10 })
  const proLonger = await make(w, { plan: 'pro', days: 60, uses: 10 })
  const business = await make(w, { plan: 'business', days: 10, uses: 10 })

  // A paying Business customer gains nothing from Pro.
  await w.billing.applySubscription(w.db, 'paying', { planId: 'business', status: 'active', interval: 'month', stripeCustomerId: 'cus_1', stripeSubscriptionId: 'sub_1' })
  await rejects(w.codes.redeemCode(w.db, 'paying', pro.code), 409, /Business plan already includes/)

  // Business from a code, then a Pro code: refused. More Business time would be taken.
  await w.codes.redeemCode(w.db, 'u1', business.code)
  await rejects(w.codes.redeemCode(w.db, 'u1', pro.code), 409, /already have Business/)

  // Pro for 30 days, then Pro for 60: extended.
  await w.codes.redeemCode(w.db, 'u2', pro.code)
  await w.codes.redeemCode(w.db, 'u2', proLonger.code)
  assert.equal(new Date((await summary(w, 'u2')).grant.endsAt).getTime(), Date.parse(START) + 60 * DAY)
})

test('a Pro subscriber with a Business code has Business, then Pro again; Stripe’s state is untouched', async () => {
  const w = world()
  await w.billing.applySubscription(w.db, 'u1', { planId: 'pro', status: 'active', interval: 'year', stripeCustomerId: 'cus_1', stripeSubscriptionId: 'sub_1' })
  const code = await make(w, { plan: 'business', days: 14 })
  await w.codes.redeemCode(w.db, 'u1', code.code)
  let s = await summary(w, 'u1')
  assert.equal(s.plan, 'business')
  assert.equal(s.paidPlan, 'pro')
  assert.equal(s.interval, 'year')
  assert.equal(s.hasSubscription, true)
  const stored = w.db.table('billingAccounts').find(a => a.id === 'u1')
  assert.equal(stored.plan, 'pro')
  assert.equal(stored.status, 'active')

  w.clock.advance(15 * DAY)
  s = await summary(w, 'u1')
  assert.equal(s.plan, 'pro')
  assert.equal(s.grant, null)
  assert.equal(s.credits.allowance, PLANS.pro.credits)
})

test('a trial never cuts a code’s credits, and subscribing to the code’s plan keeps the month', async () => {
  const w = world()
  const code = await make(w, { plan: 'pro', days: 30 })
  await w.codes.redeemCode(w.db, 'u1', code.code)
  const charge = await w.billing.chargeCredits(w.db, 'u1', 20)
  await w.billing.settleCharge(w.db, 'u1', charge.id)

  await w.billing.applySubscription(w.db, 'u1', { planId: 'pro', status: 'trialing', interval: 'month', stripeCustomerId: 'cus_1', stripeSubscriptionId: 'sub_1', trialEnd: new Date(Date.parse(START) + 7 * DAY) })
  const s = await summary(w, 'u1')
  assert.equal(s.plan, 'pro')
  assert.equal(s.credits.allowance, PLANS.pro.credits, 'the code’s Pro credits, not the trial’s 50')
  assert.equal(s.credits.used, 20, 'no new credit month: the plan did not change')

  // A Pro trial is no reason to refuse more time on a Pro code.
  const longer = await make(w, { plan: 'pro', days: 90 })
  await w.codes.redeemCode(w.db, 'u1', longer.code)
})

test('unknown, switched-off and expired codes are refused with plain messages', async () => {
  const w = world()
  await rejects(w.codes.redeemCode(w.db, 'u1', ''), 400, /Enter your code/)
  await rejects(w.codes.redeemCode(w.db, 'u1', 'NOPE-1234'), 404, /discount code goes in at checkout/)
  await rejects(w.codes.redeemCode(w.db, 'u1', '!!'), 404)

  const off = await make(w)
  await w.codes.setCodeActive(w.db, off.id, false)
  await rejects(w.codes.redeemCode(w.db, 'u1', off.code), 404)

  const closing = await make(w, { redeemBy: '2026-12-10' })
  w.clock.set('2026-12-11T00:00:00Z')
  await rejects(w.codes.redeemCode(w.db, 'u1', closing.code), 410, /expired/)
})

test('codes cannot be guessed: an account gets a few tries an hour', async () => {
  const w = world()
  for (let i = 0; i < w.codes.ATTEMPTS_PER_HOUR; i++) await rejects(w.codes.redeemCode(w.db, 'u1', `GUESS-${1000 + i}`), 404)
  const code = await make(w)
  await rejects(w.codes.redeemCode(w.db, 'u1', code.code), 429, /wait an hour/)
  w.clock.advance(3_600_000)
  await w.codes.redeemCode(w.db, 'u1', code.code)
})

test('the admin sees who used each code and can end someone’s access early', async () => {
  const w = world({ seed: { users: [{ id: 'u1', email: 'ana@example.com', name: 'Ana' }, { id: 'u2', email: 'rui@example.com', name: 'Rui' }] } })
  const shared = await make(w, { uses: 5, note: 'Testers' })
  const later = await make(w, { plan: 'business', days: 10 })
  await w.codes.redeemCode(w.db, 'u1', shared.code)
  await w.codes.redeemCode(w.db, 'u2', shared.code)
  await w.codes.redeemCode(w.db, 'u2', later.code)

  let list = await w.codes.listCodes(w.db)
  const row = list.find(c => c.id === shared.id)
  assert.equal(row.status, 'active')
  assert.equal(row.uses, 2)
  const byUser = Object.fromEntries(row.redemptions.map(r => [r.userId, r]))
  assert.equal(byUser.u1.state, 'active')
  assert.equal(byUser.u1.email, 'ana@example.com')
  assert.equal(byUser.u2.state, 'replaced')

  await w.codes.endRedemption(w.db, byUser.u1.id)
  const s = await summary(w, 'u1')
  assert.equal(s.plan, 'free')
  list = await w.codes.listCodes(w.db)
  assert.equal(list.find(c => c.id === shared.id).redemptions.find(r => r.userId === 'u1').state, 'ended')

  // Switching a code off stops new uses, not access already given.
  await w.codes.setCodeActive(w.db, later.id, false)
  assert.equal((await summary(w, 'u2')).plan, 'business')
  assert.equal((await w.codes.listCodes(w.db)).find(c => c.id === later.id).status, 'off')
})
