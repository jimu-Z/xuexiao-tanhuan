const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')

const source = fs.readFileSync(path.join(__dirname, '../RuoYi-Vue-master/ruoyi-ui/src/views/talk/teacher/index.vue'), 'utf8')
const start = source.indexOf('    findClassIdsByNames(')
const end = source.indexOf('    submitClasses()', start)
assert.ok(start >= 0 && end > start, 'expected component methods must be present')
const methods = vm.runInNewContext('({' + source.slice(start, end) + '})')
const tree = [{ id: 1, label: '模拟学院', deptType: 'college', children: [
  { id: 101, label: '模拟同名班', deptType: 'class' },
  { id: 102, label: '模拟同名班', deptType: 'class' }
] }]
const names = Array.from(methods.findClassNamesByIds([101], tree))
assert.deepEqual(names, ['模拟同名班'])
const restored = Array.from(methods.findClassIdsByNames(names, tree))
assert.deepEqual(restored, [101, 102])
console.log('PASS: one selected class ID becomes one shared name and restores as two class IDs')
