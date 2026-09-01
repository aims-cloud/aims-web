import { Button, Tabs } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import type { NetworkZoneViewModel } from '../types/networkZone'

interface NetworkZoneBottomPanelProps {
  /** 목록에서 선택된 구역. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-011). */
  zone: NetworkZoneViewModel
  onClickDetail: (zone: NetworkZoneViewModel) => void
}

/**
 * 행 선택 시 나타나는 하단 패널 (Figma 1:46544).
 * 상세 탭만 내용이 정의되어 있고 나머지 탭은 빈 상태를 표시한다(spec Assumptions).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 기준
 * 우상단 절대 배치로 얹는다(research.md R-5).
 */
export default function NetworkZoneBottomPanel({ zone, onClickDetail }: NetworkZoneBottomPanelProps) {
  const detailItems = [
    { label: '이름', value: zone.name },
    { label: '설명', value: zone.description ?? '-' },
    { label: '생성자', value: zone.creator },
    { label: '생성 일시', value: zone.createdAt },
    { label: '수정자', value: zone.updater },
    { label: '수정 일시', value: zone.updatedAt },
  ]

  return (
    <div className="relative">
      <Tabs
        labels={['상세', '서브넷', '네트워크 인터페이스', '행위 이력']}
        components={[
          <KeyValueTable key="detail" items={detailItems} />,
          <EmptyTabContent key="subnet" />,
          <EmptyTabContent key="interface" />,
          <EmptyTabContent key="history" />,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(zone)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
