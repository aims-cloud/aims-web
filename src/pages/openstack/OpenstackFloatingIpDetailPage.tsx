import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import FloatingIpHistoryTab from '../../features/openstack-floating-ip/components/FloatingIpHistoryTab'
import OpenstackFloatingIpUnavailable from '../../features/openstack-floating-ip/components/OpenstackFloatingIpUnavailable'
import { renderFloatingIpStatus } from '../../features/openstack-floating-ip/components/renderFloatingIpStatus'
import { DETAIL_PAGE_TABS } from '../../features/openstack-floating-ip/model/detailTabs'
import { selectFloatingIpScreenModel } from '../../features/openstack-floating-ip/model/floatingIpScreenModel'
import { DISABLED_TITLE_UNDEFINED } from '../../features/openstack-floating-ip/model/openstackFloatingIpPresentation'
import { fixtureOpenstackFloatingIpRepository } from '../../features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository'
import type { OpenstackFloatingIpRepository } from '../../features/openstack-floating-ip/repository/openstackFloatingIpRepository'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

/** 데이터 공급 주입 지점(repository-contract C-5) — 목록 페이지와 같은 fixture를 쓴다. */
const repository: OpenstackFloatingIpRepository = fixtureOpenstackFloatingIpRepository

/**
 * Openstack 유동 IP 상세 페이지 (Figma 611:26683 — 프레임명은 보안그룹이나 내용은 유동 IP, FIP-DIFF-009;
 * specs/032 US4·FR-050~052, research R-02·R-14).
 * 툴바 "액션"(비활성, 항목 없음) → "상세 정보" 카드(7항목, 설명 행 전폭) → 행위 이력 탭 1개(하단 패널과 같은 컴포넌트).
 * Figma에 남아 있는 "상세 보기" 버튼은 오류 추정으로 그리지 않는다(FIP-DIFF-008).
 * URL 파라미터(유동 IP ID, IP 주소 아님)가 곧 조회 키이므로 목록 상태 없이 직접 진입·새로고침이 가능하다. 미존재 ID는 안내 + 목록 링크.
 */
export default function OpenstackFloatingIpDetailPage() {
  const { floatingIpId = '' } = useParams()
  const model = useMemo(() => selectFloatingIpScreenModel(repository, floatingIpId, renderFloatingIpStatus), [floatingIpId])

  if (model === null) return <OpenstackFloatingIpUnavailable />

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" variant="iconNext" disabled title={DISABLED_TITLE_UNDEFINED}>
          액션
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={model.detailItems} fullWidthLastRow />
      </ContentCard>
      <Tabs
        labels={DETAIL_PAGE_TABS.map((tab) => tab.label)}
        components={[<FloatingIpHistoryTab key={floatingIpId} histories={model.histories} />]}
      />
    </div>
  )
}
