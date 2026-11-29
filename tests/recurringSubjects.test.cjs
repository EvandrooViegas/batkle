const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { stripTypeScriptTypes } = require('node:module')

const load = file => stripTypeScriptTypes(fs.readFileSync(file, 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, ''))
const strategy = new Function(load('lib/services/contentLanguage.ts') + load('lib/services/contentAngles.ts') + load('lib/services/ideaRequest.ts') + load('lib/services/postImages.ts') + load('lib/services/copyFacts.ts') + load('lib/services/postFeedback.ts')
  + ';return {postLanguage,HOOK_SHAPES,hookChoiceBlock,hookRepeats,hookSubjectIssue,cutMachinePhrases,feedbackBlock,loadPostFeedback,withoutDislikedDesigns,hookIssues,callsOutReader,aiTells,resultClaims,unbackedPromises,readSlideCount,slideCountRule,fitOutline,readLanguageChoice,lengthOf,contentLanguage,languageIssues,copyTexts,withModernSpelling,chooseAngle,ideaHistory,topicSimilarity,readIdeaRequest,ideaRequestBlock,formatRule,finalFormat,IDEA_REQUEST_RULE,postImageIds,prepareIdeaImages,postImagesBlock,inventedFigures,ideaOutline,outlineIssue,chooseCarouselLength,CAROUSEL_LENGTHS,recurringSubjects,recurringThemes,themeWords,mentionsSubject,brandSubjects}')()
const { EXTRACTED_CONTEXT_RULES } = new Function(load('lib/services/generationBrandContext.ts') + ';return {EXTRACTED_CONTEXT_RULES}')()

// A construction company whose profile leans on one technology (BIM), like PRUMO SOALHEIRO.
const brand = {
  id: 'prumo', name: 'PRUMO SOALHEIRO', language: 'Portuguese', website: 'https://www.prumosoalheiro.pt',
  about: 'PRUMO SOALHEIRO is an engineering and construction company. It uses BIM across design and site work, and rehabilitates heritage buildings.',
  services: ['BIM Services — 3D modelling, coordination and clash detection', 'Construção (Construction) — New works and building rehabilitation', 'Formação (Training) — Courses for professionals'],
  differentiators: ['Specialised BIM expertise including Clash Detection', 'Holds a Public Works License', 'Transparent management with periodic reporting'],
  contentTopics: ['The role of BIM in reducing errors', 'How structural reinforcement improves seismic safety'],
  projects: [{ name: 'Ministério da Justiça', description: 'Façade and roof rehabilitation' }],
}
const bimIdeas = [
  { topic: 'Como o BIM coordena a obra', hook: 'Menos erros', coreMessage: 'O BIM reduz conflitos.' },
  { topic: 'Reabilitação de fachadas no Ministério da Justiça', hook: 'Património protegido', coreMessage: 'Com modelação BIM, a intervenção foi planeada ao detalhe.' },
  { topic: 'A equipa multidisciplinar da PRUMO', hook: 'Engenheiros e técnicos', coreMessage: 'Especialistas OpenBIM trabalham lado a lado.' },
]

test('a brand\'s subjects are its repeated acronyms and project names, never its own name or everyday acronyms', () => {
  const subjects = strategy.brandSubjects({ ...brand, about: brand.about + ' Contact our CEO for a VAT quote.' })
  assert.ok(subjects.includes('BIM'))
  assert.ok(subjects.includes('Ministério da Justiça'))
  for (const not of ['PRUMO', 'SOALHEIRO', 'CEO', 'VAT']) assert.ok(!subjects.includes(not), not)
  assert.ok(strategy.mentionsSubject('modelação OpenBIM 4D', 'BIM'))
  assert.ok(!strategy.mentionsSubject('relatório bimestral', 'BIM'), 'a word that merely contains the letters is not a mention')
  assert.ok(strategy.mentionsSubject('obra no ministerio da justica', 'Ministério da Justiça'))
})

