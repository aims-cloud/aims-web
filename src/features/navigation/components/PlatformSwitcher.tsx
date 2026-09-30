import { DropdownMenu, type DropdownMenuData } from '@innogrid/ui'
import { useNavigate } from 'react-router-dom'
import appIcon from '../../../shared/assets/icons/gnb-app.svg'
import { usePlatform } from '../hooks/usePlatform'
import { PLATFORM_META, PLATFORM_ORDER } from '../model/platform'

/**
 * Header 좌측 앱 버튼 + 플랫폼 전환 패널.
 *
 * Figma: PuiZBVgfA7nUCKunjFessY 593:79754 (닫힘 591:78969 / 열림 591:78970 +
 * 패널 이미지 591:78971). 계약: specs/002-layout-redesign/contracts/platform-switch.md §1.
 *
 * 디자인 시스템 `DropdownMenu`를 쓴다(Constitution I, research R-015-5):
 * - `DDM-LAYOUT-TRIGGER`: 트리거는 호출부 UI를 그대로 버튼으로 쓴다(asChild).
 *   기존 앱 버튼 마크업이 radix 트리거가 되어 aria-haspopup·aria-expanded·
 *   Enter/Space/방향키 열기·Esc 닫기·포커스 관리를 얻는다.
 * - `DDM-LAYOUT-GROUP`: 그룹 제목 `플랫폼`.
 * - `DDM-LAYOUT-CHECKBOX` + `DDM-FEEDBACK-CHECKED`: 현재 플랫폼을 `checked`로
 *   표시한다(설치본 CSS `[data-state=checked]`: #06f 글자 + #f5f9ff 배경).
 *   설치본은 체크형 항목에 ItemIndicator를 렌더하지 않아 체크 표시가 없다 —
 *   Figma 이미지와 같다.
 * - `DDM-INTERACTION-OPEN`: 항목 선택·바깥 클릭·Esc·트리거 재클릭으로 닫힌다.
 *
 * Figma 패널은 래스터 이미지 1장이라 픽셀 규격을 읽을 수 없다. 패널 내부
 * 표현은 컴포넌트 기본값을 쓰고, 이미지에만 있는 플랫폼 컬러 아이콘은 벡터
 * 자산이 없어 넣지 않는다(SVG를 손으로 그리지 않음, research R-015-9-3).
 * 열림 상태의 앱 아이콘은 Figma에서 닫힘과 동일해 상태 표현을 만들지 않는다.
 *
 * 플랫폼 상태를 저장하지 않는다 — 선택은 곧 `entryPath`로의 경로 이동이며
 * 플랫폼은 경로에서 파생된다(FR-027, FR-028). 다른 플랫폼에서 돌아올 때
 * 직전 페이지를 복원하지 않는다(clarify 2026-09-30).
 *
 * 설치본 체크형 항목은 radix CheckboxItem으로 `onSelect`와 `onCheckedChange`를
 * 모두 전달하므로 중복 이동을 피해 `onCheckedChange`만 쓴다
 * (DropdownMenuContent-*.js 실측, research R-015-10).
 */
export default function PlatformSwitcher() {
  const { platform } = usePlatform()
  const navigate = useNavigate()

  const menus: DropdownMenuData[] = [
    {
      label: '플랫폼',
      groupItems: PLATFORM_ORDER.map((id) => {
        const meta = PLATFORM_META[id]
        return {
          label: meta.label,
          checked: id === platform.id,
          onCheckedChange: () => {
            // 현재 플랫폼 재선택은 이동 없음 — 패널만 닫힌다(FR-028).
            if (id !== platform.id) navigate(meta.entryPath)
          },
        }
      }),
    },
  ]

  return (
    <DropdownMenu menus={menus} side="bottom" align="start">
      {/*
        직접 구현 근거는 Header ACTION_ICONS와 동일하다(research R-008):
        `IconButton` union에 `app` 글리프가 없고 커스텀 SVG prop이 없다.
      */}
      <button
        type="button"
        aria-label="플랫폼 전환"
        className="flex size-[32px] cursor-pointer items-center justify-center"
      >
        <img src={appIcon} alt="" aria-hidden className="size-[32px]" />
      </button>
    </DropdownMenu>
  )
}
