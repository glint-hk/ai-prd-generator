const test = require('node:test')
const assert = require('node:assert/strict')

const load = () => import('../src/lib/share.js')
const doc = {
  prd: {
    productName: 'Invoice Café ₹', oneLiner: 'x', problemStatement: { headline: 'h', context: 'c' }, targetUser: { primary: 'p', painPoints: ['a'] },
    coreFeatures: [{ name: 'F', description: 'd', priority: 'P0', rationale: 'r' }], successMetrics: [{ metric: 'm', target: 't', why: 'w' }],
    assumptions: [{ assumption: 'A', riskType: 'Usability', validationMethod: 'v', owner: 'PM', validateBy: '2027-02-01', status: 'open' }],
    outOfScope: ['o'], openQuestions: [{ question: 'q', why: 'w' }], recommendedStack: { frontend: 'f', backend: 'b', database: 'd', keyIntegrations: ['k'] }, sprintOneGoal: 's',
  },
  revision: 2, review: [{ status: 'validated', note: ' learned ' }], idea: 'SECRET idea', context: 'SECRET context', feedback: 'SECRET feedback',
}

test('a shared PRD comes back the same, without the private working notes', async () => {
  const { prdHash, readHash } = await load()
  const opened = await readHash(await prdHash(doc))
  assert.deepEqual(opened, { kind: 'prd', doc: { prd: doc.prd, revision: 2, review: [{ status: 'validated', note: 'learned' }] } })
})

test('comments travel back and are not added twice', async () => {
  const { commentsHash, readHash, mergeComments } = await load()
  const sent = [{ name: 'Asha', section: 'Core Features', text: 'Why P0? <b>' }]
  const opened = await readHash(await commentsHash(doc, sent))
  assert.deepEqual(opened, { kind: 'comments', product: 'Invoice Café ₹', revision: 2, comments: sent })
  assert.equal(mergeComments(mergeComments([], opened.comments), opened.comments).length, 1)
})

test('damaged, oversized and hostile links cannot break the page', async () => {
  const { readHash, prdHash } = await load()
  const good = await prdHash(doc)
  for (const bad of ['#prd=', '#prd=abc', good.slice(0, -20), '#comments=' + good.slice(5), '#prd=%3Cscript%3E']) assert.equal((await readHash(bad)).kind, 'broken', bad.slice(0, 20))
  const pack = async (v) => {
    const { deflateRawSync } = require('node:zlib')
    return '#prd=' + deflateRawSync(JSON.stringify(v)).toString('base64url')
  }
  assert.equal((await readHash(await pack({ prd: { productName: 'x'.repeat(5_000_000) } }))).kind, 'broken')
  const odd = await readHash(await pack({ prd: { productName: 'N', targetUser: { primary: { a: 1 }, painPoints: 'no' }, coreFeatures: [null, { name: 'F', priority: {} }], assumptions: [{ assumption: 'A', riskType: '?', status: 9 }] }, review: 'x', revision: -4 }))
  assert.equal(odd.doc.revision, 1)
  assert.equal(odd.doc.prd.targetUser.primary, '')
  assert.deepEqual(odd.doc.prd.assumptions[0], { assumption: 'A', riskType: 'Value', validationMethod: '', owner: '', validateBy: '', status: 'open' })
})
