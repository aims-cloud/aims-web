import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import FlavorHistoryTab from '../../features/openstack-flavor/components/FlavorHistoryTab'
import OpenstackFlavorUnavailable from '../../features/openstack-flavor/components/OpenstackFlavorUnavailable'
import { DETAIL_PAGE_TABS } from '../../features/openstack-flavor/model/detailTabs'
import { selectFlavorScreenModel } from '../../features/openstack-flavor/model/flavorScreenModel'
import { DISABLED_TITLE_UNDEFINED } from '../../features/openstack-flavor/model/openstackFlavorPresentation'
import { fixtureOpenstackFlavorRepository } from '../../features/openstack-flavor/repository/fixtureOpenstackFlavorRepository'
import type { OpenstackFlavorRepository } from '../../features/openstack-flavor/repository/openstackFlavorRepository'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

/** 데이터 공급 주입 지점(repository-contract C-5) — 목록 페이지와 같은 fixture를 쓴다. */
const repository: OpenstackFlavorRepository = fixtureOpenstackFlavorRepository

/**
 * Openstack 사양 상세 페이지 (Figma 609:14313, specs/029 US4·FR-050~052, research R-13).
 * 툴바 삭제·액션(비활성) → "상세 정보" 카드 → 행위 이력 탭 1개.
 * Figma에 남아 있는 "상세 보기" 버튼은 오류 추정으로 그리지 않는다(DIFF-004).
 * URL 파라미터가 곧 조회 키이므로 목록 상태 없이 직접 진입·새로고침이 가능하다. 미존재 ID는 안내 + 목록 링크.
 */
export default function OpenstackFlavorDetailPage() {
  const { flavorId = '' } = useParams()
  const model = useMemo(() => selectFlavorScreenModel(repository, flavorId), [flavorId])

  if (model === null) return <OpenstackFlavorUnavailable />

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
          삭제
        </Button>
        <Button color="secondary" variant="iconNext" disabled title={DISABLED_TITLE_UNDEFINED}>
          액션
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={model.detailItems} />
      </ContentCard>
      <Tabs
        labels={DETAIL_PAGE_TABS.map((tab) => tab.label)}
        components={[<FlavorHistoryTab key={flavorId} histories={model.histories} />]}
      />
    </div>
  )
}
