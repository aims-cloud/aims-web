import { Button, Tabs } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import type { SubnetViewModel } from '../types/subnet'
import IpUsageIndicator from './IpUsageIndicator'

interface SubnetBottomPanelProps {
  /** 목록에서 선택된 서브넷. 선택이 없으면 패널 자체가 렌더되지 않는다(FR-013). */
  subnet: SubnetViewModel
  onClickDetail: (subnet: SubnetViewModel) => void
}

/**
 * 행 선택 시 나타나는 하단 패널 (Figma 1:52784).
 * 상세 탭만 내용이 정의되어 있고 IP 주소·행위 이력 탭은 빈 상태다(FR-014).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 기준
 * 우상단 절대 배치로 얹는다(005 R-5 결정).
 */
export default function SubnetBottomPanel({ subnet, onClickDetail }: SubnetBottomPanelProps) {
  const detailItems = [
    { label: '서브넷 (CIDR)', value: subnet.cidr },
    { label: '네트워크 구역', value: subnet.zoneName },
    { label: 'IP 주소 범위', value: subnet.ipRange },
    {
      label: 'IP 주소 이용',
      value: <IpUsageIndicator used={subnet.ipUsed} total={subnet.ipTotal} />,
    },
    { label: '기본 게이트웨이', value: subnet.gateway ?? '-' },
    { label: '설명', value: subnet.description ?? '-' },
    { label: '생성자', value: subnet.creator },
    { label: '생성 일시', value: subnet.createdAt },
    { label: '수정자', value: subnet.updater },
    { label: '수정 일시', value: subnet.updatedAt },
  ]

  return (
    <div className="relative">
      <Tabs
        labels={['상세', 'IP 주소', '행위 이력']}
        components={[
          <KeyValueTable key="detail" items={detailItems} />,
          <EmptyTabContent key="ip" />,
          <EmptyTabContent key="history" />,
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
