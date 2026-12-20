export function nonNegative(raw: string): number | null {
  if (!raw.trim()) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function allocation(values: string[], newCash: string) {
  const buckets = values.map(nonNegative)
  const cash = newCash.trim() ? nonNegative(newCash) : 0
  if (cash === null || buckets.length !== 3 || buckets.some(v => v === null)) return null
  const [a, b, c] = buckets as number[]
  const total = a + b + c + cash
  if (!Number.isFinite(total) || !total) return null
  return [a + cash, b, c].map(value => ({ value, share: value / total, gap: total / 3 - value }))
}

export function scenarioReturn(input: {
  price: string; eps: string; growth: string; multiple: string; years: string
  quoteDate: string; evidence: string; quoteSource: string
}, today: Date = new Date()): number | null {
  const {price, eps, multiple, years} = input
  const [p,e,m,y] = [price,eps,multiple,years].map(nonNegative)
  const g = Number(input.growth)
  if (!p || !e || !m || !y || !Number.isInteger(y) || y > 20 || !input.growth.trim() ||
      !Number.isFinite(g) || g <= -100 || !input.evidence.trim() || !input.quoteSource.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(input.quoteDate)) return null
  const date = new Date(input.quoteDate)
  if (!Number.isFinite(+date) || date.toISOString().slice(0,10) !== input.quoteDate) return null
  const days = Math.floor((+today - +date) / 86400000)
  if (days < 0 || days > 3) return null
  const r = Math.pow(e * Math.pow(1 + g / 100, y) * m / p, 1 / y) - 1
  return Number.isFinite(r) ? r : null
}

export function consolidateResearchLists(lists: string[]) {
  const symbols = new Map<string, number[]>()
  lists.forEach((list, source) => {
    list.split(/[\s,;]+/).slice(0, 500).forEach(raw => {
      const key = raw.trim().toUpperCase()
      // Require an explicit venue, listing or instrument namespace before matching.
      if (!/^[A-Z0-9_-]{1,16}:[A-Z0-9.\/_-]{1,25}$/.test(key)) return
      const seen = symbols.get(key) ?? []
      if (!seen.includes(source)) symbols.set(key, [...seen, source])
    })
  })
  return Array.from(symbols, ([key,sources]) => ({ key,sources })).sort((a,b)=>a.key.localeCompare(b.key))
}

export const allocationCurrencies = ['AUD', 'USD', 'GBP', 'EUR'] as const
export type AllocationCurrency = typeof allocationCurrencies[number]
export type AllocationBaseline = {
  version: 1
  currency: AllocationCurrency
  asOf: string
  values: [string, string, string]
}

export function localCalendarDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0')).join('-')
}

export function parseAllocationBaseline(input: unknown, today = localCalendarDate(new Date())): AllocationBaseline | null {
  if (!input || typeof input !== 'object') return null
  const { version, asOf, currency, values } = input as Partial<AllocationBaseline>
  if (version !== 1 || typeof currency !== 'string' ||
      !allocationCurrencies.includes(currency) || typeof asOf !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(asOf) || asOf > today) return null
  const date = new Date(asOf)
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== asOf) return null
  if (!Array.isArray(values) || values.length !== 3 ||
      values.some(v => typeof v !== 'string' || v.length > 24 || !/^\d+(?:\.\d{1,2})?$/.test(v)) ||
      !allocation(values, '')) return null
  return { version: 1, asOf, currency, values }
}
