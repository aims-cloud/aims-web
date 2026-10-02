import { Button, Tabs } from '@innogrid/ui'
import { LIST_PANEL_TABS } from '../model/detailTabs'
import type { OsDetailPanelData } from '../types/openstackServer'
import { renderDetailTabContent } from './tabs/renderDetailTabContent'

interface OpenstackServerDetailPanelProps {
  data: OsDetailPanelData
  onClickDetail: (serverId: string) => void
}

/**
 * Row 선택 시 목록 아래 상세 영역 (Figma 608:181339 — 탭 9개 + 우측 "상세 보기",
 * specs/028 ui-contract §2.3, plan D-2, research R-02).
 *
 * 이 컴포넌트는 선택 가상서버가 바뀌어도 **재마운트하지 않는다** — 설치본 Tabs는 automatic 모드에서
 * 내부 인덱스가 항상 0으로 시작해 value 제어로 탭을 유지할 수 없으므로, 비제어 Tabs를 그대로 두고
 * 탭 콘텐츠에만 key={server.id}를 주어 탭 내부 검색어·정렬·페이지만 초기화한다(FR-022).
 * Tabs에는 우측 슬롯이 없어 "상세 보기"를 절대 배치로 얹는다(014·022 선례).
 */
export default function OpenstackServerDetailPanel({ data, onClickDetail }: OpenstackServerDetailPanelProps) {
  const serverId = data.server.id
  return (
    <div className="relative">
      <Tabs
        labels={LIST_PANEL_TABS.map((tab) => tab.label)}
        components={LIST_PANEL_TABS.map((tab) => renderDetailTabContent(tab.id, data))}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(serverId)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
