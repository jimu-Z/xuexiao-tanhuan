const fs = require('fs')
const path = require('path')
const vm = require('vm')
const assert = require('node:assert/strict')
const test = require('node:test')

const ui = process.env.STUDENT_IMPORT_UI_ROOT || path.join(__dirname, '../RuoYi-Vue-master/ruoyi-ui')
const apiCode = fs.readFileSync(path.join(ui, 'src/api/talk/talkStudent.js'), 'utf8')
const page = fs.readFileSync(path.join(ui, 'src/views/talk/talkStudent/index.vue'), 'utf8')
const script = page.match(/<script>([\s\S]*?)<\/script>/)[1]
const tick = () => new Promise(resolve => setImmediate(resolve))

test('ordinary requests and imports accept a response after ten seconds', { timeout: 20000 }, async () => {
  const http = require('node:http')
  const axios = require(path.join(__dirname, '../RuoYi-Vue-master/ruoyi-ui/node_modules/axios'))
  const server = http.createServer((req, res) => {
    req.resume()
    setTimeout(() => { res.setHeader('Content-Type', 'application/json'); res.end('{"successCount":964}') }, 11000)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const requestSource = fs.readFileSync(path.join(ui, 'src/utils/request.js'), 'utf8')
    const timeout = Number(requestSource.match(/timeout:\s*(\d+)/)[1])
    assert.equal(timeout, 60000)
    const client = axios.create({ baseURL: `http://127.0.0.1:${server.address().port}`, timeout, proxy: false })
    const api = { request: config => client(config) }
    vm.createContext(api)
    vm.runInContext(apiCode.replace(/^import .*$/mg, '').replace(/export /g, ''), api)
    const [ordinary, imported] = await Promise.allSettled([client.get('/ordinary'), api.importExecute([], 'skip')])
    assert.equal(ordinary.status, 'fulfilled')
    assert.equal(imported.status, 'fulfilled')
    assert.equal(imported.value.data.successCount, 964)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('large student imports override the short default without slowing ordinary queries', () => {
  const api = { request: config => config }
  vm.createContext(api)
  vm.runInContext(apiCode.replace(/^import .*$/mg, '').replace(/export /g, ''), api)
  assert.ok(api.importExecute([], 'skip').timeout >= 600000, 'execution must allow at least ten minutes')
  assert.ok(api.importPreview({}).timeout >= 120000, 'preview must allow at least two minutes')
  assert.equal(api.listTalk({}).timeout, undefined, 'ordinary queries keep their shared timeout')
  assert.equal(api.importExecute([], 'update').params.importMode, 'update')
})

function fixture() {
  let resolve, reject, calls = 0, refreshed = 0
  const pending = new Promise((yes, no) => { resolve = yes; reject = no })
  const context = { module: { exports: {} }, importExecute: () => { calls++; return pending } }
  vm.createContext(context)
  vm.runInContext(script.replace(/^import .*$/mg, '').replace('export default', 'module.exports ='), context)
  const methods = context.module.exports.methods
  const alerts = [], success = []
  const state = {
    importLoading: false, importOpen: true, importStep: 2, importMode: 'skip',
    uploadFile: {}, fileList: [{}],
    importResult: { previewRows: [{ data: { student_code: 'QA_WAIT' } }] },
    $alert: (...args) => { alerts.push(args); return Promise.resolve() },
    $modal: { msgSuccess: message => success.push(message) },
    getList: () => { refreshed++ }
  }
  return { state, methods, resolve, reject, alerts, success, calls: () => calls, refreshed: () => refreshed }
}

test('pending import cannot be resubmitted or reset, then displays the actual result', async () => {
  const f = fixture()
  f.methods.handleImportExecute.call(f.state)
  f.methods.handleImportExecute.call(f.state)
  assert.equal(f.calls(), 1, 'one in-flight import even if handler runs twice')
  f.methods.handleImportOpen.call(f.state)
  assert.equal(f.state.importStep, 2, 'opening the dialog must not reset a pending import')
  assert.equal(f.state.importLoading, true)
  f.resolve({ data: { successCount: 964, userCreatedCount: 964, skipCount: 0, errorCount: 0, errors: [] } })
  await tick()
  assert.equal(f.state.importLoading, false)
  assert.equal(f.state.importOpen, false)
  assert.equal(f.refreshed(), 1)
  assert.match(f.success[0], /964/)
})

test('lost response warns that the server may still be processing and never auto-retries', async () => {
  const f = fixture()
  f.methods.handleImportExecute.call(f.state)
  f.reject(Object.assign(new Error('timeout'), { code: 'ECONNABORTED' }))
  await tick()
  assert.equal(f.calls(), 1)
  assert.equal(f.state.importLoading, false)
  assert.equal(f.state.importOpen, true)
  assert.ok(f.alerts.some(args => /后台.*处理/.test(args[0]) && /不要重复/.test(args[0])))
})

test('the import dialog cannot close or return to upload while waiting', () => {
  const dialog = page.match(/<el-dialog[^>]*:title="importTitle"[^>]*>/)[0]
  for (const control of ['show-close', 'close-on-click-modal', 'close-on-press-escape']) {
    assert.ok(dialog.includes(`:${control}="!importLoading"`), control)
  }
  assert.match(page, /<el-button[^>]*:disabled="importLoading"[^>]*@click="importStep = 1"/)
  assert.match(page, /导入处理中/)
})
