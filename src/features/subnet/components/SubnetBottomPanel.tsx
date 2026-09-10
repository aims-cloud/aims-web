import { useState, type ReactNode } from 'react'
import { Button, Tabs } from '@innogrid/ui'
import HistoryTable from '../../../shared/components/HistoryTable'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { subnetErrorMessage } from '../api/subnetQueries'
import { useSubnetHistoriesQuery } from '../hooks/useSubnetQueries'
import type { SubnetViewModel } from '../types/subnet'
import IpUsageIndicator from './IpUsageIndicator'

const TAB_IP = 1
const TAB_HISTORY = 2

interface SubnetBottomPanelProps {
  /** 목록에서 선택된 서브넷. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-013). */
  subnet: SubnetViewModel
  onClickDetail: (subnet: SubnetViewModel) => void
  /**
   * SUBNET-API-UI-DIFF-018(Clarify Q2=A): IP 주소 탭 내용. IP 도메인은 features/ip-address(007)가 소유하므로
   * features/subnet이 직접 import하지 않고 pages/network/SubnetPage.tsx가 007 훅·컴포넌트로 채운다(feature 간 import 금지).
   * `active`가 true일 때만 조회하도록 구현한다.
   */
  renderIpTab: (subnet: SubnetViewModel, active: boolean) => ReactNode
}

/** SUBNET-API-UI-DIFF-017: 하단 패널 행위 이력 탭 — 탭 활성 시에만 조회, 공용 HistoryTable */
function HistoryPanelTab({ subnetId, active }: { subnetId: string; active: boolean }) {
  const query = useSubnetHistoriesQuery(subnetId, active)
  return (
    <div className="grid h-[260px] pt-2">
      <HistoryTable
        histories={query.isError ? [] : (query.data ?? [])}
        isLoading={query.isPending}
        isError={query.isError}
        errorMessage={query.isError ? subnetErrorMessage(query.error, '행위 이력을 불러오지 못했습니다.') : undefined}
      />
    </div>
  )
}

/**
 * 행 선택 시 나타나는 하단 패널 (Figma 1:52784).
 * SUBNET-API-UI-DIFF-008: 상세 탭은 목록 응답 항목을 그대로 표시한다(추가 요청 없음, 생성자·수정자는 서버 값).
 * IP 주소·행위 이력 탭은 Clarify 2026-09-09 Q2=A로 데이터를 표시한다(탭을 열 때만 조회).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 기준 우상단 절대 배치로 얹는다(005 R-5 결정).
 */
export default function SubnetBottomPanel({ subnet, onClickDetail, renderIpTab }: SubnetBottomPanelProps) {
  const [activeTab, setActiveTab] = useState(0)

  const detailItems = [
    { label: '서브넷 (CIDR)', value: subnet.cidr },
    { label: '네트워크 구역', value: subnet.zoneName || '-' },
    { label: 'IP 주소 범위', value: subnet.ipRange || '-' },
    {
      label: 'IP 주소 이용',
      value: <IpUsageIndicator used={subnet.ipUsed} total={subnet.ipTotal} usagePercent={subnet.usagePercent} />,
    },
    { label: '기본 게이트웨이', value: subnet.gateway ?? '-' },
    { label: '설명', value: subnet.description ?? '-' },
    { label: '생성자', value: subnet.creator || '-' },
    { label: '생성 일시', value: subnet.createdAt || '-' },
    { label: '수정자', value: subnet.updater || '-' },
    { label: '수정 일시', value: subnet.updatedAt || '-' },
  ]

  return (
    <div className="relative">
      <Tabs
        value={String(activeTab)}
        onValueChange={(index) => setActiveTab(index)}
        labels={['상세', 'IP 주소', '행위 이력']}
        components={[
          <KeyValueTable key="detail" items={detailItems} />,
          <div key="ip">{renderIpTab(subnet, activeTab === TAB_IP)}</div>,
          <HistoryPanelTab key="history" subnetId={subnet.id} active={activeTab === TAB_HISTORY} />,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(subnet)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
