import BuyHoldWorkspace from '@/components/BuyHoldWorkspace'

import HomeMarketCheck from '@/components/HomeMarketCheck'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  return <BuyHoldWorkspace marketReference={<HomeMarketCheck />} />
}
