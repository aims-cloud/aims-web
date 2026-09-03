import { Button, Tabs } from '@innogrid/ui'
import type { PricePolicy } from '../types/pricePolicy'
import PricePolicyDetailContent from './PricePolicyDetailContent'

interface PricePolicyBottomPanelProps {
  /** 목록에서 선택된 정책. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-007). */
  policy: PricePolicy
  onClickDetail: (policy: PricePolicy) => void
}

/**
 * Row 선택 시 나타나는 하단 패널 (Figma 10:104978 — 탭 '상세' 단일 + 우측 상세 보기).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 기준
 * 우상단 절대 배치로 얹는다(005 선례 — specs/014 research R-3).
 */
export default function PricePolicyBottomPanel({ policy, onClickDetail }: PricePolicyBottomPanelProps) {
  return (
    <div className="relative">
      <Tabs
        labels={['상세']}
        components={[<PricePolicyDetailContent key="detail" policy={policy} />]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(policy)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