test('a subject most recent ideas mention becomes recurring; the next angle steers away and says what to avoid', () => {
  const history = strategy.ideaHistory(bimIdeas)
  assert.deepEqual(strategy.recurringSubjects(brand, history), ['BIM'])
  assert.deepEqual(strategy.recurringSubjects(brand, strategy.ideaHistory(bimIdeas.slice(0, 1))), [], 'one idea is not a pattern')
  // Parts of the brand named after BIM wait while it recurs; every other angle leaves it out, even the company's own,
  // whose description mentions BIM.
  const angles = Array.from({ length: 40 }, () => strategy.chooseAngle(brand, history))
  assert.deepEqual(angles.filter(a => strategy.mentionsSubject(a.facet.label, 'BIM')).map(a => a.facet.label), [], 'BIM-based angles wait their turn')
  for (const angle of angles) assert.deepEqual(angle.avoid, ['BIM'], angle.facet.label)
  assert.ok(angles.some(a => a.facet.kind === 'company'), 'the company itself is still an angle')
  // Only a brand with nothing but BIM to talk about may still name it.
  const onlyBim = { name: 'BIM Studio', services: ['BIM Services — modelling', 'BIM Training — courses'], differentiators: ['BIM coordination for every project'] }
  const forced = strategy.chooseAngle(onlyBim, strategy.ideaHistory(bimIdeas))
  assert.ok(strategy.mentionsSubject(forced.facet.label, 'BIM') && !forced.avoid?.includes('BIM'))
})

test('a service whose description mentions BIM is not about BIM: its ideas keep BIM aside, or out while it recurs', () => {
  const projeto = { ...brand, services: ['Projeto — Projetos de arquitetura e engenharia coordenados em BIM, com modelos BIM partilhados'], differentiators: [], contentTopics: [], projects: [], about: '' }
  const fresh = strategy.chooseAngle(projeto, [])
  assert.equal(fresh.facet.label, 'Projeto')
  assert.deepEqual(fresh.aside, ['BIM'], 'a detail at most, never what the idea is about')
  const recurring = strategy.chooseAngle(projeto, strategy.ideaHistory(bimIdeas))
  assert.deepEqual(recurring.avoid, ['BIM'], 'left out while recent ideas keep returning to it')
})

test('idea history keeps what each idea said, even when the client only sends its topic', () => {
  const merged = strategy.ideaHistory([{ topic: bimIdeas[1].topic, pillar: 'Projects / Cases' }], bimIdeas)
  assert.match(merged.find(i => i.topic === bimIdeas[1].topic).text, /modelação BIM/)
  // The theme comes from whichever source has it.
  const themed = strategy.ideaHistory([{ topic: 'Como o BIM coordena a obra' }], [{ topic: 'Como o BIM coordena a obra', theme: 'BIM coordination' }])
  assert.equal(themed[0].theme, 'BIM coordination')
})

// ─── Themes: any subject the ideas keep returning to, for any brand ────────────

// Batkle's real run: three of its recent ideas were about rotating content ideas.
const batkle = { name: 'Batkle', services: ['AI Post Generation — posts from your website', 'Content Idea Rotation — a new idea for every post', 'Design Library — designs from your references'], differentiators: ['Captions in European Portuguese'], contentTopics: ['Why the same post every week loses followers'] }
const batkleIdeas = [
  { topic: 'How rotating content ideas keep your feed fresh', theme: 'content idea rotation' },
  { topic: 'Captions in European Portuguese', theme: 'European Portuguese captions' },
  { topic: 'How Batkle’s idea rotation prevents repeated posts', theme: 'idea rotation' },
  { topic: 'From website to post in five steps', theme: 'website-to-post workflow' },
]

