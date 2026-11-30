const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const script = fs.readFileSync('RuoYi-Vue-master/ruoyi-ui/src/components/TalkRecordPreview/index.vue', 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]
test('large group loads at most five student requests concurrently and can retry a failure', async () => {
  let active = 0, max = 0, fail = true, calls = 0
  const ctx = { module: { exports: {} }, getPreviewText: async () => ({ data: '正文' }), getPreviewStudent: async id => {
    calls++; active++; max = Math.max(max, active)
    await new Promise(resolve => setImmediate(resolve)); active--
    if (fail && id === 3) throw new Error('simulated failure')
    return { data: { student: {}, history: [] } }
  } }
  vm.createContext(ctx)
  vm.runInContext(script.replace(/^import .*$/mg, '').replace('export default', 'module.exports ='), ctx)
  const state = { students: Array.from({ length: 80 }, (_, i) => ({ studentId: i + 1 })), record: { talkContent: '正文' }, $emit: () => {} }
  await ctx.module.exports.methods.loadDetails.call(state)
  assert.equal(state.failed, true); assert.equal(active, 0); assert.ok(max <= 5)
  fail = false; calls = 0; max = 0
  await ctx.module.exports.methods.loadDetails.call(state)
  assert.equal(state.failed, false); assert.equal(calls, 80); assert.equal(Object.keys(state.details).length, 80); assert.ok(max <= 5)
})
