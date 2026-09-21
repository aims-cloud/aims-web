import { Link } from 'react-router-dom'
import type { MenuItem } from '../types/menu'

export type NavigationItemProps = {
  item: MenuItem
  /** 리프에만 true가 될 수 있다. 그룹은 선택 대상이 아니다(research R-002). */
  isActive: boolean
  /** 그룹이 펼쳐져 있는지. 리프에서는 의미 없다. */
  isExpanded: boolean
  /** 현재 경로의 조상 그룹인지. 그룹의 강조 표현에 쓰인다. */
  isAncestor: boolean
  onToggle: (path: string) => void
}

/**
 * depth별 렌더링 규격 (research R-002).
 *
 * 1depth는 24px 아이콘을 포함하므로 좌우 패딩이 같고,
 * 2depth는 계층 들여쓰기를 위해 좌측 패딩이 40px이다.
 */
const DEPTH_STYLE = {
  1: 'h-[44px] px-[10px] gap-[16px]',
  2: 'h-[40px] pl-[40px] pr-[10px] gap-[16px]',
} as const

/**
 * 행 전환 규격 (research R-014-2, contracts/navigation-motion.md 2·3).
 *
 * 배경 200ms / 글자색 150ms로 duration이 다르므로 `transition: all`을 쓰지 않는다.
 */
const ROW_TRANSITION =
  '[transition:background-color_200ms_ease-in-out,color_150ms_ease-in-out]'

/**
 * Navigation 단일 항목.
 *
 * Figma: PuiZBVgfA7nUCKunjFessY 14:179909
 *
 * 직접 구현 근거 (FR-017):
 * - `Tree` 불가 (research R-009): MCP `TRE-INTERACTION-EXPAND.02`의
 *   `config.autoCollapseOthers` 기본값이 true라 형제 그룹을 자동으로 접어
 *   FR-010(다중 펼침 유지)과 반대다. 상단 검색·제목 영역이 Figma에 없고,
 *   `TRE-OPT-VIRTUAL` 가상 스크롤이 `<Link>` 기반 라우팅과 맞물리지 않으며,
 *   `TreeProps.className`으로는 노드 행 내부 스타일을 제어할 수 없다.
 * - `MultiAccordion`·`Accordion` 불가 (research R-010): MCP
 *   `MACC-LAYOUT-PANEL`이 "테두리·모서리·간격을 갖춘 독립 블록"을 요구해
 *   Figma의 테두리 없는 44px 행과 충돌하고, `MultiAccordionProps`는
 *   `className`·`style`을 타입에서 제외해 행 높이·패딩·선택 배경을 맞출
 *   수단이 없다. `Accordion`(single)은 동시 1개만 펼쳐 FR-010 위반이다.
 *   하위 파트(`AccordionRoot` 등)는 `dist/exports/*`에 없어 import 불가다.
 *
 * Figma 상태 변형 (research R-002):
 * - normal: 배경 없음, gray-600 Medium
 * - 선택(리프): gray-50 배경, brand(#268EFF) Bold, 말줄임
 * - 펼침(그룹): 배경 없음, gray-900 Bold, chevron open
 *
 * hover·press 표현의 근거는 Figma가 아니다 (research R-014).
 * 14:179909에는 hover/press variant가 지금도 없다(R-014-1, 2026-09-21 재확인).
 * 대신 설치본 `@innogrid/ui@0.0.54`의 dist CSS에서 실측한 모션 규약을 따른다
 * (R-014-2): 목록 항목 hover 배경 `#f2f2f2` + `.2s ease-in-out`, 행 글자색
 * `.15s`, `:active`는 primary 글자색. press 색은 설치본의 `#0066FF`가 아니라
 * 이 화면의 primary인 `--color-brand`(#268EFF)를 쓴다 — 선택 상태 색과
 * 충돌하지 않게 하기 위해서다(R-014-3).
 *
 * 선택된 리프에는 hover 배경을 덧입히지 않는다. 선택 배경 `gray-50`이 hover
 * 배경 `gray-25`보다 진해 덧입히면 오히려 약해 보인다(R-014-8-2).
 *
 * hover·press는 CSS 의사 클래스로만 표현하고 React state로 올리지 않는다
 * (data-model.md 6) — 행 30개가 포인터 이동마다 리렌더될 이유가 없다.
 */
export default function NavigationItem({
  item,
  isActive,
  isExpanded,
  isAncestor,
  onToggle,
}: NavigationItemProps) {
  const isGroup = Boolean(item.children)

  /*
    상태 우선순위: active > pressed > hover > ancestor > normal
    (contracts/navigation-motion.md 1).

    Tailwind의 기본 variant 순서에서 `active:`가 `hover:` 뒤에 출력되므로
    누르는 동안의 글자색이 hover 글자색을 덮는다.
  */
  const stateClass = isActive
    ? 'bg-gray-50 font-bold text-brand'
    : isAncestor
      ? 'font-bold text-gray-900 hover:bg-gray-25 active:text-brand'
      : 'text-gray-600 hover:bg-gray-25 hover:text-gray-900 active:text-brand'

  const className = [
    'group flex w-full items-center rounded-[4px] text-left text-[13px] leading-[1.4] cursor-pointer',
    ROW_TRANSITION,
    DEPTH_STYLE[item.depth],
    stateClass,
  ].join(' ')

  /*
    chevron은 단일 글리프를 mask로 깔고 색을 `background-color`로 준다
    (research R-014-4, contracts/navigation-motion.md 4).

    `<img>` 2장을 갈아끼우던 이전 구현으로는 회전을 만들 수 없었다 —
    `chevron-normal.svg`(#666666)와 `chevron-open.svg`(#1A1A1A)는 fill이 달라
    한 장을 180° 돌리는 것으로 대체되지 않고, `<img>`는 CSS로 색을 바꿀 수 없다.
    mask 기법은 설치본 `Tree`의 `_treeNodeIcon_`이 쓰는 방식 그대로다.

    1depth의 24px 메뉴 아이콘은 다색 글리프라 이 기법의 대상이 아니며
    hover 시 색을 바꾸지 않는다(R-014-5).
  */
  const chevronClass = [
    'nav-chevron block size-[16px] shrink-0',
    isExpanded ? 'rotate-180 bg-gray-900' : 'bg-gray-500 group-hover:bg-gray-900',
  ].join(' ')

  const content = (
    <>
      <span className="flex min-w-px flex-1 items-center gap-[6px]">
        {item.icon ? (
          <img src={item.icon} alt="" aria-hidden className="size-[24px] shrink-0" />
        ) : null}
        <span className="min-w-px flex-1 truncate">{item.label}</span>
      </span>
      {isGroup ? <span aria-hidden data-nav-motion className={chevronClass} /> : null}
    </>
  )

  // 그룹은 펼침/접힘만 수행하고 페이지 이동을 하지 않는다(FR-009).
  if (isGroup) {
    return (
      <button
        type="button"
        data-nav-motion
        className={className}
        aria-expanded={isExpanded}
        onClick={() => onToggle(item.path)}
      >
        {content}
      </button>
    )
  }

  return (
    <Link
      to={item.path}
      data-nav-motion
      className={className}
      aria-current={isActive ? 'page' : undefined}
    >
      {content}
    </Link>
  )
}