test('a theme’s words compare across ideas: accents, plurals, filler and the brand’s own name drop out', () => {
  assert.deepEqual(strategy.themeWords('Façade rehabilitations', brand), ['facade', 'rehabilitation'])
  assert.deepEqual(strategy.themeWords('How Batkle posts ideas: common mistakes', batkle), ['common'])
  assert.deepEqual(strategy.themeWords('AI automation for SEO', {}), ['ai', 'automation', 'seo'])
  assert.deepEqual(strategy.themeWords('Business process', {}), [], 'words every brand uses name no subject')
})

test('a theme in a third of the recent ideas is recurring, whatever it is, and the next angle leaves it alone', () => {
  const history = strategy.ideaHistory(batkleIdeas)
  assert.deepEqual(strategy.recurringThemes(batkle, history).map(t => [t.word, t.label, t.themes.length]), [['rotation', 'rotation', 2]])
  assert.deepEqual(strategy.recurringThemes(batkle, history.slice(1, 2)), [], 'one idea is not a pattern')
  const angles = Array.from({ length: 30 }, () => strategy.chooseAngle(batkle, history))
  assert.ok(angles.every(a => a.facet.label !== 'Content Idea Rotation'), 'the part of the brand named after it waits')
  assert.ok(angles.every(a => a.avoid?.includes('rotation')), 'and every other idea is told to leave it alone')
  // Older ideas without a theme still count by their subjects (BIM), named once.
  const both = strategy.ideaHistory([...bimIdeas.map((i, n) => ({ ...i, theme: n < 2 ? 'BIM coordination' : '' }))])
  const angle = strategy.chooseAngle(brand, both, () => 0)
  assert.equal(angle.avoid.filter(s => s.toLowerCase() === 'bim').length, 1)
})

test('a suggestion whose theme repeats a recurring one is retried; one still on it is not told to avoid its own subject', async () => {
  const saved = batkleIdeas
  const repeat = { ideas: [{ topic: 'Rotating ideas for agencies', theme: 'idea rotation for agencies', hook: 'Clients see the same post', hookSubject: 'same post', coreMessage: 'Rotation keeps feeds fresh.', format: 'single' }] }
  const fresh = { ideas: [{ topic: 'Designs from your own references', theme: 'design library', hook: 'Your references, as designs', hookSubject: 'references as designs', coreMessage: 'The library learns your look.', format: 'single' }] }
  const angleFor = facet => ({ pillar: 'Services', facet, format: 'single', avoid: ['rotation'] })
  const library = { kind: 'service', label: 'Design Library', detail: 'designs from your references' }
  const handler = (outputs) => {
    const requests = [], completion = async (_c, request) => { requests.push(request); return { choices: [{ message: { content: JSON.stringify(outputs.shift()) }, finish_reason: 'stop' }] } }
    const db = { collection: () => ({ findOne: async () => ({ brandContext: batkle, creationState: { ideas: saved } }) }) }
    const deps = { ...strategy, chooseAngle: () => angleFor(library) }
    const run = new Function('Groq', 'process', 'loadGenerationBrandContext', 'EXTRACTED_CONTEXT_RULES', 'compactBrand', 'budgetedModels', 'budgetedCompletion', 'NextResponse', 'corsify', 'randomUUID', 'cleanCopy', 'retrySeconds', 'availableGroqCompletion', ...Object.keys(deps), load('lib/handlers/contentIdeasHandler.ts') + ';return handleGenerateContentIdeas')(
      class {}, { env: { GROQ_API_KEY: 'test' } }, async () => ({ ...batkle, id: 'batkle' }), EXTRACTED_CONTEXT_RULES, x => x, async () => ({ data: [] }), completion,
      { json: (body, options) => ({ body, status: options?.status || 200 }) }, r => r, () => 'unique', r => r, () => 60, completion, ...Object.values(deps))
    return { requests, run: body => run(body, db) }
  }
  const retried = handler([repeat, fresh])
  const result = await retried.run({ brandContext: { id: 'batkle' } })
  assert.equal(retried.requests.length, 2)
  assert.match(retried.requests[0].messages[1].content, /AVOID REPEATING[\s\S]*"rotation" \(their themes: content idea rotation; idea rotation\)/)
  assert.match(retried.requests[1].messages[1].content, /its theme \("idea rotation for agencies"\) is "rotation" again/)
  assert.equal(result.body.ideas[0].theme, 'design library')
  assert.deepEqual(result.body.ideas[0].avoid, ['rotation'], 'the copywriter leaves it out too')
  // Still on the theme after the retry: kept, but the post may talk about its own subject.
  const stuck = handler([repeat, { ideas: [{ ...repeat.ideas[0], topic: 'Rotation for agencies, explained' }] }])
  const kept = await stuck.run({ brandContext: { id: 'batkle' } })
  assert.equal(kept.body.ideas[0].avoid, undefined)
})

