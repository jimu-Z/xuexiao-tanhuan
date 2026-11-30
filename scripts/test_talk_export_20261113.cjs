const fs = require('fs')
const assert = require('node:assert/strict')
const path = require('path')

const root = path.join(__dirname, '../RuoYi-Vue-master/ruoyi-ui/src')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')

const util = read('utils/talkExport.js')
for (const token of ['download-filename', 'decodeURIComponent', 'responseType: \'blob\'', 'exportName: 1', 'Loading.service', 'file-saver', 'application/json']) {
  assert.ok(util.includes(token), 'talkExport.js missing ' + token)
}
assert.equal((util.match(/Loading\.service\(/g) || []).length, 1, 'export flow must create exactly one Loading instance')
assert.ok(!util.includes('$modal.loading'), 'export flow must not reuse $modal.loading')

const management = read('views/talk/talkManagement/index.vue')
assert.ok(management.includes('downloadSessionBatch'), 'talkManagement batch must use flat ZIP downloader')
assert.ok(management.includes('downloadSessionArchive'), 'talkManagement session export must use archive downloader')
assert.ok(management.includes('downloadStudentDocx'), 'talkManagement student export must use student downloader')
assert.ok(management.includes('exportWordWithAttachments'), 'talkManagement individual export must append attachments')
assert.ok(!/exportDocxBatch|exportDocxForStudent|exportDocx\b/.test(management), 'talkManagement must not call retired export wrappers')

const query = read('views/talk/unifiedQuery/index.vue')
assert.ok(query.includes('downloadRecordBatch'), 'unifiedQuery batch must use flat ZIP downloader')
assert.ok(query.includes('downloadRecordDocx'), 'unifiedQuery row must use record downloader')
assert.ok(query.includes('exportWordWithAttachments'), 'unifiedQuery row must append attachments')
assert.ok(!/exportDocxRecordsBatch|exportDocxForRecord/.test(query), 'unifiedQuery must not call retired export wrappers')

const myRecords = read('views/talk/myRecords/index.vue')
assert.ok(myRecords.includes('downloadRecordDocx'), 'myRecords must use record downloader')
assert.ok(!/exportDocx\b/.test(myRecords), 'myRecords must not call the session export wrapper')

const legacy = read('views/talk/talkSession/index.vue')
assert.ok(legacy.includes('downloadSessionBatch') && legacy.includes('downloadSessionArchive'), 'legacy talkSession must use new downloader')

console.log('Talk export frontend source checks passed')
