const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')
const { test } = require('node:test')

const ui = path.resolve(__dirname, '../RuoYi-Vue-master/ruoyi-ui')
const uiRequire = createRequire(path.join(ui, 'package.json'))
const { transformSync } = uiRequire('@babel/core')
const commonjs = uiRequire('@babel/plugin-transform-modules-commonjs')
const Vue = uiRequire('vue')
const flush = () => new Promise(resolve => setImmediate(resolve))

function openManagement() {
  const requests = []
  const notices = []
  const modules = new Map()
  const axios = uiRequire('axios').default
  const notify = ({ message, title }) => notices.push(message || title)
  const stubs = {
    axios: {
      defaults: { headers: {} },
      isCancel: axios.isCancel,
      create: options => axios.create({
        ...options,
        adapter: config => new Promise((resolve, reject) => {
          requests.push({
            url: new URL(config.url, 'http://localhost'),
            succeed: data => resolve({ data, request: {}, config }),
            fail: () => reject(Object.assign(new Error('timeout'), { config }))
          })
        })
      })
    },
    'element-ui': { Message: notify, Notification: { error: notify }, MessageBox: {
      confirm: () => { notices.push('登录状态已过期'); return Promise.reject('cancel') }
    } },
    '@/store': {},
    '@/utils/auth': { getToken: () => undefined },
    '@/utils/ruoyi': { tansParams: params => new URLSearchParams(params).toString() + '&' },
    '@/plugins/cache': {},
    '@/utils/talkExport': {},
    '@/utils': {},
    'file-saver': {}
  }
  function load(relativePath) {
    if (modules.has(relativePath)) return modules.get(relativePath)
    const source = fs.readFileSync(path.join(ui, 'src', relativePath), 'utf8')
    const script = relativePath.endsWith('.vue') ? source.match(/<script>([\s\S]+?)<\/script>/)[1] : source
    const { code } = transformSync(script, { configFile: false, babelrc: false, plugins: [commonjs] })
    const exports = {}
    new Function('exports', 'require', code)(exports, name =>
      Object.hasOwn(stubs, name) ? stubs[name] : load(name.slice(2) + '.js')
    )
    modules.set(relativePath, exports)
    return exports
  }
  const component = load('views/talk/talkManagement/index.vue').default
  const page = new Vue({ ...component, created: undefined })
  page.$modal = { msgError: message => notices.push(message) }
  const selectTab = type => {
    page.talkTypeFilter = type
    page.handleQuery()
  }
  return { page, notices, selectTab, requests }
}

test('a late response cannot replace the selected talk list or its total', async () => {
  const { page, requests, selectTab } = openManagement()
  selectTab('individual')
  await flush()
  selectTab('group')
  await flush()

  requests[1].succeed({ rows: [{ sessionId: 2 }], total: 3 })
  await flush()
  requests[0].succeed({ rows: [{ sessionId: 1 }], total: 9 })
  await flush()

  assert.equal(page.sessionList[0].sessionId, 2)
  assert.equal(page.total, 3)
  assert.equal(page.loading, false)
})

test('a superseded timeout stays silent while the selected list is loading', async () => {
  const { page, notices, requests, selectTab } = openManagement()
  selectTab('individual')
  await flush()
  selectTab('group')
  await flush()

  requests[0].fail()
  await flush()

  assert.deepEqual(notices, [])
  assert.equal(page.loading, true)
  requests[1].succeed({ rows: [], total: 0 })
  await flush()
  assert.equal(page.loading, false)
})

test('a timeout for the selected list is shown once', async () => {
  const { page, notices, requests, selectTab } = openManagement()
  selectTab('group')
  await flush()
  requests[0].fail()
  await flush()

  assert.deepEqual(notices, ['系统接口请求超时'])
  assert.equal(page.loading, false)
})

test('timeouts from the previous list row requests stay silent after switching tabs', async () => {
  const { notices, requests, selectTab } = openManagement()
  selectTab('individual')
  await flush()
  requests[0].succeed({ rows: [{ sessionId: 1 }], total: 1 })
  await flush()
  const previousRowRequests = requests.slice(1)
  selectTab('group')
  await flush()

  for (const request of previousRowRequests) request.fail()
  await flush()

  assert.deepEqual(notices, [])
})

test('an expanded row from the previous list cannot show errors on the selected tab', async () => {
  const { page, notices, requests, selectTab } = openManagement()
  selectTab('individual')
  await flush()
  requests[0].succeed({ rows: [{ sessionId: 1 }], total: 1 })
  await flush()
  const row = page.sessionList[0]
  const beforeExpand = requests.length
  page.handleExpand(row, [row])
  await flush()
  const detailRequests = requests.slice(beforeExpand)
  selectTab('group')
  await flush()

  for (const request of detailRequests) request.fail()
  await flush()

  assert.deepEqual(notices, [])
})
