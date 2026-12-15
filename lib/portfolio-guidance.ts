import { sectionHealth } from './pipeline-health'
import type { SectionStatus } from './types'

export function proposalIsCurrent(proposedAt: string | null | undefined, section: SectionStatus | undefined, now = Date.now()) {
  const observed = proposedAt ? Date.parse(proposedAt) : NaN
  const age = now - observed
  return sectionHealth(section, now).label === 'CURRENT'
    && Number.isFinite(age) && age >= 0 && age <= (section?.stale_after_hours ?? 28) * 3_600_000
}

export function portfolioHeatVerdict(score: number | null, current: boolean) {
  if (score == null || !Number.isFinite(score) || score < 0 || score > 100) {
    return { label: 'No valid heat data', permits: 'Risk guidance unavailable.', variant: 'grey' as const }
  }
  if (!current) return { label: `Last heat ${Math.round(score)} · review`, permits: 'Refresh portfolio data before using this guidance.', variant: 'amber' as const }
  if (score >= 80) return { label: `Heat ${Math.round(score)} · hot`, permits: 'Research / trim / hedge only. No new risk.', variant: 'red' as const }
  if (score >= 50) return { label: `Heat ${Math.round(score)} · warm`, permits: 'Selective adds. Size down and favour ready setups.', variant: 'amber' as const }
  return { label: `Heat ${Math.round(score)} · cool`, permits: 'Room to add, subject to current setup evidence.', variant: 'green' as const }
}