function ideasHandler(outputs, saved, overrides = {}) {
  const requests = []
  const completion = async (_client, request) => { requests.push(request); return { choices: [{ message: { content: JSON.stringify(outputs.shift()) }, finish_reason: 'stop' }] } }
  const db = { collection: () => ({ findOne: async () => ({ brandContext: brand, creationState: { ideas: saved } }) }) }
  const deps = { ...strategy, ...overrides }
  const run = new Function('Groq', 'process', 'loadGenerationBrandContext', 'EXTRACTED_CONTEXT_RULES', 'compactBrand', 'budgetedModels', 'budgetedCompletion', 'NextResponse', 'corsify', 'randomUUID', 'cleanCopy', 'retrySeconds', 'availableGroqCompletion', ...Object.keys(deps), load('lib/handlers/contentIdeasHandler.ts') + ';return handleGenerateContentIdeas')(
    class {}, { env: { GROQ_API_KEY: 'test' } }, async () => ({ ...brand }), EXTRACTED_CONTEXT_RULES, x => x,
    async () => ({ data: [{ id: 'llama-3.3-70b-versatile' }] }), completion, { json: (body, options) => ({ body, status: options?.status || 200 }) }, r => r, () => 'unique', r => r, () => 60, completion, ...Object.values(deps))
  return { requests, run: body => run(body, db) }
}

// PRUMO's real run: BIM in two of the last six ideas, which the old half-of-the-window rule never caught.
const sixIdeas = [
  { topic: 'Reabilitação das fachadas do Ministério da Justiça – transparência, BIM e controlo de qualidade' },
  { topic: 'Projeto Sumol + Compal – intervenção nas fachadas' },
  { topic: 'Novo traçado das condutas de lamas', coreMessage: 'Modelação BIM das condutas.' },
  { topic: 'Reforço sísmico de moradias em Comporta' },
  { topic: 'Experiência em património histórico' },
  { topic: 'Programa de formação técnica' },
]

test('a subject in a third of the recent ideas is already recurring, one mention is not', () => {
  assert.deepEqual(strategy.recurringSubjects(brand, strategy.ideaHistory(sixIdeas)), ['BIM'])
  const once = sixIdeas.map((idea, i) => i === 2 ? { topic: 'Novo traçado das condutas de lamas' } : idea)
  assert.deepEqual(strategy.recurringSubjects(brand, strategy.ideaHistory(once)), [])
})

test('an angle on a part of the brand that is not about BIM keeps BIM out of the idea’s subject', () => {
  for (let i = 0; i < 30; i++) {
    const angle = strategy.chooseAngle(brand, [], Math.random)
    // What a part of the brand is about is its name; the company's description mentioning BIM does not make it a BIM angle.
    if (strategy.mentionsSubject(angle.facet.label, 'BIM')) assert.ok(!angle.aside?.includes('BIM'), `"${angle.facet.label}" is about BIM, so it may be named`)
    else assert.ok(angle.aside.includes('BIM'), `"${angle.facet.label}" is not about BIM`)
    assert.ok(!(angle.aside || []).some(s => !/^[A-Z][A-Z0-9]{1,5}$/.test(s)), 'project names are not kept aside')
  }
  // A recurring subject is avoided outright, so it is not also listed aside.
  const recurring = strategy.chooseAngle(brand, strategy.ideaHistory(bimIdeas), () => 0)
  if (recurring.avoid?.includes('BIM')) assert.ok(!recurring.aside?.includes('BIM'))
})

