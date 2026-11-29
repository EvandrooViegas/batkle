// Stories are written for people who already follow the brand and have no caption: the idea writer and the
// copywriter are told so, and the copy keeps only what a story can show.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { stripTypeScriptTypes } = require('node:module')
const load = path => stripTypeScriptTypes(fs.readFileSync(path, 'utf8').replace(/^import .*$/gm, '').replace(/export /g, ''))
const strategy = new Function(load('lib/services/contentLanguage.ts') + load('lib/services/contentAngles.ts') + load('lib/services/ideaRequest.ts') + load('lib/services/postImages.ts') + load('lib/services/copyFacts.ts') + load('lib/services/postFeedback.ts') + ';return {postLanguage,HOOK_SHAPES,hookChoiceBlock,hookRepeats,hookSubjectIssue,cutMachinePhrases,feedbackBlock,loadPostFeedback,hookIssues,callsOutReader,aiTells,resultClaims,unbackedPromises,readSlideCount,slideCountRule,fitOutline,readLanguageChoice,lengthOf,contentLanguage,languageIssues,copyTexts,withModernSpelling,chooseAngle,ideaHistory,topicSimilarity,readIdeaRequest,ideaRequestBlock,formatRule,finalFormat,IDEA_REQUEST_RULE,postImageIds,prepareIdeaImages,postImagesBlock,inventedFigures,ideaOutline,outlineIssue,recurringSubjects,recurringThemes,themeWords,mentionsSubject}')()
const { EXTRACTED_CONTEXT_RULES } = new Function(load('lib/services/generationBrandContext.ts') + ';return {EXTRACTED_CONTEXT_RULES}')()

const brand = {
  id: 'flow-p', name: 'PRUMO', language: 'Portuguese', profileLanguage: 'en', website: 'https://prumo.pt/',
  about: 'PRUMO renovates façades and fixes damp in Porto.',
  services: ['Façade renovation — Repairs and repainting.', 'Damp repair — Finding and fixing the source.'],
  targetAudience: 'Homeowners in Porto', tone: 'Plain', suggestedCtas: ['Send us a message'],
}

/** A handler wired to a fake model that returns `outputs` in order; `requests` records what was sent. */
function handler(file, name, outputs, brandContext = brand) {
  const requests = []
  const completion = async (_client, request) => { requests.push(request); const output = outputs.shift(); return { choices: [{ message: { content: typeof output === 'string' ? output : JSON.stringify(output) }, finish_reason: 'stop' }] } }
  const db = { collection: () => ({ findOne: async () => ({}) }) }
  const run = new Function('Groq', 'process', 'loadGenerationBrandContext', 'EXTRACTED_CONTEXT_RULES', 'compactBrand', 'budgetedModels', 'budgetedCompletion', 'NextResponse', 'corsify', 'randomUUID', 'cleanCopy', 'retrySeconds', 'availableGroqCompletion', ...Object.keys(strategy), load(`lib/handlers/${file}.ts`) + `;return ${name}`)(
    class {}, { env: { GROQ_API_KEY: 'test' } }, async () => ({ ...brandContext }), EXTRACTED_CONTEXT_RULES, x => x,
    async () => ({ data: [{ id: 'llama-3.3-70b-versatile' }] }), completion,
    { json: (body, options) => ({ body, status: options?.status || 200 }) }, r => r, () => 'unique', r => r, () => 60, completion, ...Object.values(strategy),
  )
  return { requests, run: body => run(body, db) }
}
const copywriter = outputs => handler('copywritingHandler', 'handleGenerateCopywriting', outputs, { name: 'PRUMO', language: 'English' })
const copyHelpers = new Function(...Object.keys(strategy), load('lib/handlers/copywritingHandler.ts') + ';return { postOnlyCta, closingCta, isStory }')(...Object.values(strategy))

