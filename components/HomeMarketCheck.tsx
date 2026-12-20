import Sparkline from '@/components/Sparkline'
import { completedMarketCloses, expectedPreviousClose, type MarketKey } from '@/lib/home-market-check'

const feeds = [
  {key:'BTC', title:'Bitcoin / USD', source:'kraken:BTCUSD', label:'Kraken · UTC day close'},
  {key:'MU', title:'Micron', source:'yahoo:MU', label:'Yahoo Finance · Nasdaq regular-session close'},
] as const

async function readRows(table:string, query: Record<string,string>): Promise<unknown[] | null> {
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!endpoint || !key) return null
  try {
    const url = new URL('/rest/v1/'+table,endpoint)
    url.search = new URLSearchParams(query).toString()
    const r = await fetch(url, {headers:{apikey:key}, next:{revalidate:300}, signal:AbortSignal.timeout(4500)})
    if (!r.ok) return null
    const rows:unknown = await r.json()
    return Array.isArray(rows) ? rows : null
  } catch {
    return null
  }
}

export default async function HomeMarketCheck() {
  const [btc,mu,macro] = await Promise.all([
    ...feeds.map(f=>readRows('market_candles',{symbol:'eq.'+f.key,source:'eq.'+f.source,interval:'eq.1d',select:'ts,close,source',order:'ts.desc',limit:'30'})),
    readRows('public_macro_data_latest',{series_id:'eq.BC_10YEAR',select:'observation_date,value',order:'observation_date.desc',limit:'1'}),
  ])
  const now = new Date()
  const series = [btc,mu]
  const rate = macro?.[0] as {observation_date?:string;value?:number} | undefined
  const validRate = typeof rate?.observation_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rate.observation_date) &&
    rate.observation_date<=now.toISOString().slice(0,10) && typeof rate.value === 'number' && Number.isFinite(rate.value)
  return <section className="rounded-lg border border-border bg-surface p-5" aria-labelledby="market-reference">
    <h2 id="market-reference" className="text-xl font-semibold">Market reference</h2>
    <p className="text-sm text-ink-3 mb-4">Dated public observations. These are not live quotes and do not populate entry comparisons.</p>
    <div className="grid gap-3 sm:grid-cols-3">
      {feeds.map((f,i)=>{
        const bars = completedMarketCloses(series[i]??[],f.key,now)
        const latest = bars.at(-1)
        const lag = latest && latest.session < expectedPreviousClose(f.key as MarketKey,now)
        return <article key={f.key} className="rounded-md border border-border p-3">
          <h3 className="font-semibold">{f.title}</h3>
          <p className="text-xs text-ink-3">{f.label}</p>
          {f.key==='MU' && <a className="text-xs underline" href="https://investors.micron.com/financials/quarterly-results/default.aspx">Micron earnings releases and filings</a>}
          {!latest ? <p className="mt-2 text-sm">{series[i]===null?'Feed disconnected':'No valid completed session available'}</p> :
          <>
            <p className="mt-2 font-mono text-xl">{latest.close.toLocaleString('en-US',{style:'currency',currency:'USD'})}</p>
            <p className="text-xs text-ink-3">Session {latest.session}</p>
            {lag && <p className="mt-1 text-xs font-semibold">May be behind. Check latest completed session{f.key==='MU'?' or exchange holiday':''}.</p>}
            {bars.length>1 && <div role="img" aria-label={`${bars.length} reported daily closes for ${f.title}`} className="mt-3"><Sparkline prices={bars.map(b=>b.close)} width={115} height={28}/></div>}
          </>}
        </article>
      })}
      <article className="rounded-md border border-border p-3">
        <h3 className="font-semibold">US Treasury 10Y</h3>
        <p className="text-xs text-ink-3">US Treasury · daily observation</p>
        {validRate ? <><p className="mt-2 font-mono text-xl">{rate.value!.toFixed(2)}%</p><p className="text-xs text-ink-3">Observed {rate.observation_date}</p>{(+now-Date.parse(rate.observation_date!))/86400000>4 && <p className="text-xs font-semibold">Older observation</p>}</> : <p className="mt-2 text-sm">{macro===null?'Feed disconnected':'No valid observation available'}</p>}
      </article>
    </div>
  </section>
}
