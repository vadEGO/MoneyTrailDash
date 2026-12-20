import BuyHoldWorkspace from '@/components/BuyHoldWorkspace'

import HomeMarketCheck, { loadHomeMarketCheck } from '@/components/HomeMarketCheck'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const market = await loadHomeMarketCheck()
  return <BuyHoldWorkspace marketReference={<HomeMarketCheck snapshot={market} />} micronSeed={market.micronSeed} />
}
