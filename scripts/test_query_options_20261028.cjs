const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const source = path.join(__dirname, '../RuoYi-Vue-master/ruoyi-ui/src/utils/queryOptions.js')
function load() {
  const context = { module: { exports: {} } }
  vm.createContext(context)
  vm.runInContext(fs.readFileSync(source, 'utf8').replace(/export /g, '') + '\nmodule.exports={sortGradeNodes, validateDateRange}', context)
  return context.module.exports
}
test('sorts grade siblings descending, leaves unknown grades stable and does not reorder classes', () => {
  const { sortGradeNodes } = load()
  const input = [{ deptName: '学院', children: [{ deptName: '2016级', children: [{ deptName: 'B班' }, { deptName: 'A班' }] }, { deptName: '休学' }, { deptName: '2023级' }, { deptName: '2026级' }, { deptName: '其他' }, { deptName: '2024级' }] }]
  const output = sortGradeNodes(input)
  assert.equal(output[0].children.map(x => x.deptName).join(','), '2026级,2024级,2023级,2016级,休学,其他')
  assert.equal(output[0].children[3].children.map(x => x.deptName).join(','), 'B班,A班')
  assert.equal(input[0].children[0].deptName, '2016级')
})
test('requires both dates and validates valid ordered calendar dates', () => {
  const { validateDateRange } = load()
  assert.equal(validateDateRange('', ''), '')
  assert.equal(validateDateRange('2026-09-01', '2026-10-31'), '')
  assert.equal(validateDateRange('2024-02-29', '2024-02-29'), '')
  assert.ok(validateDateRange('2026-09-01', ''))
  assert.ok(validateDateRange('2026-10-01', '2026-09-01'))
  assert.ok(validateDateRange('2026-02-30', '2026-03-01'))
})
