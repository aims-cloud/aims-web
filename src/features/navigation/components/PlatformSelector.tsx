/**
 * Navigation 최상단 플랫폼 영역 (`LNB_연동 클라우드`).
 *
 * Figma: PuiZBVgfA7nUCKunjFessY 14:179909 내 1:11803 (`property1=CMP`)
 * 높이 58px, 좌우 패딩 25px, 하단 보더 gray-50 (research R-002).
 *
 * 직접 구현 근거 (FR-017, plan.md 매핑표 「LNB 플랫폼 영역」 행):
 * 대응하는 디자인 시스템 컴포넌트가 없다. `Badge`를 검토했으나 MCP
 * `BDG-LAYOUT-LABEL`이 짧은 텍스트·숫자 라벨 전용으로 못박혀 있어
 * 좌측 상태 점 10px + 14px SemiBold 플랫폼명 조합을 만들 수 없고,
 * `BadgeProps`는 `className`·`style`을 타입에서 제외해 크기·색을
 * Figma 규격에 맞출 수단도 없다.
 *
 * Figma에 표시된 상태를 그대로 렌더링한다. 플랫폼 전환 동작과 선택 가능한
 * 플랫폼 목록은 참조 노드에 정의되어 있지 않아 범위에 포함하지 않는다
 * (spec Assumptions). Openstack variant는 하위 메뉴 미확인으로 제외한다
 * (research R-012-1).
 */
export default function PlatformSelector() {
  return (
    <div className="flex h-[58px] w-full shrink-0 items-center justify-between border-b border-gray-50 px-[25px]">
      <span className="whitespace-nowrap text-[13px] leading-[1.4] text-gray-300">
        플랫폼
      </span>
      <span className="flex shrink-0 items-center gap-[10px]">
        <span className="size-[10px] shrink-0 rounded-[8px] bg-platform-active" />
        <span className="whitespace-nowrap text-[14px] font-semibold leading-[1.4] text-gray-900">
          CMP
        </span>
      </span>
    </div>
  )
}
