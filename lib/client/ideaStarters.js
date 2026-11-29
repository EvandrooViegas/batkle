/**
 * The "Try:" suggestions under the idea box: plain starting points any business can use, mixed with ones made from the
 * brand's own services, projects and short topics. A used suggestion (clicked, or already the text of an idea) makes
 * way for the next one in the same place, so the row always offers something new.
 */
export const GENERIC_STARTERS = [
  'Before and after of a recent project',
  'Meet the team',
  'A common mistake, and how to avoid it',
  'Explain one of our services',
  'A question customers often ask',
  'What to expect when you work with us',
  'Our process, step by step',
  'A quick tip people can use today',
  'What sets us apart',
  'A myth about our work, and the truth',
  'A small detail that makes a big difference',
  'Behind the scenes of a normal day',
]
export const STARTER_SLOTS = 3

// Longer names and topics would make chips that wrap; those stay out of the row.
const NAME_MAX = 40
const TOPIC_MAX = 56

const list = value => (Array.isArray(value) ? value : [])
const clean = value => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '')

/** Compared without case or spacing, as the idea box sends the text. */
export const starterKey = text => clean(String(text ?? '')).toLowerCase()

/** A profile entry's name: "Name — scope" gives "Name"; a project may be { name }. Empty when too long for a chip. */
function nameOf(entry) {
  const name = clean(typeof entry === 'string' ? entry : entry?.name).split(/\s+[—–-]\s+/)[0].trim()
  return name.length <= NAME_MAX ? name : ''
}

function interleave(...lists) {
  const out = []
  const longest = Math.max(0, ...lists.map(l => l.length))
  for (let i = 0; i < longest; i++) for (const l of lists) if (i < l.length) out.push(l[i])
  return out
}

/** Suggestions made from the brand profile: a few of each kind, taking turns. */
export function brandStarters(brand) {
  const services = list(brand?.services).map(nameOf).filter(Boolean).slice(0, 3).map(name => `Questions people ask about ${name}`)
  const projects = list(brand?.projects).map(nameOf).filter(Boolean).slice(0, 3).map(name => (/\bproject$/i.test(name) ? `Behind the ${name}` : `Behind the ${name} project`))
  const topics = list(brand?.contentTopics).map(clean).filter(topic => topic && topic.length <= TOPIC_MAX).slice(0, 3)
  return interleave(services, projects, topics)
}

/** Every suggestion, in the order they are offered: plain and brand-made ones taking turns, without repeats. */
export function starterPool(brand) {
  const seen = new Set()
  return interleave(GENERIC_STARTERS, brandStarters(brand)).filter(starter => {
    const key = starterKey(starter)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * The suggestions to show, `count` at most. Every shown one keeps its place except `replaced` (the one just clicked),
 * which makes way for the next unused suggestion; empty places fill the same way, so a first row is simply the first
 * unused ones. Once all of them have been used they come round again, the longest-used first, so the one just clicked
 * is the last to return. `used` is a Set of keys in the order they were used.
 */
export function fillSlots(current, pool, used, replaced = null, count = STARTER_SLOTS) {
  const byKey = new Map(pool.map(starter => [starterKey(starter), starter]))
  const gone = starterKey(replaced)
  const slots = list(current).slice(0, count).map(starter => {
    const key = starterKey(starter)
    return byKey.has(key) && key !== gone ? byKey.get(key) : null
  })
  while (slots.length < count) slots.push(null)
  const shown = new Set(slots.filter(Boolean).map(starterKey))
  const open = key => !shown.has(key) && key !== gone
  const fresh = pool.filter(starter => !used.has(starterKey(starter)) && open(starterKey(starter)))
  const again = [...used].filter(key => byKey.has(key) && open(key)).map(key => byKey.get(key))
  const next = [...fresh, ...again]
  return slots.map(starter => starter || next.shift() || null).filter(Boolean)
}
