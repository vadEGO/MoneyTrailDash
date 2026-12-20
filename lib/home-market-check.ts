export type MarketKey = 'BTC' | 'MU'

const eastern = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'})
const easternTime = new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})

export function completedMarketCloses(rows: unknown[], key: MarketKey, now = new Date()) {
  const source = key === 'BTC' ? 'kraken:BTCUSD' : 'yahoo:MU'
  const unique = new Map<string,{session:string;close:number}>()
  for (const raw of rows) {
    const row = raw as {ts?:unknown;close?:unknown;source?:unknown} | null
    if (!row || row.source !== source || typeof row.ts !== 'string' || typeof row.close !== 'number' ||
      !Number.isFinite(row.close) || row.close <= 0) continue
    const open = new Date(row.ts)
    if (!Number.isFinite(+open)) continue
    const session = key === 'BTC' ? open.toISOString().slice(0,10) : eastern.format(open)
    if (key === 'BTC') {
      if (+open % 86400000 !== 0 || +open+86400000 > +now) continue
    } else {
      const dow = new Date(session+'T00:00:00Z').getUTCDay()
      // Conservative regular close, even on half-days; ignore non-opening ticks.
      if (dow === 0 || dow === 6 || easternTime.format(open)!=='09:30' ||
        Math.floor(+open/60000)*60000 + 6.5*3600000 > +now) continue
    }
    if (!unique.has(session)) unique.set(session,{session,close:row.close})
  }
  return Array.from(unique.values()).sort((a,b)=>a.session.localeCompare(b.session))
}

export function expectedPreviousClose(key: MarketKey, now = new Date()): string {
  if (key === 'BTC') return new Date(+now-86400000).toISOString().slice(0,10)
  const day = new Date(eastern.format(now)+'T00:00:00Z')
  if (easternTime.format(now)<'16:00') day.setUTCDate(day.getUTCDate()-1)
  while (day.getUTCDay()===0 || day.getUTCDay()===6) day.setUTCDate(day.getUTCDate()-1)
  return day.toISOString().slice(0,10)
}
