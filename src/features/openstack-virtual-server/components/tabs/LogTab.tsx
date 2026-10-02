import EmptyTabContent from '../../../../shared/components/EmptyTabContent'
import { LOG_TAB_NOTICE } from '../../model/openstackServerPresentation'

/**
 * 로그 탭 — Figma 섹션 606:179064에 Row 클릭 프레임이 없다(specs/028 인벤토리, clarify).
 * 표 구조를 추측하지 않고 정의 미확정 안내만 표시한다(FR-050).
 */
export default function LogTab() {
  return <EmptyTabContent message={LOG_TAB_NOTICE} />
}
