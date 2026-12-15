import type { OpportunityAction } from '@/lib/types'
import { priceHealth } from '@/lib/price-feed'

export const DAILY_EVIDENCE_REVIEW_LIMIT = 20

export const KNOWN_IDEA_STATES = new Set([
  'ready', 'wait_for_entry', 'chasing_risk', 'holding', 'exit_trim', 'exiting', 'research', 'invalidated',
])

export function classifyIdea(row: OpportunityAction, now = Date.now()) {
  const reasons: string[] = []
  if (!KNOWN_IDEA_STATES.has(row.action_state?.toLowerCase())) reasons.push('Unknown lifecycle state')
  if (row.actionability_status !== 'actionable') {
    reasons.push(row.actionability_status === 'quarantined' ? 'Quarantined' : 'Action needs review')
  }
  const price = priceHealth(row, now)
  if (price !== 'fresh' || row.price_freshness_status !== 'fresh') {
    reasons.push(`Price ${price === 'fresh' ? row.price_freshness_status ?? 'status missing' : price}`)
  }
  const checks = [
    ['Evidence', row.evidence_freshness_status, row.evidence_last_confirmed_at, row.evidence_review_due_at],
    ['Levels', row.levels_freshness_status, row.levels_last_revalidated_at, row.levels_review_due_at],
    ['Review', row.review_freshness_status, row.review_last_checked_at, null],
  ] as const
  for (const [label, status, date, due] of checks) {
    if (status !== 'fresh') reasons.push(`${label} ${status ?? 'status missing'}`)
    const observed = date ? Date.parse(date) : NaN
    if (!Number.isFinite(observed) || observed > now) reasons.push(`${label} observation missing or invalid`)
    if (due && (!Number.isFinite(Date.parse(due)) || Date.parse(due) <= now)) reasons.push(`${label} revalidation overdue or invalid`)
  }
  const priceDue = row.price_review_due_at
  if (priceDue && (!Number.isFinite(Date.parse(priceDue)) || Date.parse(priceDue) <= now)) {
    reasons.push('Price revalidation overdue or invalid')
  }
  return { destination: reasons.length ? 'review' as const : 'current' as const, reasons }
}

export function needsEvidenceReview(row: OpportunityAction, now = Date.now()) {
  return classifyIdea(row, now).destination === 'review'
}

export function isCurrentIdea(row: OpportunityAction, now = Date.now()) {
  return classifyIdea(row, now).destination === 'current'
}

export function evidenceReviewPriority(row: OpportunityAction) {
  if (row.evidence_review_priority_score != null) return row.evidence_review_priority_score
  if (!needsEvidenceReview(row)) return 0

  const statePoints = row.action_state === 'ready'
    ? 25
    : ['exit_trim', 'invalidated'].includes(row.action_state)
      ? 15
      : ['wait_for_entry', 'chasing_risk'].includes(row.action_state)
        ? 10
        : 0
  const score = Number(row.total_score ?? 0)
  const convictionPoints = score >= 85 ? 20 : score >= 80 ? 15 : score >= 70 ? 10 : 5
  const sla = Math.max(1, Number(row.evidence_sla_days ?? 14))
  const overdueRatio = Math.max(0, Number(row.evidence_age_days ?? 0) - sla) / sla
  const freshnessPoints = row.evidence_freshness_status === 'missing'
    ? 25
    : overdueRatio >= 3
      ? 25
      : overdueRatio >= 2
        ? 20
        : overdueRatio >= 1
          ? 15
          : 10
  const confirmationPoints = Number(row.confirmed_by_count ?? 0) >= 2 ? 15 : 0
  const focusPoints = row.is_tracked ? 10 : row.is_watchlisted ? 5 : 0
  return Math.min(100, statePoints + convictionPoints + freshnessPoints + confirmationPoints + focusPoints)
}

function reviewKey(row: OpportunityAction) {
  return (row.normalized_symbol ?? row.symbol ?? row.id).toUpperCase()
}

function compareReviews(a: OpportunityAction, b: OpportunityAction) {
  return (
    evidenceReviewPriority(b) - evidenceReviewPriority(a)
    || Number(b.total_score ?? 0) - Number(a.total_score ?? 0)
    || Number(b.evidence_age_days ?? 0) - Number(a.evidence_age_days ?? 0)
  )
}

export function buildEvidenceReviewBatch(
  ideas: OpportunityAction[],
  limit = DAILY_EVIDENCE_REVIEW_LIMIT,
  now = Date.now(),
) {
  const reviewRows = ideas.filter(row => needsEvidenceReview(row, now)).sort(compareReviews)
  const grouped = new Map<string, OpportunityAction[]>()
  for (const row of reviewRows) {
    const key = reviewKey(row)
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key)!.push(row)
  }

  const uniqueReviews = Array.from(grouped.values())
    .map(rows => ({
      ...[...rows].sort(compareReviews)[0],
      evidence_duplicate_setup_count: rows.length,
    }))
    .sort(compareReviews)

  return {
    reviewRows,
    uniqueReviews,
    dailyBatch: uniqueReviews.slice(0, Math.max(0, limit)),
    duplicateRows: reviewRows.length - uniqueReviews.length,
  }
}
