'use client'

import { useEffect, useState } from 'react'
import { allocation, allocationCurrencies, localCalendarDate, parseAllocationBaseline, type AllocationBaseline, type AllocationCurrency } from '@/lib/buy-hold'
import { createClient } from '@/lib/supabase-client'

type BucketValues = AllocationBaseline['values']
const labels = ['Cash', 'Bitcoin', 'AI stocks']
const input = 'w-full border border-border rounded-sm px-3 py-2 bg-surface text-ink'
const button = 'rounded border border-border px-3 py-2 text-sm font-medium hover:bg-surface-dim disabled:opacity-50'

async function accountStorageKey() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null
  const { data: { user }, error } = await createClient().auth.getUser()
  return !error && user ? `moneytrail.allocation.v1.${user.id}` : null
}

export default function AllocationWorkspace() {
  const [values, setValues] = useState<BucketValues>(['', '', ''])
  const [newCash, setNewCash] = useState('')
  const [currency, setCurrency] = useState<AllocationCurrency>('AUD')
  const [asOf, setAsOf] = useState('')
  const [today, setToday] = useState('')
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const current = allocation(values, '')
  const projected = newCash.trim() ? allocation(values, newCash) : null
  const baseline = parseAllocationBaseline({ version: 1, currency, asOf, values }, today)
  const format = new Intl.NumberFormat('en-AU', { style: 'currency', currency, maximumFractionDigits: 2 })

  useEffect(() => { setToday(localCalendarDate(new Date())) }, [])

  async function access(action: 'save' | 'load' | 'clear') {
    setPending(true)
    setMessage('')
    try {
      const key = await accountStorageKey()
      if (!key) { setMessage('Sign in to use the saved baseline. The calculator works without saving.'); return }
      if (action === 'clear') {
        localStorage.removeItem(key)
        setSaved(false)
        setMessage('Saved baseline removed from this browser. The current inputs are unchanged.')
        return
      }
      if (action === 'save') {
        if (!baseline) return
        localStorage.setItem(key, JSON.stringify(baseline))
        setSaved(true)
        setMessage('Baseline saved in this browser. New cash is not saved.')
        return
      }
      const raw = localStorage.getItem(key)
      if (!raw) { setMessage('No saved baseline for this account in this browser.'); return }
      const restored = parseAllocationBaseline(JSON.parse(raw))
      if (!restored) { setMessage('Saved baseline is invalid. Clear it and enter a new one.'); return }
      setValues(restored.values)
      setCurrency(restored.currency)
      setAsOf(restored.asOf)
      setNewCash('')
      setSaved(true)
      setMessage(`Loaded manual balances as of ${restored.asOf}. Confirm they still apply before using them.`)
    } catch {
      setMessage('Browser storage is unavailable or the saved file is invalid. Inputs have not been changed.')
    } finally {
      setPending(false)
    }
  }

  function edit(update: () => void) { update(); if (saved) setMessage('Manual inputs changed. Save again to replace the browser baseline.') }

  return <section className="rounded-lg border border-border bg-surface p-5 space-y-4" aria-labelledby="allocation">
    <div>
      <h2 id="allocation" className="text-xl font-semibold">Am I on target?</h2>
      <p className="text-sm text-ink-3">Your target is one third each. Enter your own market values in one currency; enter zero only for a genuinely empty bucket. These are not live broker balances.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">Currency<select className={input} value={currency} onChange={e => edit(() => setCurrency(e.target.value as AllocationCurrency))}>{allocationCurrencies.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="text-sm">Balances as of <input className={input} type="date" value={asOf} max={today || undefined} onChange={e => edit(() => setAsOf(e.target.value))}/></label>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      {labels.map((label, i) => <div key={label} className="rounded border border-border p-3 space-y-2">
        <label className="block text-sm font-semibold">{label} <span className="font-normal text-ink-3">· ⅓ target</span>
          <input className={input} type="number" min="0" step="0.01" inputMode="decimal" value={values[i]} onChange={e => {
            const val = e.target.value
            edit(() => setValues(previous => previous.map((v, j) => i === j ? val : v) as BucketValues))
          }}/>
        </label>
        {current && <p className="text-sm"><strong>{(100 * current[i].share).toFixed(1)}%</strong> before adding cash<br/><span className="text-ink-3">{Math.abs(current[i].gap) < .005 ? 'On target' : `${format.format(Math.abs(current[i].gap))} ${current[i].gap > 0 ? 'below' : 'above'} target`}</span></p>}
        {projected && <p className="text-sm"><strong>{(100 * projected[i].share).toFixed(1)}%</strong> after adding cash<br/><span className="text-ink-3">{Math.abs(projected[i].gap) < .005 ? 'On target' : `${format.format(Math.abs(projected[i].gap))} ${projected[i].gap > 0 ? 'below' : 'above'} target`}</span></p>}
      </div>)}
    </div>
    <label className="block text-sm max-w-xs">New cash to model, optional<input className={input} type="number" min="0" step="0.01" inputMode="decimal" value={newCash} onChange={e => setNewCash(e.target.value)}/></label>
    <p aria-live="polite" className="text-sm text-ink-3">{!current ? 'Enter all three values with a positive total to see your allocation gaps.' : newCash.trim() && !projected ? 'Enter a valid non-negative cash amount.' : 'Gaps show allocation only, not suggested trades.'}</p>
    <div className="border-t border-border pt-3 space-y-2">
      <p className="text-xs text-ink-3">Optional: save a dated baseline on this browser, not the server. It won’t sync to other devices. Don’t save it on a shared device.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!baseline || pending} onClick={() => void access('save')}>Save baseline on this device</button>
        <button type="button" className={button} disabled={pending} onClick={() => void access('load')}>Load saved baseline</button>
        <button type="button" className={button} disabled={pending} onClick={() => void access('clear')}>Clear saved baseline</button>
      </div>
      <p role="status" className="text-xs text-ink-3">{message}</p>
    </div>
  </section>
}