test('an idea whose topic drifts to BIM on another angle is retried, and the copywriter gets the rule', async () => {
  const construction = { pillar: 'Educational', facet: { kind: 'service', label: 'Construção (Construction)', detail: 'New works and building rehabilitation' }, format: 'carousel', length: { label: 'short', min: 3, max: 4, use: 'one insight' }, aside: ['BIM'] }
  const drifted = { ideas: [{ topic: 'Como o BIM melhora a reabilitação de edifícios', hook: 'Reabilitar sem surpresas', coreMessage: 'Planear antes evita custos.', format: 'carousel', outline: ['Capa', 'Diagnóstico', 'Fecho'] }] }
  const onAngle = { ideas: [{ topic: 'Reabilitação de edifícios: o diagnóstico antes da obra', hook: 'Reabilitar sem surpresas', coreMessage: 'Com modelação BIM, o diagnóstico fica completo.', format: 'carousel', outline: ['Capa', 'Diagnóstico', 'Fecho'] }] }
  const { run, requests } = ideasHandler([drifted, onAngle], [], { chooseAngle: () => construction })
  const result = await run({ brandContext: { id: 'prumo' } })
  assert.equal(result.status, 200)
  assert.match(requests[0].messages[1].content, /STAY ON THE ANGLE[\s\S]*not about "BIM"/)
  assert.equal(requests.length, 2)
  assert.match(requests[1].messages[1].content, /topic or hook is about BIM/)
  // BIM as a detail in the core message is fine.
  assert.equal(result.body.ideas[0].topic, onAngle.ideas[0].topic)
  assert.deepEqual(result.body.ideas[0].aside, ['BIM'])
})

test('a suggested idea is told to leave the recurring subject out, is retried when it brings it up, and carries it to the copywriter', async () => {
  const withBim = { ideas: [{ topic: 'O BIM na reabilitação sísmica', hook: 'Mais segurança', coreMessage: 'O BIM ajuda a reforçar estruturas.', format: 'single' }] }
  const without = { ideas: [{ topic: 'Reforço estrutural de moradias antigas', hook: 'Mais segurança', coreMessage: 'Reforçar a estrutura protege quem lá vive.', format: 'single' }] }
  const { run, requests } = ideasHandler([withBim, without], bimIdeas)
  const result = await run({ brandContext: { id: 'prumo' }, format: 'single' })
  assert.equal(result.status, 200)
  assert.match(requests[0].messages[1].content, /AVOID REPEATING[\s\S]*"BIM"/)
  assert.equal(requests.length, 2)
  assert.match(requests[1].messages[1].content, /mentions BIM/)
  assert.deepEqual(result.body.ideas[0].avoid, ['BIM'])
})

test('a typed idea about the recurring subject is allowed', async () => {
  const brief = { ideas: [{ topic: 'Como o BIM evita conflitos em obra', hook: 'Menos surpresas', coreMessage: 'O BIM deteta conflitos antes da obra.', format: 'single' }] }
  const { run, requests } = ideasHandler([brief], bimIdeas)
  const result = await run({ brandContext: { id: 'prumo' }, userIdea: 'A post about how BIM avoids clashes on site', format: 'single' })
  assert.equal(requests.length, 1)
  assert.doesNotMatch(requests[0].messages[1].content, /AVOID REPEATING/)
  assert.equal(result.body.ideas[0].avoid, undefined)
})

