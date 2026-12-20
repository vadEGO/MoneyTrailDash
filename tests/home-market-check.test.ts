import assert from 'node:assert/strict'
import {completedMarketCloses,expectedPreviousClose} from '../lib/home-market-check'
const now = new Date('2026-12-20T08:00:00Z')
assert.equal(expectedPreviousClose('MU',now),'2026-12-18')
assert.equal(expectedPreviousClose('BTC',now),'2026-12-19')
assert.deepEqual(completedMarketCloses([
  {ts:'2026-12-19T00:00:00Z',close:100,source:'kraken:BTCUSD'},
  {ts:'2026-12-20T00:00:00Z',close:200,source:'kraken:BTCUSD'},
  {ts:'2026-12-18T00:00:00Z',close:100,source:'some-other'},
],'BTC',now),[{session:'2026-12-19',close:100}])
assert.deepEqual(completedMarketCloses([
  {ts:'2026-12-18T14:30:00Z',close:100,source:'yahoo:MU'},
  {ts:'2026-12-18T21:00:00Z',close:101,source:'yahoo:MU'},
  {ts:'2026-12-19T14:30:00Z',close:200,source:'yahoo:MU'},
],'MU',now),[{session:'2026-12-18',close:100}])
