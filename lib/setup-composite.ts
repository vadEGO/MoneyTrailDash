import type { CompositeRow, OpportunityAction } from './types'

export function buildSetupCompositeIndex(rows: CompositeRow[]) {
  const index = new Map<string, CompositeRow | null>()
  for (const row of rows) {
    if (row.idea_id) index.set(row.idea_id, index.has(row.idea_id) ? null : row)
  }
  return index
}

// The composite view represents Real Vision idea IDs. A ticker is not an
// identity; opposite directions and even same-direction setups can coexist.
export function matchingSetupComposite(
  setup: OpportunityAction,
  index: Map<string, CompositeRow | null>,
) {
  const realVision = setup.source?.toLowerCase() === 'realvision'
  const candidates = new Set([setup.id, ...(realVision ? [setup.source_record_id] : [])].filter(Boolean))
  const present = Array.from(candidates).filter((key): key is string => typeof key === 'string' && index.has(key))
  if (present.length !== 1) return null
  const row = index.get(present[0])
  const symbol = (setup.normalized_symbol ?? setup.symbol)?.toUpperCase()
  const direction = setup.direction?.toLowerCase()
  if (!row || !symbol || !direction || row.symbol?.toUpperCase() !== symbol || row.direction?.toLowerCase() !== direction) return null
  return row
}
