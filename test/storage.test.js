const test = require('node:test')
const assert = require('node:assert/strict')

const load = () => import('../src/lib/storage.js')
const doc = (id, at, extra = {}) => ({ id, at, prd: { productName: id, assumptions: [], coreFeatures: [] }, review: [], revision: 1, comments: [], idea: 'i', context: '', feedback: '', ...extra })
const box = (limit = Infinity) => {
  const kept = {}
  return { kept, getItem: (k) => kept[k] ?? null, removeItem: (k) => delete kept[k], setItem: (k, v) => { if (v.length > limit) throw new Error('full'); kept[k] = v } }
}

test('a PRD saved before there was a list still opens, and joins it', async () => {
  const s = await load()
  const storage = box()
  const old = doc('x', 1)
  delete old.id
  delete old.at
  storage.setItem('prd-studio:v1', JSON.stringify({ idea: 'a', context: '', doc: old }))
  const r = s.load(storage)
  assert.equal(r.doc.prd.productName, 'x')
  assert.deepEqual(r.docs, [r.doc])
})
test('the list is newest first, has each PRD once, and drops damaged ones', async () => {
  const s = await load()
  assert.deepEqual(s.keep([doc('a', 3), doc('b', 1)], doc('b', 5)).map((d) => [d.id, d.at]), [['b', 5], ['a', 3]])
  const storage = box()
  s.save({ idea: '', context: '', doc: doc('b', 5), docs: [doc('b', 5), doc('a', 3), { id: 'bad' }] }, storage)
  assert.deepEqual(s.load(storage).docs.map((d) => d.id), ['b', 'a'])
})
test('a full browser store keeps the open PRD and lets the oldest go', async () => {
  const s = await load()
  const big = (id, at) => doc(id, at, { feedback: 'x'.repeat(1000) })
  const storage = box(3000)
  s.save({ idea: '', context: '', doc: big('open', 9), docs: [big('open', 9), big('b', 8), big('c', 7), big('d', 6)] }, storage)
  assert.deepEqual(s.load(storage).docs.map((d) => d.id), ['open', 'b'])
})
test('nothing to keep leaves nothing behind', async () => {
  const s = await load()
  const storage = box()
  s.save({ idea: 'x', context: '', doc: null, docs: [] }, storage)
  s.save({ idea: '', context: '', doc: null, docs: [] }, storage)
  assert.deepEqual(storage.kept, {})
})
