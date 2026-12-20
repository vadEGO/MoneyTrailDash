const keys = ['ia13', 'jordi-visser', 'real-vision'] as const
export const maxResearchBackupBytes = 48_000
const identifier = /^[A-Z0-9_-]{1,16}:[A-Z0-9][A-Z0-9.\/_-]{0,24}$/
export function makeResearchBackup(lists: string[]) {
  if (lists.length !== keys.length) throw new Error('Expected three source lists.')
  const sources = Object.fromEntries(keys.map((key, i) => {
    if (lists[i].length > 8000) throw new Error('A source list is too long.')
    const entries = lists[i].trim().split(/[\s,;]+/).filter(Boolean).map(s => s.toUpperCase())
    if (entries.length > 500 || entries.some(s => !identifier.test(s))) {
      throw new Error('Use exact VENUE:INSTRUMENT identifiers only. Remove bare tickers or notes before saving.')
    }
    return [key, Array.from(new Set(entries)).sort()]
  }))
  return { format: 'moneytrail-research-identifiers-v1', sources }
}
export function parseResearchBackup(raw: string): string[] {
  if (new TextEncoder().encode(raw).length > maxResearchBackupBytes) throw new Error('Backup exceeds the size limit.')
  const parsed = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Object.keys(parsed).length !== 2 ||
      parsed.format !== 'moneytrail-research-identifiers-v1' ||
      !parsed.sources || Array.isArray(parsed.sources) || typeof parsed.sources !== 'object' ||
      Object.keys(parsed.sources).length !== keys.length) throw new Error('Not a MoneyTrail source-list backup.')
  const lists = keys.map(key => {
    const entries = parsed.sources[key]
    if (!Array.isArray(entries) || entries.length > 500 || entries.some(s => typeof s !== 'string' || !identifier.test(s))) {
      throw new Error('Backup contains invalid identifiers.')
    }
    return entries.join('\n')
  })
  const validated = makeResearchBackup(lists)
  return keys.map(key => validated.sources[key].join('\n'))
}
