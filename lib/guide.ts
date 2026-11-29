/**
 * The getting-started guide: the first things a new account does in Batkle, in order. A step ticks itself off from what
 * the account really did: a post built, a post approved, a post scheduled or marked posted. Opening the editor and
 * downloading a post are recorded when they happen (`seen`). Ticks are kept on the account, so deleting a post never
 * takes one back, and a second brand doesn't start the guide over.
 *
 *   users.guide { done: GuideStep[], openedAt, hiddenAt, finishedAt }
 *
 * `openedAt`: the guide opened by itself once, on the first visit. `hiddenAt`: the person hid it (it comes back from
 * search or the account menu). `finishedAt`: every step was done and the person closed it.
 */

export const GUIDE_STEPS = ['brand', 'post', 'editor', 'approve', 'publish'] as const
export type GuideStep = typeof GUIDE_STEPS[number]
export type GuideFacts = Partial<Record<GuideStep, boolean>>

/** Steps the browser reports as they happen; the others are read from the account's posts and schedule. */
export const SEEN_STEPS: GuideStep[] = ['editor', 'publish']
const ACTIONS = ['open', 'hide', 'show', 'finish', 'seen'] as const
type GuideAction = typeof ACTIONS[number]

const httpError = (status: number, message: string) => Object.assign(new Error(message), { status })
export const isGuideStep = (value: unknown): value is GuideStep => GUIDE_STEPS.includes(value as GuideStep)

export interface GuideView {
  done: GuideStep[]
  /** Steps ticked by this read that the account had not saved yet. */
  added: GuideStep[]
  next: GuideStep | null
  opened: boolean
  hidden: boolean
  finished: boolean
}

/**
 * What the guide shows (pure, for tests): the saved ticks plus what the account's work shows now, in step order, and
 * the first step not done. Setting up a brand is done by the time the studio opens.
 */
export function guideView(saved: any, facts: GuideFacts = {}): GuideView {
  const before = new Set((Array.isArray(saved?.done) ? saved.done : []).filter(isGuideStep))
  const done = GUIDE_STEPS.filter(step => step === 'brand' || before.has(step) || facts[step])
  return {
    done,
    added: done.filter(step => !before.has(step)),
    next: GUIDE_STEPS.find(step => !done.includes(step)) || null,
    opened: Boolean(saved?.openedAt),
    hidden: Boolean(saved?.hiddenAt),
    finished: Boolean(saved?.finishedAt),
  }
}

/** What the account has done so far: a post or story built, a post approved, one scheduled or marked posted. */
export async function guideFacts(db: any, userId: string): Promise<GuideFacts> {
  const one = { limit: 1 }
  const [posts, approved, out] = await Promise.all([
    db.collection('canvases').countDocuments({ ownerId: userId, ad: { $exists: false }, globalDesignEditor: { $exists: false } }, one),
    db.collection('scheduledPosts').countDocuments({ ownerId: userId }, one),
    db.collection('scheduledPosts').countDocuments({ ownerId: userId, status: { $in: ['scheduled', 'posted'] } }, one),
  ])
  return { post: posts > 0, approve: approved > 0, publish: out > 0 }
}

/** The guide for the signed-in account; steps its work shows are saved to it as they are found. */
export async function loadGuide(db: any, userId: string): Promise<Omit<GuideView, 'added'>> {
  const [user, facts] = await Promise.all([
    db.collection('users').findOne({ id: userId }, { projection: { _id: 0, guide: 1 } }),
    guideFacts(db, userId),
  ])
  const { added, ...view } = guideView(user?.guide, facts)
  if (added.length) await db.collection('users').updateOne({ id: userId }, { $addToSet: { 'guide.done': { $each: added } } })
  return view
}

/**
 * Changes the guide: `open` (it opened by itself, once), `hide`, `show` (again, from search or the account menu, also
 * after it was finished), `finish` (closed with every step done) and `seen` (a step the browser reports: the editor
 * opened, a post downloaded). Answers the guide as it is now.
 */
export async function updateGuide(db: any, userId: string, body: any) {
  const action = body?.action as GuideAction
  if (!ACTIONS.includes(action)) throw httpError(400, 'Unknown guide action.')
  const users = db.collection('users')
  const now = new Date()
  if (action === 'seen') {
    if (!SEEN_STEPS.includes(body?.step)) throw httpError(400, 'Unknown guide step.')
    await users.updateOne({ id: userId }, { $addToSet: { 'guide.done': body.step } })
  } else if (action === 'open') {
    await users.updateOne({ id: userId, 'guide.openedAt': { $exists: false } }, { $set: { 'guide.openedAt': now } })
  } else if (action === 'hide') {
    await users.updateOne({ id: userId }, { $set: { 'guide.hiddenAt': now } })
  } else if (action === 'finish') {
    await users.updateOne({ id: userId }, { $set: { 'guide.finishedAt': now } })
  } else {
    await users.updateOne({ id: userId }, { $unset: { 'guide.hiddenAt': '', 'guide.finishedAt': '' } })
  }
  return loadGuide(db, userId)
}
