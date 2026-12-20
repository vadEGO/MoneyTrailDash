import assert from 'node:assert/strict'
import { makeResearchBackup, parseResearchBackup } from '../lib/research-backup'

const payload = makeResearchBackup(['nasdaq:mu, NASDAQ:MU', 'NYSE:P', ''])
assert.deepEqual(parseResearchBackup(JSON.stringify(payload)), ['NASDAQ:MU', 'NYSE:P', ''])
assert.throws(() => makeResearchBackup(['bare', '', '']))
assert.throws(() => makeResearchBackup(['NASDAQ:MU https://example.com', '', '']))
assert.throws(() => parseResearchBackup(JSON.stringify({...payload, notes:'private'})))
assert.throws(() => parseResearchBackup(JSON.stringify({...payload, sources:{...payload.sources, ia13:['bare']}})))
assert.throws(() => parseResearchBackup(' '.repeat(48001)))
