import { useState, type ReactNode } from 'react'
import { Button, Tabs } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { buildIpDetailItems } from '../model/ipDetailItems'
import type { IpAddressViewModel } from '../types/ipAddress'

const TAB_HISTORY = 2

interface IpAddressBottomPanelProps {
  /** 작업 대상 IP(행 본문 클릭으로 지정 — 체크박스 선택과 독립). 없으면 패널이 렌더되지 않는다(FR-013). */
  ipAddress: IpAddressViewModel
  onClickDetail: (ipAddress: IpAddressViewModel) => void
  /**
   * IP-ADDRESS-API-UI-DIFF-017: 행위 이력 탭 내용 — 페이지가 `useIpHistoriesQuery`+ActivityLogTable로 채운다(006 DIFF-018 renderIpTab 동형).
   * `active`가 true일 때만 조회하도록 구현한다(패널 렌더마다 조회 방지).
   */
  renderHistoryTab: (ipAddress: IpAddressViewModel, active: boolean) => ReactNode
}

/**
 * 작업 대상 행 지정 시 나타나는 하단 패널 (Figma 1:53713).
 * 상세 탭은 목록 응답 항목을 그대로 표시한다(추가 요청 없음). "IP 주소" 탭(자기 자신과 동명)은 대응 계약이 없어 빈 상태 유지(DIFF-017).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 절대 배치로 얹는다(005 결정).
 */
export default function IpAddressBottomPanel({ ipAddress, onClickDetail, renderHistoryTab }: IpAddressBottomPanelProps) {
  const [activeTab, setActiveTab] = useState(0)

  return (
    <div className="relative">
      <Tabs
        value={String(activeTab)}
        onValueChange={(index) => setActiveTab(index)}
        labels={['상세', 'IP 주소', '행위 이력']}
        components={[
          <KeyValueTable key="detail" items={buildIpDetailItems(ipAddress)} />,
          <EmptyTabContent key="ip" />,
          <div key="history">{renderHistoryTab(ipAddress, activeTab === TAB_HISTORY)}</div>,
        ]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(ipAddress)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
