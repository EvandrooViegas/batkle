const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { stripTypeScriptTypes } = require('node:module')
const JSZip = require('jszip')
const picomatch = require('next/dist/compiled/picomatch')

const root = path.join(__dirname, '..')
const source = fs.readFileSync(path.join(root, 'lib/handlers/renderHandlers.ts'), 'utf8').replace(/^import .*$/gm, '').replace(/export /g, '')

// renderHandlers.ts with its imports stubbed: `draw` stands in for the renderer, `saved` collects stored renders.
function handlers(draw) {
  const saved = []
  const NextResponse = { json: (body, init = {}) => ({ status: init.status || 200, body }) }
  const deps = {
    NextResponse, JSZip, uuidv4: () => 'render-1', corsify: response => response, getBaseUrl: () => 'https://batkle.test',
    renderCanvasToPng: draw, saveRender: async (db, render) => { saved.push(render) }, loadRender: async () => null, deleteRender: async () => {},
  }
  const { handleRender } = new Function(...Object.keys(deps), stripTypeScriptTypes(source, { mode: 'transform' }) + ';return { handleRender }')(...Object.values(deps))
  return { saved, handleRender }
}
const db = canvas => ({ collection: () => ({ findOne: async () => canvas }) })
const page = (order, type) => ({ id: `p${order}`, order, type, name: `slide ${order + 1}`, nodes: [] })
const carousel = (count = 3) => ({ id: 'c1', type: 'carousel', pages: Array.from({ length: count }, (_, i) => page(i, i === 0 ? 'top_peer' : i === count - 1 ? 'bottom_peer' : 'content')) })
const PNG = Buffer.from('png')

test('a carousel whose slides all render is saved as a ZIP with one PNG per slide', async () => {
  const { saved, handleRender } = handlers(async () => PNG)
  const response = await handleRender(db(carousel()), { canva_id: 'c1' }, new Request('https://batkle.test/api/render'))
  assert.equal(response.status, 200)
  assert.equal(response.body.url, 'https://batkle.test/api/rendered/render-1.zip')
  const zip = await JSZip.loadAsync(saved[0].zip)
  assert.equal(Object.keys(zip.files).length, 3)
})

test('when no slide renders, the download fails with a message instead of an empty ZIP', async () => {
  const { saved, handleRender } = handlers(async () => { throw new Error("ENOENT: no such file or directory, open '/var/task/node_modules/harfbuzzjs/hb.wasm'") })
  const response = await handleRender(db(carousel()), { canva_id: 'c1' }, new Request('https://batkle.test/api/render'))
  assert.equal(response.status, 500)
  assert.match(response.body.error, /could not be prepared for download\. Its slides could not be drawn/)
  assert.equal(saved.length, 0, 'nothing is stored')
})

test('a ZIP missing some slides is never handed out; the message names them', async () => {
  const { saved, handleRender } = handlers(async canvas => { if (canvas.nodes === carouselPages[1].nodes || canvas.nodes === carouselPages[3].nodes) throw new Error('boom'); return PNG })
  const doc = carousel(5)
  const carouselPages = doc.pages
  const response = await handleRender(db(doc), { canva_id: 'c1' }, new Request('https://batkle.test/api/render'))
  assert.equal(response.status, 500)
  assert.match(response.body.error, /Slides 2 and 4 could not be drawn/)
  assert.equal(saved.length, 0)
})

test('a carousel with no slides says so', async () => {
  const { handleRender } = handlers(async () => PNG)
  const response = await handleRender(db({ ...carousel(), pages: [] }), { canva_id: 'c1' }, new Request('https://batkle.test/api/render'))
  assert.equal(response.status, 400)
  assert.match(response.body.error, /no slides/)
})

test('HarfBuzz’s hb.wasm ships with every API route that renders (Satori reads it from disk)', () => {
  const config = require(path.join(root, 'next.config.js'))('phase-production-build')
  const keys = Object.entries(config.outputFileTracingIncludes || {}).filter(([, files]) => files.includes('./node_modules/harfbuzzjs/hb.wasm')).map(([key]) => key)
  // The routes as Next matches them (collect-build-traces: picomatch with dot and contains).
  for (const route of ['/api/[[...path]]', '/api/v1/[[...path]]']) {
    assert.ok(keys.some(key => picomatch(key, { dot: true, contains: true })(route)), `${route} includes hb.wasm`)
  }
  assert.ok(fs.existsSync(path.join(root, 'node_modules/harfbuzzjs/hb.wasm')), 'the file is where the include points')
})
