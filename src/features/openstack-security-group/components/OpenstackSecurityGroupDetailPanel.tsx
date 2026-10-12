import { Button, Tabs } from '@innogrid/ui'
import { LIST_PANEL_TABS } from '../model/detailTabs'
import type { OsSecurityGroupScreenModel } from '../model/securityGroupScreenModel'
import SecurityGroupDetailTab from './SecurityGroupDetailTab'
import SecurityGroupHistoryTab from './SecurityGroupHistoryTab'
import SecurityGroupRulesTab from './SecurityGroupRulesTab'

interface OpenstackSecurityGroupDetailPanelProps {
  model: OsSecurityGroupScreenModel
  onClickDetail: (securityGroupId: string) => void
}

/**
 * 행 선택 시 목록 아래 상세 영역 (Figma 611:21873 / 611:22384 / 611:23143 — 탭 상세·보안 그룹 규칙·행위 이력 +
 * 우측 "상세 보기", specs/031 ui-contract §2.3, plan D-2, research R-01).
 *
 * 선택 보안 그룹이 바뀌어도 이 컴포넌트는 **재마운트하지 않는다** — 설치본 Tabs는 automatic 모드에서
 * 내부 인덱스가 0으로 시작해 value 제어로 탭을 유지할 수 없으므로 비제어 Tabs를 그대로 두고,
 * 탭 콘텐츠에만 key={securityGroupId}를 주어 이전 보안 그룹의 규칙·이력·탭 내부 상태(검색어·정렬·페이지)가
 * 남지 않게 한다(FR-022). Tabs에는 우측 슬롯이 없어 "상세 보기"를 절대 배치로 얹는다(028~030 선례).
 */
export default function OpenstackSecurityGroupDetailPanel({ model, onClickDetail }: OpenstackSecurityGroupDetailPanelProps) {
  const securityGroupId = model.group.id
  const components = LIST_PANEL_TABS.map((tab) => {
    switch (tab.id) {
      case 'detail':
        return <SecurityGroupDetailTab key={securityGroupId} items={model.detailItems} />
      case 'rules':
        return <SecurityGroupRulesTab key={securityGroupId} rules={model.rules} />
      case 'history':
        return <SecurityGroupHistoryTab key={securityGroupId} histories={model.histories} />
    }
  })
  return (
    <div className="relative">
      <Tabs labels={LIST_PANEL_TABS.map((tab) => tab.label)} components={components} />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(securityGroupId)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
