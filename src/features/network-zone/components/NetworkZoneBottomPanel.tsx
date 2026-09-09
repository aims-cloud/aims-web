import { useState } from 'react'
import { Button, Tabs } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import HistoryTable from '../../../shared/components/HistoryTable'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { zoneErrorMessage } from '../api/networkZoneQueries'
import { useZoneHistoriesQuery } from '../hooks/useNetworkZoneQueries'
import type { NetworkZoneViewModel } from '../types/networkZone'

interface NetworkZoneBottomPanelProps {
  /** 목록에서 선택된 구역. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-011). */
  zone: NetworkZoneViewModel
  onClickDetail: (zone: NetworkZoneViewModel) => void
}

const TAB_HISTORY = 3

/** 하단 패널 행위 이력 탭 — 탭 활성 시에만 조회(FR-035, DIFF-004·008) */
function HistoryPanelTab({ zoneId, active }: { zoneId: string; active: boolean }) {
  const query = useZoneHistoriesQuery(zoneId, active)
  return (
    <div className="grid h-[260px] pt-2">
      <HistoryTable
        histories={query.isError ? [] : (query.data ?? [])}
        isLoading={query.isPending}
        isError={query.isError}
        errorMessage={query.isError ? zoneErrorMessage(query.error, '행위 이력을 불러오지 못했습니다.') : undefined}
      />
    </div>
  )
}

/**
 * 행 선택 시 나타나는 하단 패널 (Figma 1:46544).
 * 상세 탭은 Figma 정의대로 2열 key-value, 서브넷·네트워크 인터페이스 탭은 빈 상태(spec Assumptions).
 * NETWORK-ZONE-API-UI-DIFF-008: 하단 패널은 Figma가 상세 탭만 정의하지만, 사용자 요구(2026-09-09)로
 *   행위 이력 탭은 상세 화면과 같은 임시 표(DIFF-004)를 표시한다. 서브넷·인터페이스 탭은 확장하지 않는다.
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 기준 우상단 절대 배치로 얹는다(research.md R-5).
 */
export default function NetworkZoneBottomPanel({ zone, onClickDetail }: NetworkZoneBottomPanelProps) {
  const [activeTab, setActiveTab] = useState(0)

  const detailItems = [
    { label: '이름', value: zone.name },
    { label: '설명', value: zone.description ?? '-' },
    { label: '생성자', value: zone.creator || '-' },
    { label: '생성 일시', value: zone.createdAt || '-' },
    { label: '수정자', value: zone.updater || '-' },
    { label: '수정 일시', value: zone.updatedAt || '-' },
  ]

  return (
    <div className="relative">
      <Tabs
        value={String(activeTab)}
        onValueChange={(index) => setActiveTab(index)}
        labels={['상세', '서브넷', '네트워크 인터페이스', '행위 이력']}
        components={[
          <KeyValueTable key="detail" items={detailItems} />,
          <EmptyTabContent key="subnet" />,
          <EmptyTabContent key="interface" />,
          <HistoryPanelTab key="history" zoneId={zone.id} active={activeTab === TAB_HISTORY} />,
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
