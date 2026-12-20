'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { scenarioReturn, consolidateResearchLists } from '@/lib/buy-hold'
import { makeResearchBackup, maxResearchBackupBytes, parseResearchBackup } from '@/lib/research-backup'
import type { MicronScenarioSeed } from '@/lib/home-market-check'
import AllocationWorkspace from '@/components/AllocationWorkspace'

const sourceNames = ['IA13','Jordi Visser','Real Vision']
const base = {symbol:'', price:'', eps:'', growth:'', multiple:'', years:'5', quoteDate:'', quoteSource:'', evidence:'', catalyst:'', risk:''}
const fields: [keyof typeof base,string,string?][] = [
  ['symbol','Ticker and listing'], ['price','Price per share','number'],
  ['quoteDate','Quote observation date','date'], ['quoteSource','Quote source and session'],
  ['eps','Trailing EPS, same currency','number'], ['growth','Annual EPS growth assumption (%)','number'],
  ['multiple','Exit P/E assumption','number'], ['years','Years (1–20)','number'],
  ['evidence','Fundamentals source and as-of date'], ['catalyst','What needs to go right / catalyst'],
  ['risk','What could break the thesis'],
]
const input = 'w-full border border-border rounded-sm px-3 py-2 bg-surface text-ink'
const panel = 'rounded-lg border border-border bg-surface p-5'

