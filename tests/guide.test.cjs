const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { load, fakeDb } = require('./notificationTestHelpers.cjs')

const guide = load('lib/guide.ts', ['GUIDE_STEPS', 'SEEN_STEPS', 'guideView', 'guideFacts', 'loadGuide', 'updateGuide'])

const user = (extra = {}) => ({ id: 'user-1', email: 'ana@example.com', ...extra })
const post = (extra = {}) => ({ id: 'c1', ownerId: 'user-1', flowId: 'flow-1', createdAt: new Date(), ...extra })
const entry = (status, extra = {}) => ({ id: `s-${status}`, ownerId: 'user-1', flowId: 'flow-1', ideaId: 'i1', status, ...extra })

test('the steps run from the brand to the first post out, and setting up the brand is done on arrival', () => {
  assert.deepEqual([...guide.GUIDE_STEPS], ['brand', 'post', 'editor', 'approve', 'publish'])
  const view = guide.guideView(undefined, {})
  assert.deepEqual(view.done, ['brand'])
  assert.equal(view.next, 'post')
  assert.deepEqual(view.added, ['brand'])
  assert.deepEqual({ opened: view.opened, hidden: view.hidden, finished: view.finished }, { opened: false, hidden: false, finished: false })
})

test('saved ticks and what the account did now add up, in step order, and the next step is the first not done', () => {
  const view = guide.guideView({ done: ['brand', 'editor', 'nonsense'] }, { post: true, approve: false })
  assert.deepEqual(view.done, ['brand', 'post', 'editor'])
  assert.deepEqual(view.added, ['post'], 'only what was not saved yet is new; unknown ids are dropped')
  assert.equal(view.next, 'approve')
  // A step done out of order still leaves the earlier one next.
  assert.equal(guide.guideView({ done: ['brand'] }, { approve: true }).next, 'post')
  assert.equal(guide.guideView({ done: [...guide.GUIDE_STEPS] }).next, null)
})

test('the account’s work ticks steps: a post built, a post approved, a post scheduled or posted; ads and library designs don’t count', async () => {
  const facts = rows => guide.guideFacts(fakeDb(rows), 'user-1')
  assert.deepEqual(await facts({}), { post: false, approve: false, publish: false })
  assert.deepEqual(await facts({ canvases: [post({ ad: { id: 'ad-1' } }), post({ id: 'c2', globalDesignEditor: true }), post({ id: 'c3', ownerId: 'someone-else' })] }), { post: false, approve: false, publish: false })
  assert.deepEqual(await facts({ canvases: [post()], scheduledPosts: [entry('approved')] }), { post: true, approve: true, publish: false })
  assert.deepEqual(await facts({ scheduledPosts: [entry('scheduled')] }), { post: false, approve: true, publish: true })
  assert.deepEqual(await facts({ scheduledPosts: [entry('posted')] }), { post: false, approve: true, publish: true })
})

test('reading the guide saves the ticks it found, so deleting the post later never takes one back', async () => {
  const db = fakeDb({ users: [user()], canvases: [post()] })
  const first = await guide.loadGuide(db, 'user-1')
  assert.deepEqual(first.done, ['brand', 'post'])
  assert.equal(first.next, 'editor')
  assert.equal('added' in first, false)
  assert.deepEqual(db.data.users[0].guide.done, ['brand', 'post'])

  db.data.canvases.length = 0
  assert.deepEqual((await guide.loadGuide(db, 'user-1')).done, ['brand', 'post'])
})

test('the editor and a download are reported by the browser; nothing else can be ticked that way', async () => {
  const db = fakeDb({ users: [user()] })
  assert.deepEqual(guide.SEEN_STEPS, ['editor', 'publish'])
  const after = await guide.updateGuide(db, 'user-1', { action: 'seen', step: 'editor' })
  assert.deepEqual(after.done, ['brand', 'editor'])
  await guide.updateGuide(db, 'user-1', { action: 'seen', step: 'editor' })
  assert.deepEqual(db.data.users[0].guide.done.filter(s => s === 'editor'), ['editor'], 'a step is saved once')
  await assert.rejects(guide.updateGuide(db, 'user-1', { action: 'seen', step: 'approve' }), err => err.status === 400)
  await assert.rejects(guide.updateGuide(db, 'user-1', { action: 'seen', step: 'post' }), err => err.status === 400)
  await assert.rejects(guide.updateGuide(db, 'user-1', { action: 'delete-everything' }), err => err.status === 400)
  await assert.rejects(guide.updateGuide(db, 'user-1', null), err => err.status === 400)
})

test('it opens by itself once, hides until asked for, and finishing closes it until it is asked for again', async () => {
  const db = fakeDb({ users: [user()] })
  const opened = await guide.updateGuide(db, 'user-1', { action: 'open' })
  assert.equal(opened.opened, true)
  const firstOpen = db.data.users[0].guide.openedAt
  await guide.updateGuide(db, 'user-1', { action: 'open' })
  assert.equal(db.data.users[0].guide.openedAt, firstOpen, 'the first time it opened is kept')

  assert.equal((await guide.updateGuide(db, 'user-1', { action: 'hide' })).hidden, true)
  const shown = await guide.updateGuide(db, 'user-1', { action: 'show' })
  assert.deepEqual({ hidden: shown.hidden, finished: shown.finished }, { hidden: false, finished: false })

  assert.equal((await guide.updateGuide(db, 'user-1', { action: 'finish' })).finished, true)
  const again = await guide.updateGuide(db, 'user-1', { action: 'show' })
  assert.equal(again.finished, false)
  assert.equal(again.opened, true, 'asking for it again doesn’t make it open by itself again')
})

test('the API route answers only the signed-in account and refuses posts from another site', () => {
  const source = fs.readFileSync('app/api/guide/route.js', 'utf8')
  assert.match(source, /requireUserId\(\)/)
  assert.match(source, /origin !== new URL\(request\.url\)\.origin/)
  assert.match(source, /loadGuide\(db, userId\)/)
  assert.match(source, /updateGuide\(db, userId, body\)/)
})

test('every page the guide points at marks its target, so "Show me" has something to light up', () => {
  const marks = {
    'components/app/creation/IdeaComposer.jsx': ['composer'],
    'components/app/creation/FeaturedPost.jsx': ['approve', 'open-editor'],
    'components/app/schedule/SchedulePage.jsx': ['schedule-post', 'schedule-empty'],
  }
  for (const [file, names] of Object.entries(marks)) {
    const source = fs.readFileSync(file, 'utf8')
    for (const name of names) assert.ok(source.includes(`data-guide="${name}"`), `${file} marks ${name}`)
  }
  assert.ok(fs.readFileSync('components/app/schedule/ScheduleCalendar.jsx', 'utf8').includes('id="calendar-ready"'), 'the calendar names its Ready to schedule section')
  const editor = fs.readFileSync('components/editor/Editor.jsx', 'utf8')
  assert.match(editor, /guideStepSeen\('editor'\)/)
  assert.match(editor, /guideStepSeen\('publish'\)/)
})
