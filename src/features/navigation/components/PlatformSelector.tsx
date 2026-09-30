import type { Platform } from '../hooks/usePlatform'

/**
 * Navigation 최상단 플랫폼 영역 (`LNB_연동 클라우드`).
 *
 * Figma: PuiZBVgfA7nUCKunjFessY 591:78893 (`Property 1=CMP`) /
 * 591:78944 (`Property 1=Openstack`). 높이 58px, 좌우 패딩 25px, 하단 보더
 * gray-50, 상태 점 10px + 14px SemiBold 플랫폼명 (research R-002, R-015-3).
 *
 * 직접 구현 근거 (FR-017, plan.md 매핑표 「LNB 플랫폼 영역」 행):
 * 대응하는 디자인 시스템 컴포넌트가 없다. `Badge`를 검토했으나 MCP
 * `BDG-LAYOUT-LABEL`이 짧은 텍스트·숫자 라벨 전용으로 못박혀 있어
 * 좌측 상태 점 10px + 14px SemiBold 플랫폼명 조합을 만들 수 없고,
 * `BadgeProps`는 `className`·`style`을 타입에서 제외해 크기·색을
 * Figma 규격에 맞출 수단도 없다.
 *
 * **표시 전용**이다(FR-030). 현재 플랫폼은 경로에서 파생되어 props로 오고,
 * 전환 조작은 Header의 `PlatformSwitcher`에서만 일어난다 — Figma에 이 영역을
 * 눌러 전환하는 정의가 없다(specs/002 Assumptions, 증분 2026-09-30).
 */
export default function PlatformSelector({ platform }: { platform: Platform }) {
  return (
    <div className="flex h-[58px] w-full shrink-0 items-center justify-between border-b border-gray-50 px-[25px]">
      <span className="whitespace-nowrap text-[13px] leading-[1.4] text-gray-300">
        플랫폼
      </span>
      <span className="flex shrink-0 items-center gap-[10px]">
        <span className={`size-[10px] shrink-0 rounded-[8px] ${platform.dotColorClass}`} />
        <span className="whitespace-nowrap text-[14px] font-semibold leading-[1.4] text-gray-900">
          {platform.navLabel}
        </span>
      </span>
    </div>
  )
}
