import { redirect } from 'next/navigation'

// The Action board is now part of the unified Funnel (grouped by lifecycle state).
export default function ActionPage() {
  redirect('/funnel')
}
