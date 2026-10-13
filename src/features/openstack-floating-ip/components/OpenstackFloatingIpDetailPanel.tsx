import { Button, Tabs } from '@innogrid/ui'
import { LIST_PANEL_TABS } from '../model/detailTabs'
import type { OsFloatingIpScreenModel } from '../model/floatingIpScreenModel'
import FloatingIpDetailTab from './FloatingIpDetailTab'
import FloatingIpHistoryTab from './FloatingIpHistoryTab'

interface OpenstackFloatingIpDetailPanelProps {
  model: OsFloatingIpScreenModel
  onClickDetail: (floatingIpId: string) => void
}

/**
 * 행 선택 시 목록 아래 상세 영역 (Figma 611:25251 / 611:25903 — 탭 상세·행위 이력 + 우측 "상세 보기",
 * specs/032 ui-contract §2.3, plan D-2, research R-01).
 *
 * 선택 유동 IP가 바뀌어도 이 컴포넌트는 **재마운트하지 않는다** — 설치본 Tabs는 automatic 모드에서
 * 내부 인덱스가 0으로 시작해 value 제어로 탭을 유지할 수 없으므로 비제어 Tabs를 그대로 두고,
 * 탭 콘텐츠에만 key={floatingIpId}를 주어 이전 유동 IP의 상세 항목·이력·탭 내부 상태(검색어·정렬·페이지)가
 * 남지 않게 한다(FR-022). Tabs에는 우측 슬롯이 없어 "상세 보기"를 절대 배치로 얹는다(028~031 선례).
 */
export default function OpenstackFloatingIpDetailPanel({ model, onClickDetail }: OpenstackFloatingIpDetailPanelProps) {
  const floatingIpId = model.floatingIp.id
  const components = LIST_PANEL_TABS.map((tab) => {
    switch (tab.id) {
      case 'detail':
        return <FloatingIpDetailTab key={floatingIpId} items={model.detailItems} />
      case 'history':
        return <FloatingIpHistoryTab key={floatingIpId} histories={model.histories} />
    }
  })
  return (
    <div className="relative">
      <Tabs labels={LIST_PANEL_TABS.map((tab) => tab.label)} components={components} />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(floatingIpId)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
