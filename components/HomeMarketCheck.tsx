import { createClient } from '@/lib/supabase-server'
import Sparkline from '@/components/Sparkline'
import { completedMarketCloses, expectedPreviousClose, micronEvidence, micronScenarioSeed, type MarketKey } from '@/lib/home-market-check'

const feeds = [
  {key:'BTC', title:'Bitcoin / USD', source:'kraken:BTCUSD', label:'Kraken · UTC day close'},
  {key:'MU', title:'Micron · NASDAQ:MU', source:'yahoo:MU', label:'Yahoo Finance · Nasdaq regular-session close'},
] as const

async function readRows(load: () => PromiseLike<{data: unknown;error: unknown}>): Promise<unknown[] | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null
  try {
    const {data,error} = await load()
    return !error && Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

export async function loadHomeMarketCheck() {
  const [btc,mu,macro] = await Promise.all([
    ...feeds.map(f=>readRows(()=>createClient().from('market_candles').select('ts,close,source')
      .eq('symbol',f.key).eq('source',f.source).eq('interval','1d')
      .order('ts',{ascending:false}).limit(30).abortSignal(AbortSignal.timeout(4500)))),
    readRows(()=>createClient().from('public_macro_data_latest').select('observation_date,value')
      .eq('series_id','BC_10YEAR').order('observation_date',{ascending:false})
      .limit(1).abortSignal(AbortSignal.timeout(4500))),
  ])
  const now = new Date()
  return { series: [btc,mu], macro, now, micronSeed: micronScenarioSeed(completedMarketCloses(mu ?? [], 'MU', now), now) }
}

export default function HomeMarketCheck({ snapshot }: { snapshot: Awaited<ReturnType<typeof loadHomeMarketCheck>> }) {
  const { series, macro, now, micronSeed } = snapshot
  const rate = macro?.[0] as {observation_date?:string;value?:number} | undefined
  const validRate = typeof rate?.observation_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rate.observation_date) &&
    rate.observation_date<=now.toISOString().slice(0,10) && typeof rate.value === 'number' && Number.isFinite(rate.value)
  return <section className="rounded-lg border border-border bg-surface p-5" aria-labelledby="market-reference">
    <h2 id="market-reference" className="text-xl font-semibold">Market reference</h2>
    <p className="text-sm text-ink-3 mb-4">Latest completed observations available from Hermes. These are not live intraday quotes.</p>
    <div className="grid gap-3 sm:grid-cols-3">
      {feeds.map((f,i)=>{
        const bars = completedMarketCloses(series[i]??[],f.key,now)
        const latest = bars.at(-1)
        const lag = latest && latest.session < expectedPreviousClose(f.key as MarketKey,now)
        return <article key={f.key} className="rounded-md border border-border p-3">
          <h3 className="font-semibold">{f.title}</h3>
          <p className="text-xs text-ink-3">{f.label}</p>
          {f.key==='MU' && <a className="text-xs underline" href="https://micron.gcs-web.com/node/51311">Micron earnings release</a>}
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
    <article className="mt-4 border-t border-border pt-3">
      <h3 className="font-semibold">What changed · Micron FY2027 Q1</h3>
      <p className="text-sm text-ink-3">Results were released 17 Dec 2026 at 4:01 pm New York time, after the regular close. The 18 Dec session was the first regular close after the release.</p>
      <p className="text-sm text-ink-3 mt-1">{micronSeed ? 'A completed post-release close is available for the scenario calculator.' : 'No currently eligible post-release close to load into the calculator.'} This is a dated event, not a live filings feed.</p>
      <a className="text-sm underline" href={micronEvidence.filingUrl}>SEC Form 10-Q</a>
    </article>
  </section>
}
