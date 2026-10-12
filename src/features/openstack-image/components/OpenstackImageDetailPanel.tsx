import { Button, Tabs } from '@innogrid/ui'
import { LIST_PANEL_TABS } from '../model/detailTabs'
import type { OsImageScreenModel } from '../model/imageScreenModel'
import ImageDetailTab from './ImageDetailTab'

interface OpenstackImageDetailPanelProps {
  model: OsImageScreenModel
  onClickDetail: (imageId: string) => void
}

/**
 * Row 선택 시 목록 아래 상세 영역 (Figma 611:20291 — 탭 "상세" 1개 + 우측 "상세 보기",
 * specs/030 ui-contract §2.3, plan D-2, research R-01). 행위 이력 탭은 Figma에 없어 두지 않는다(D-6).
 *
 * 선택 이미지가 바뀌어도 이 컴포넌트는 **재마운트하지 않는다** — 비제어 Tabs를 그대로 두고
 * 탭 콘텐츠에만 key={image.id}를 주어 이전 이미지의 내용이 남지 않게 한다(FR-022).
 * Tabs에는 우측 슬롯이 없어 "상세 보기"를 절대 배치로 얹는다(028·029 선례).
 */
export default function OpenstackImageDetailPanel({ model, onClickDetail }: OpenstackImageDetailPanelProps) {
  const imageId = model.image.id
  return (
    <div className="relative">
      <Tabs
        labels={LIST_PANEL_TABS.map((tab) => tab.label)}
        components={[<ImageDetailTab key={imageId} items={model.detailItems} />]}
      />
      <div className="absolute right-0 top-0">
        <Button color="tertiary" onClick={() => onClickDetail(imageId)}>
          상세 보기
        </Button>
      </div>
    </div>
  )
}
