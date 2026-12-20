import assert from 'node:assert/strict'
import { allocation, scenarioReturn, consolidateResearchLists } from '../lib/buy-hold'
assert.equal(allocation(['0','','1'],'10'), null)
assert.equal(allocation(['-1','2','3'],'10'), null)
assert.equal(allocation(['0','0','0'],''), null)
assert.deepEqual(allocation(['10','30','30'],'20')?.map(x=>x.gap), [0,0,0])
assert.deepEqual(consolidateResearchLists(['NASDAQ:MU NASDAQ:MU MU','nasdaq:mu','NYSE:MU']),[
 {key:'NASDAQ:MU',sources:[0,1]}, {key:'NYSE:MU',sources:[2]},
])
const input={price:'100',eps:'5',growth:'10',multiple:'20',years:'5',quoteDate:'2026-12-16',quoteSource:'Example regular close',evidence:'Example filing'}
const now=new Date('2026-12-17T01:30:00Z')
assert.ok(Math.abs(scenarioReturn(input,now)!-0.1)<0.00001)
for (const patch of [{quoteDate:'2026-12-12'},{quoteDate:'2026-12-18'},{quoteDate:'2026-11-31'},{eps:'-5'},{evidence:''}]) assert.equal(scenarioReturn({...input,...patch},now),null)

import { parseAllocationBaseline } from '../lib/buy-hold'
const saved = { version: 1, currency: 'AUD', asOf: '2026-12-19', values: ['30000', '30000', '30000'] }
assert.deepEqual(parseAllocationBaseline(saved, '2026-12-20'), saved)
assert.deepEqual(allocation(saved.values, '')?.map(x => x.gap), [0, 0, 0])
assert.deepEqual(allocation(saved.values, '9000')?.map(x => x.gap), [-6000, 3000, 3000])
assert.deepEqual(parseAllocationBaseline({ ...saved, values: ['0', '1.25', '0'] }, '2026-12-20')?.values, ['0', '1.25', '0'])
for (const broken of [
  { asOf: '2026-12-21' }, { asOf: '2026-11-31' }, { asOf: '' },
  { values: ['', '1', '1'] }, { values: ['0', '0', '0'] },
  { values: ['-1', '1', '1'] }, { values: ['1e4', '1', '1'] }, { currency: '???' }, { version: 2 },
]) assert.equal(parseAllocationBaseline({ ...saved, ...broken }, '2026-12-20'), null)