test('a story idea is planned for people who already follow the brand; a post idea is not', async () => {
  const idea = { ideas: [{ topic: 'A fachada da Rua do Almada esta semana', hook: 'Esta semana estamos na Rua do Almada', hookSubject: 'Rua do Almada', theme: 'facade renovation', coreMessage: 'Um ponto da obra.', format: 'single' }] }
  const story = handler('contentIdeasHandler', 'handleGenerateContentIdeas', [idea])
  assert.equal((await story.run({ brandContext: { id: 'flow-p' }, surface: 'story', format: 'single' })).status, 200)
  const prompt = story.requests[0].messages[1].content
  assert.match(prompt, /THIS IDEA IS FOR A STORY, NOT A FEED POST/)
  assert.match(prompt, /already follow the brand/)
  assert.match(prompt, /A story has no caption/)

  const post = handler('contentIdeasHandler', 'handleGenerateContentIdeas', [idea])
  await post.run({ brandContext: { id: 'flow-p' }, format: 'single' })
  assert.doesNotMatch(post.requests[0].messages[1].content, /FOR A STORY/)
})

test('a story idea that opens like a feed post (a costly mistake) is rewritten once to open like a story', async () => {
  const base = { topic: 'Arquitetura e estruturas desenhadas juntas', hookSubject: 'arquitetura e estruturas', theme: 'project coordination', coreMessage: 'Uma equipa para tudo.', format: 'single' }
  const pitched = { ideas: [{ ...base, hook: 'O erro que custa tempo: arquitetura e estruturas separadas', hookShape: 'mistake' }] }
  const told = { ideas: [{ ...base, hook: 'Hoje juntámos arquitetura e estruturas na mesma mesa', hookShape: 'scene' }] }
  const story = handler('contentIdeasHandler', 'handleGenerateContentIdeas', [pitched, told])
  const result = await story.run({ brandContext: { id: 'flow-p' }, surface: 'story', userIdea: 'Integração de arquitetura e estruturas', format: 'single' })
  assert.equal(result.status, 200)
  assert.equal(story.requests.length, 2)
  assert.match(story.requests[1].messages[1].content, /opens as "mistake", a way to stop strangers in the feed/)
  assert.equal(result.body.ideas[0].hookShape, 'scene')

  // A post may open with a costly mistake.
  const post = handler('contentIdeasHandler', 'handleGenerateContentIdeas', [pitched])
  await post.run({ brandContext: { id: 'flow-p' }, userIdea: 'Integração de arquitetura e estruturas', format: 'single' })
  assert.equal(post.requests.length, 1)
})

