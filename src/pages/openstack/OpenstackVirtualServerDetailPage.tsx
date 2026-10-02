import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Tabs } from '@innogrid/ui'
import OpenstackServerDetailSheet from '../../features/openstack-virtual-server/components/OpenstackServerDetailSheet'
import OpenstackServerUnavailable from '../../features/openstack-virtual-server/components/OpenstackServerUnavailable'
import { renderDetailTabContent } from '../../features/openstack-virtual-server/components/tabs/renderDetailTabContent'
import { selectDetailPanelData } from '../../features/openstack-virtual-server/model/detailPanelData'
import { DETAIL_PAGE_TABS } from '../../features/openstack-virtual-server/model/detailTabs'
import { DISABLED_TITLE_UNDEFINED } from '../../features/openstack-virtual-server/model/openstackServerPresentation'
import { fixtureOpenstackServerRepository } from '../../features/openstack-virtual-server/repository/fixtureOpenstackServerRepository'
import type { OpenstackServerRepository } from '../../features/openstack-virtual-server/repository/openstackServerRepository'
import ContentCard from '../../shared/components/ContentCard'

/** 데이터 공급 주입 지점(repository-contract C-7) — 목록 페이지와 같은 fixture를 쓴다. */
const repository: OpenstackServerRepository = fixtureOpenstackServerRepository

/**
 * Openstack 가상서버 상세 페이지 (Figma 608:195830, specs/028 US8·FR-055~058, 사용자 결정 B).
 * 툴바 편집·삭제·액션(비활성) → "상세 정보" 카드 → 탭 8개(상세 제외, 기본 볼륨).
 * Figma에 남아 있는 "상세 보기" 버튼은 오류 추정으로 그리지 않는다.
 * 미존재 ID는 안내 + 목록 링크(FR-057). URL 파라미터가 곧 선택이므로 탭 콘텐츠 key는 재마운트용이 아니다.
 */
export default function OpenstackVirtualServerDetailPage() {
  const { serverId = '' } = useParams()
  const data = useMemo(() => selectDetailPanelData(repository, serverId), [serverId])

  if (data === null) return <OpenstackServerUnavailable />

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
          편집
        </Button>
        <Button color="secondary" disabled title={DISABLED_TITLE_UNDEFINED}>
          삭제
        </Button>
        <Button color="secondary" variant="iconNext" disabled title={DISABLED_TITLE_UNDEFINED}>
          액션
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <OpenstackServerDetailSheet server={data.server} />
      </ContentCard>
      <Tabs
        labels={DETAIL_PAGE_TABS.map((tab) => tab.label)}
        components={DETAIL_PAGE_TABS.map((tab) => renderDetailTabContent(tab.id, data))}
      />
    </div>
  )
}
