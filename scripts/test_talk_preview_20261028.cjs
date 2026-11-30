const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const page = fs.readFileSync('RuoYi-Vue-master/ruoyi-ui/src/views/talk/talkInitiate/index.vue', 'utf8')
const script = page.match(/<script>([\s\S]*?)<\/script>/)[1]
function methods(overrides = {}) {
  const ctx = { module: { exports: {} }, parseTime: () => '', TalkRecordPreview: {}, ...overrides }
  vm.createContext(ctx)
  vm.runInContext(script.replace(/^import .*$/mg, '').replace('export default', 'module.exports ='), ctx)
  return ctx.module.exports.methods
}
test('saving opens preview only after validation and does not save yet', () => {
  const m = methods()
  const state = { submitting: false, savedSessionId: null, previewOpen: false, $refs: { talkForm: { validate: cb => cb(true) } } }
  m.preparePreview.call(state)
  assert.equal(state.previewOpen, true)
  assert.equal(state.submitting, false)
})
test('invalid form cannot open preview', () => {
  const m = methods()
  const state = { submitting: false, savedSessionId: null, previewOpen: false, $refs: { talkForm: { validate: cb => cb(false) } } }
  m.preparePreview.call(state)
  assert.equal(state.previewOpen, false)
})
test('an unknown save outcome cannot create a second talk on retry', () => {
  const m = methods()
  const state = { submitting: false, saveOutcomeUnknown: true, $refs: { talkForm: { validate: () => { throw new Error('must not validate or submit') } } } }
  m.submitForm.call(state)
  assert.equal(state.submitting, false)
})
test('confirmed business rejection does not lock the form as an unknown outcome', async () => {
  const error = Object.assign(new Error('测试校验失败'), { writeRejected: true })
  const m = methods({ createTalk: () => Promise.reject(error) })
  const state = { submitting: false, saveOutcomeUnknown: false, savedSessionId: null, form: { tags: [] }, speakerIds: [42], customSpeakers: [{ displayName: "访客", customIdentity: "" }], selectedStudents: [],
    $refs: { talkForm: { validate: cb => cb(true) } }, $modal: { msgError: () => {} } }
  m.submitForm.call(state)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(state.saveOutcomeUnknown, false)
  assert.equal(state.submitting, false)
})
test('proxy 504 may follow a commit and therefore prevents retry', async () => {
  const error = Object.assign(new Error('gateway timeout'), { response: { status: 504 } })
  const m = methods({ createTalk: () => Promise.reject(error) })
  const state = { submitting: false, saveOutcomeUnknown: false, savedSessionId: null, form: { tags: [] }, speakerIds: [42], customSpeakers: [{ displayName: "访客", customIdentity: "" }], selectedStudents: [],
    $refs: { talkForm: { validate: cb => cb(true) } }, $modal: { msgError: () => {} } }
  m.submitForm.call(state)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(state.saveOutcomeUnknown, true)
})

test('multiple teachers and custom people are sent together', async () => {
  let sent
  const error = Object.assign(new Error('rejected'), { writeRejected: true })
  const m = methods({ createTalk: body => { sent = body; return Promise.reject(error) } })
  const state = { submitting: false, saveOutcomeUnknown: false, savedSessionId: null, form: { tags: [] },
    speakerIds: [11, 22], customSpeakers: [{ displayName: '访客', customIdentity: '家长' }], selectedStudents: [],
    $refs: { talkForm: { validate: cb => cb(true) } }, $modal: { msgError: () => {} } }
  m.submitForm.call(state)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(JSON.parse(JSON.stringify(sent.participants)), [{ userId: 11 }, { userId: 22 }, { displayName: '访客', customIdentity: '家长' }])
})

test('speaker display stays in sync when custom people are removed', () => {
  const m = methods()
  const state = { speakerIds: [11, 22], speakerOptions: [{ userId: 11, displayName: '甲' }, { userId: 22, displayName: '乙' }],
    customSpeakers: [{ displayName: '访客', customIdentity: '家长' }], form: {} }
  state.syncSpeakers = () => m.syncSpeakers.call(state)
  state.syncSpeakers()
  assert.equal(state.form.talkPerson, '甲、乙、访客（家长）')
  m.removeCustomSpeaker.call(state, 0)
  assert.equal(state.form.talkPerson, '甲、乙')
})
