import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import OpenstackSecurityGroupUnavailable from '../../features/openstack-security-group/components/OpenstackSecurityGroupUnavailable'
import SecurityGroupHistoryTab from '../../features/openstack-security-group/components/SecurityGroupHistoryTab'
import SecurityGroupRulesTab from '../../features/openstack-security-group/components/SecurityGroupRulesTab'
import { DETAIL_PAGE_TABS } from '../../features/openstack-security-group/model/detailTabs'
import { DISABLED_TITLE_UNDEFINED } from '../../features/openstack-security-group/model/openstackSecurityGroupPresentation'
import { selectSecurityGroupScreenModel } from '../../features/openstack-security-group/model/securityGroupScreenModel'
import { fixtureOpenstackSecurityGroupRepository } from '../../features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository'
import type { OpenstackSecurityGroupRepository } from '../../features/openstack-security-group/repository/openstackSecurityGroupRepository'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

/** 데이터 공급 주입 지점(repository-contract C-5) — 목록 페이지와 같은 fixture를 쓴다. */
const repository: OpenstackSecurityGroupRepository = fixtureOpenstackSecurityGroupRepository

/**
 * Openstack 보안 그룹 상세 페이지 (Figma 611:23962, specs/031 US5·FR-060~062, research R-02·R-13).
 * 툴바 삭제(비활성) → "상세 정보" 카드 → 탭 2개(보안 그룹 규칙·행위 이력, 하단 패널과 같은 컴포넌트).
 * Figma에 남아 있는 "상세 보기" 버튼은 오류 추정으로 그리지 않는다(SG-DIFF-006).
 * URL 파라미터가 곧 조회 키이므로 목록 상태 없이 직접 진입·새로고침이 가능하다. 미존재 ID는 안내 + 목록 링크.
 */
export default function OpenstackSecurityGroupDetailPage() {
  const { securityGroupId = '' } = useParams()
  const model = useMemo(() => selectSecurityGroupScreenModel(repository, securityGroupId), [securityGroupId])

  if (model === null) return <OpenstackSecurityGroupUnavailable />

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
          삭제
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={model.detailItems} />
      </ContentCard>
      <Tabs
        labels={DETAIL_PAGE_TABS.map((tab) => tab.label)}
        components={[
          <SecurityGroupRulesTab key={securityGroupId} rules={model.rules} />,
          <SecurityGroupHistoryTab key={securityGroupId} histories={model.histories} />,
        ]}
      />
    </div>
  )
}
