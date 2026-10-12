import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '@innogrid/ui'
import { renderImageStatus } from '../../features/openstack-image/components/renderImageStatus'
import OpenstackImageUnavailable from '../../features/openstack-image/components/OpenstackImageUnavailable'
import { selectImageScreenModel } from '../../features/openstack-image/model/imageScreenModel'
import { DISABLED_TITLE_UNDEFINED } from '../../features/openstack-image/model/openstackImagePresentation'
import { fixtureOpenstackImageRepository } from '../../features/openstack-image/repository/fixtureOpenstackImageRepository'
import type { OpenstackImageRepository } from '../../features/openstack-image/repository/openstackImageRepository'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

/** 데이터 공급 주입 지점(repository-contract C-5) — 목록 페이지와 같은 fixture를 쓴다. */
const repository: OpenstackImageRepository = fixtureOpenstackImageRepository

/**
 * Openstack 이미지 상세 페이지 (Figma 611:20395, specs/030 US3·FR-040~042, research R-13).
 * 툴바 편집·삭제·액션(비활성) → "상세 정보" 카드. 카드 아래에는 Figma대로 아무 영역도 없다(행위 이력·"상세 보기" 없음).
 * URL 파라미터가 곧 조회 키이므로 목록 상태 없이 직접 진입·새로고침이 가능하다. 미존재 ID는 안내 + 목록 링크.
 */
export default function OpenstackImageDetailPage() {
  const { imageId = '' } = useParams()
  const model = useMemo(() => selectImageScreenModel(repository, imageId, renderImageStatus), [imageId])

  if (model === null) return <OpenstackImageUnavailable />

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
        <KeyValueTable items={model.detailItems} />
      </ContentCard>
    </div>
  )
}