export default function BuyHoldWorkspace({ marketReference, micronSeed }: { marketReference?: ReactNode; micronSeed?: MicronScenarioSeed | null }) {
  const [rows,setRows] = useState([{...base},{...base}])
  const [sources,setSources] = useState(['','',''])
  const [backupStatus, setBackupStatus] = useState('')
  const [pendingRestore, setPendingRestore] = useState<string[] | null>(null)
  function downloadSourceLists() {
    try {
      const payload = makeResearchBackup(sources)
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'}))
      const link = document.createElement('a')
      link.href = url
      link.download = 'moneytrail-private-research-lists.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setBackupStatus('Download requested. Keep the JSON private.')
    } catch {
      setBackupStatus('Not saved. Each entry must be a verified VENUE:INSTRUMENT identifier. Remove bare tickers, notes, or oversized lists.')
    }
  }
  async function previewSourceRestore(file: File) {
    setPendingRestore(null)
    if (file.size > maxResearchBackupBytes) { setBackupStatus('Backup exceeds the size limit. Current lists unchanged.'); return }
    try {
      const lists = parseResearchBackup(await file.text())
      setPendingRestore(lists)
      setBackupStatus('Backup validated. Confirm before replacing the current lists.')
    } catch {
      setBackupStatus('Invalid MoneyTrail source-list backup. Current lists unchanged.')
    }
  }

  const universe = consolidateResearchLists(sources)
  return <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
    <header className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-widest text-ink-3">MoneyTrail · Buy &amp; hold</p>
      <h1 className="text-3xl sm:text-4xl font-semibold text-ink">Portfolio research</h1>
      <p className="text-sm text-ink-3">Check your allocation first. Then compare what today’s price asks you to believe about a business.</p>
    </header>

    <AllocationWorkspace />

    <section className={panel} aria-labelledby="coverage">
      <h2 id="coverage" className="text-xl font-semibold mb-3">Source portfolios</h2>
      <div className="grid gap-4 sm:grid-cols-3 text-sm">
        <div><h3 className="font-semibold">InvestAnswers · IA13</h3><p>Partial records. Chart tags are research leads, not confirmation of current holdings or weights.</p></div>
        <div><h3 className="font-semibold">Jordi Visser</h3><p>Dated personal disclosures are separate from 22V model books. Current holdings and weights are unverified.</p></div>
        <div><h3 className="font-semibold">Real Vision</h3><p>Model book identity, as-of date and open/closed status need confirmation.</p></div>
      </div>
      <p className="text-xs text-ink-3 mt-4">Compare source lists here without uploading them. Enter verified listing identifiers like NASDAQ:MU. Untagged tickers are not matched; exact matches show source overlap only, never implied weights or confirmed holdings.</p>
      <div className="grid gap-3 mt-3 sm:grid-cols-3">
        {sourceNames.map((source,i)=><label className="text-sm" key={source}>{source} research list<textarea className={input} maxLength={8000} value={sources[i]} onChange={e=>setSources(current=>current.map((v,j)=>i===j?e.target.value:v))}/></label>)}
      </div>
      <div className="flex flex-wrap gap-3 items-center mt-4 text-sm">
        <button type="button" className="underline" onClick={downloadSourceLists}>Download private source lists</button>
        <label>Restore private source lists <input type="file" accept=".json,application/json" onChange={e=>{
          const file=e.currentTarget.files?.[0]
          e.currentTarget.value=''
          if(file) void previewSourceRestore(file)
        }}/></label>
      </div>
      <p className="mt-2 text-xs text-ink-3">The download contains identifiers only. This page does not upload or save the file to your account.</p>
      {pendingRestore && <div className="mt-2 text-sm">
        <p>{sourceNames.map((name,i)=>name+': '+(pendingRestore[i] ? pendingRestore[i].split('\n').length : 0)).join(' · ')}</p>
        <button type="button" className="underline mr-3" onClick={()=>{
          setSources(pendingRestore);setPendingRestore(null);setBackupStatus('Source lists restored in this tab.')
        }}>Replace source lists</button>
        <button type="button" className="underline" onClick={()=>{setPendingRestore(null);setBackupStatus('Restore cancelled.')}}>Cancel</button>
      </div>}
      {backupStatus && <p role="status" className="mt-2 text-sm">{backupStatus}</p>}
      {sources.some(v=>v.trim()) && <div className="space-y-2 mt-4">
        <p role="status" className="text-sm font-semibold">{universe.length} verified-format identifiers entered</p>
        <ul className="max-h-56 overflow-auto divide-y divide-border">
          {universe.map(({key,sources:matches})=><li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>{key} · {matches.map(i=>sourceNames[i]).join(', ')}</span>
            <span className="space-x-3">{rows.map((_,i)=><button key={i} type="button" className="underline" onClick={()=>setRows(current=>current.map((r,j)=>i===j?{...base,symbol:key}:r))}>Set candidate {i+1}</button>)}</span>
          </li>)}
        </ul>
      </div>}
    </section>

    {marketReference}

    <section className={panel} aria-labelledby="entry">
      <h2 id="entry" className="text-xl font-semibold">Entry comparison</h2>
      <p className="text-sm text-ink-3 mb-4">Compare profitable stocks with your own documented assumptions. EPS growth and the exit multiple drive the result. It excludes dividends, fees, tax and FX. No automatic rankings or buy signals.</p>
      {micronSeed && <div className="mb-4 rounded border border-border p-3">
        <p className="text-sm font-semibold">Micron inputs available · {micronSeed.quoteDate} · USD</p>
        <p className="text-xs text-ink-3 mb-2">Load the quote and filing reference only. You still supply same-currency EPS, assumptions and risks.</p>
        <div className="flex flex-wrap gap-3">
          {rows.map((row, i) => <button key={i} type="button" disabled={Object.entries(row).some(([key,value]) => key !== 'years' && value.trim())} title="Loads only into an empty candidate" className="text-sm underline disabled:opacity-50" onClick={() => setRows(current => current.map((r,j) => i === j ? {...base, ...micronSeed} : r))}>Load into candidate {i+1}</button>)}
        </div>
      </div>}
      <div className="grid gap-4 lg:grid-cols-2">
      {rows.map((row,i)=>{
        const result = row.symbol.trim() && row.catalyst.trim() && row.risk.trim() ? scenarioReturn(row) : null
        return <fieldset key={i} className="border border-border rounded-md p-4 min-w-0">
          <legend className="px-1 font-semibold">Candidate {i+1}</legend>
          <button className="text-xs underline mb-2" type="button" onClick={() => setRows(current => current.map((r,j) => i === j ? {...base} : r))}>Clear candidate {i+1}</button>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(([key,label,type])=><label className="block text-sm" key={key}>{label}<input className={input} type={type??'text'} step={type==='number'?'any':undefined} value={row[key]} onChange={e=>setRows(current=>current.map((r,j)=>j===i?{...r,[key]:e.target.value}:r))}/></label>)}
          </div>
          <p aria-live="polite" className="text-sm mt-4 font-semibold">{result===null?'Not comparable yet: verify a recent quote and complete the assumptions, catalyst and risk.':`Illustrative annualized price return: ${(result*100).toFixed(1)}%`}</p>
          <p className="text-xs text-ink-3 mt-1">Manual inputs only. Quotes older than three calendar days or dated in the future are not used. Verify the listing and latest completed market session before relying on a result.</p>
        </fieldset>
      })}
      </div>
    </section>
    <p className="text-sm text-ink-3">Historical tools: <Link className="underline" href="/funnel">Legacy ideas board</Link> · <Link className="underline" href="/portfolio">Previous portfolio view</Link></p>
  </div>
}