test("the line under a story's headline is one short sentence; a post's may be longer", async () => {
  const long = { format: 'single', headline: 'Ministry façade: design and site in one team', supportingText: 'We coordinate the three disciplines from the start, avoiding clashes, delays and extra costs on site.', cta: 'Send us a message', caption: '' }
  const short = { ...long, supportingText: 'Architecture, structures and services drawn together.' }
  const story = copywriter([long, short])
  const result = await story.run({ idea: { format: 'single', surface: 'story' } })
  assert.equal(story.requests.length, 2)
  assert.match(story.requests[1].messages[1].content, /The text under the story's headline has 16 words/)
  assert.equal(result.body.supportingText, short.supportingText)

  const post = copywriter([{ ...long, caption: 'Caption' }])
  await post.run({ idea: { format: 'single' } })
  assert.equal(post.requests.length, 1)
})

test('a story is written without a caption or hashtags, in the story voice', async () => {
  const written = { format: 'single', headline: 'This week we are on Almada street', supportingText: 'The scaffolding comes down on Friday.', cta: 'Send us a message', caption: 'A long caption a story cannot show.', hashtags: ['facade', 'porto'] }
  const { run, requests } = copywriter([written])
  const result = await run({ idea: { format: 'single', surface: 'story', topic: 'The Almada façade this week' } })
  assert.equal(result.status, 200)
  assert.deepEqual([result.body.caption, result.body.hashtags], ['', []])
  assert.equal(result.body.headline, written.headline)
  assert.equal(requests.length, 1, 'no retry spent on it')
  assert.match(requests[0].messages[1].content, /THIS IS A STORY, NOT A FEED POST[\s\S]*already follow the brand[\s\S]*no caption and no hashtags/)
})

test('a story written as "format": "story" keeps the brief\'s format without a retry', async () => {
  const { run, requests } = copywriter([{ format: 'story', headline: 'Scaffolding down on Friday', cta: 'Send us a message' }])
  const result = await run({ idea: { format: 'single', surface: 'story' } })
  assert.equal(result.status, 200)
  assert.equal(result.body.format, 'single')
  assert.equal(requests.length, 1)
  assert.match(requests[0].messages[1].content, /never "story"/)
})

test('a story needs no caption field, and a post still does', async () => {
  const frame = { format: 'single', headline: 'Scaffolding down on Friday', cta: 'Send us a message' }
  const story = copywriter([frame])
  assert.equal((await story.run({ idea: { format: 'single', surface: 'story' } })).status, 200)
  const post = copywriter([frame, frame])
  const result = await post.run({ idea: { format: 'single' } })
  assert.equal(result.status, 502)
  assert.match(result.body.error, /Missing caption/)
})

test('a story never asks to be saved, shared or commented on: its last frame asks for a reply', async () => {
  const frames = { format: 'carousel', slides: [{ headline: 'Two walls, two kinds of damp', body: '', cta: '' }, { headline: 'This one comes from the roof', body: 'Rain finds the gap.', cta: '' }, { headline: 'Which one is yours?', body: '', cta: 'Save this post' }], caption: '' }
  const { run } = copywriter([frames])
  const result = await run({ idea: { format: 'carousel', surface: 'story' } })
  assert.equal(result.status, 200)
  assert.equal(result.body.slides.at(-1).cta, 'Send us a message')

  // A single frame with no step gets the reply prompt too; a single post is left as written.
  const single = copywriter([{ format: 'single', headline: 'Scaffolding down on Friday', cta: '' }])
  assert.equal((await single.run({ idea: { format: 'single', surface: 'story' } })).body.cta, 'Send us a message')
  const post = copywriter([{ format: 'single', headline: 'Scaffolding down on Friday', cta: 'Save this post', caption: 'Caption' }])
  assert.equal((await post.run({ idea: { format: 'single' } })).body.cta, 'Save this post')
})

test('what counts as a post-only call to action, in several languages', () => {
  const { postOnlyCta, closingCta, isStory } = copyHelpers
  for (const cta of ['Save this post', 'Share with a friend', 'Comment YES', 'Guarde este post', 'Salve este post', 'Partilhe este post', 'Comente SIM', 'Comparte esta historia']) assert.equal(postOnlyCta(cta), true, cta)
  // Sharing something with the brand is a reply, and a reply or a message is what a story asks for.
  for (const cta of ['Send us a message', 'Partilhe connosco uma foto', 'Share it with us', 'Envie-nos uma mensagem', 'Reply with a photo', 'Tell us which one']) assert.equal(postOnlyCta(cta), false, cta)
  assert.equal(closingCta('pt-PT', true), 'Envie-nos uma mensagem')
  assert.equal(closingCta('pt-BR', true), 'Mande uma mensagem')
  assert.equal(closingCta('pt-PT'), 'Guarde este post', 'a post keeps its own closing step')
  assert.equal(isStory({ surface: 'story' }), true)
  assert.equal(isStory({ format: 'single' }), false)
})

test("a story's opening line is held to a story's length", async () => {
  const long = { format: 'single', headline: 'We are on Almada street this week fixing the façade from the roof down', cta: 'Send us a message' }
  const short = { format: 'single', headline: 'This week we are on Almada street', cta: 'Send us a message' }
  const { run, requests } = copywriter([long, short])
  const result = await run({ idea: { format: 'single', surface: 'story' } })
  assert.equal(result.status, 200)
  assert.equal(requests.length, 2)
  assert.match(requests[1].messages[1].content, /The headline has 14 words; maximum is 10/)
  assert.equal(result.body.headline, short.headline)
})