function copywriter(outputs) {
  const requests = []
  const source = load('lib/handlers/copywritingHandler.ts')
  const run = new Function('Groq', 'process', 'loadGenerationBrandContext', 'EXTRACTED_CONTEXT_RULES', 'compactBrand', 'budgetedModels', 'budgetedCompletion', 'NextResponse', 'corsify', 'cleanCopy', 'retrySeconds', ...Object.keys(strategy), source + ';return handleGenerateCopywriting')(
    class {}, { env: { GROQ_API_KEY: 'test' } }, async () => ({ ...brand }), '', x => x, async () => ({ data: [{ id: 'llama-3.3-70b-versatile' }] }),
    async (_c, request) => { requests.push(request); return { choices: [{ message: { content: JSON.stringify(outputs.shift()) }, finish_reason: 'stop' }] } },
    { json: (body, options) => ({ body, status: options?.status || 200 }) }, x => x, x => x, () => 60, ...Object.values(strategy))
  return { requests, run: idea => run({ idea }, {}) }
}

test('the copywriter leaves out a subject recent posts already covered, unless the post is about it', async () => {
  const repeated = { format: 'single', headline: 'Fachadas com história', supportingText: 'Planeamos cada intervenção em BIM.', caption: 'Reabilitação cuidada.', hashtags: ['#reabilitacao'] }
  const clean = { format: 'single', headline: 'Fachadas com história', supportingText: 'Cada intervenção respeita o original.', caption: 'Reabilitação cuidada.', hashtags: ['#reabilitacao'] }
  const facades = { format: 'single', topic: 'Reabilitação de fachadas históricas', coreMessage: 'Respeitar o original.', avoid: ['BIM'] }
  const first = copywriter([repeated, clean])
  const result = await first.run(facades)
  assert.equal(result.status, 200)
  assert.match(first.requests[0].messages[1].content, /AVOID REPEATING[\s\S]*"BIM"/)
  assert.match(first.requests[1].messages[1].content, /Repetition: the copy mentions BIM/)
  assert.equal(result.body.supportingText, clean.supportingText)
  // A hashtag counts too.
  const tagged = copywriter([{ ...clean, hashtags: ['#BIM'] }, clean])
  await tagged.run(facades)
  assert.equal(tagged.requests.length, 2)
  // A post whose brief is about BIM may name it.
  const about = copywriter([repeated])
  await about.run({ ...facades, topic: 'Como o BIM planeia a reabilitação de fachadas' })
  assert.equal(about.requests.length, 1)
  assert.doesNotMatch(about.requests[0].messages[1].content, /AVOID REPEATING/)
})

test('a post not about BIM keeps BIM out of its headlines but may name it in the text', async () => {
  const facades = { format: 'single', topic: 'Reabilitação de fachadas históricas', coreMessage: 'Respeitar o original.', aside: ['BIM'] }
  const inHeadline = { format: 'single', headline: 'Fachadas planeadas em BIM', supportingText: 'Cada intervenção respeita o original.', caption: 'Reabilitação cuidada.', hashtags: ['#reabilitacao'] }
  const inText = { format: 'single', headline: 'Fachadas com história', supportingText: 'Planeamos cada intervenção com modelação BIM.', caption: 'Reabilitação cuidada.', hashtags: ['#reabilitacao'] }
  const drifted = copywriter([inHeadline, inText])
  const result = await drifted.run(facades)
  assert.equal(result.status, 200)
  assert.match(drifted.requests[0].messages[1].content, /STAY ON THE SUBJECT[\s\S]*not about "BIM"/)
  assert.match(drifted.requests[1].messages[1].content, /Focus: a headline names BIM/)
  assert.equal(result.body.headline, inText.headline)
  const fine = copywriter([inText])
  await fine.run(facades)
  assert.equal(fine.requests.length, 1, 'BIM in the body text needs no retry')
})
