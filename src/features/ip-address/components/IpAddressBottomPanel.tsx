import { Button, Tabs } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { buildIpDetailItems } from '../model/ipDetailItems'
import type { IpAddressViewModel } from '../types/ipAddress'

interface IpAddressBottomPanelProps {
  /** 작업 대상 IP(행 본문 클릭으로 지정). 없으면 패널이 렌더되지 않는다(FR-013). */
  ipAddress: IpAddressViewModel
  onClickDetail: (ipAddress: IpAddressViewModel) => void
}

/**
 * 작업 대상 행 지정 시 나타나는 하단 패널 (Figma 1:53713).
 * 상세 탭만 내용이 정의되어 있고 IP 주소·행위 이력 탭은 빈 상태다(FR-013).
 * Tabs에는 탭바 우측 슬롯이 없어 "상세 보기" 버튼을 래퍼 절대 배치로 얹는다(005 결정).
 */
export default function IpAddressBottomPanel({
  ipAddress,
  onClickDetail,
}: IpAddressBottomPanelProps) {
  return (
    <div className="relative">
      <Tabs
        labels={['상세', 'IP 주소', '행위 이력']}
        components={[
          <KeyValueTable key="detail" items={buildIpDetailItems(ipAddress)} />,
          <EmptyTabContent key="ip" />,
          <EmptyTabContent key="history" />,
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
