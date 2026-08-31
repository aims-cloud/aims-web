import { Link } from 'react-router-dom'
import chevronNormal from '../../../shared/assets/icons/chevron-normal.svg'
import chevronOpen from '../../../shared/assets/icons/chevron-open.svg'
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
 * hover 표현은 만들지 않는다 — 14:179909에 hover variant가 없다
 * (research R-012-6). 선행 명세 001의 hover 근거는 이전 Figma 파일
 * (TabCloudit)의 것이므로 이월하지 않는다.
 */
export default function NavigationItem({
  item,
  isActive,
  isExpanded,
  isAncestor,
  onToggle,
}: NavigationItemProps) {
  const isGroup = Boolean(item.children)

  const stateClass = isActive
    ? 'bg-gray-50 font-bold text-brand'
    : isAncestor
      ? 'font-bold text-gray-900'
      : 'text-gray-600'

  const className = [
    'flex w-full items-center rounded-[4px] text-left text-[13px] leading-[1.4]',
    DEPTH_STYLE[item.depth],
    stateClass,
  ].join(' ')

  const content = (
    <>
      <span className="flex min-w-px flex-1 items-center gap-[6px]">
        {item.icon ? (
          <img src={item.icon} alt="" aria-hidden className="size-[24px] shrink-0" />
        ) : null}
        <span className="min-w-px flex-1 truncate">{item.label}</span>
      </span>
      {isGroup ? (
        <img
          src={isExpanded ? chevronOpen : chevronNormal}
          alt=""
          aria-hidden
          className="size-[16px] shrink-0"
        />
      ) : null}
    </>
  )

  // 그룹은 펼침/접힘만 수행하고 페이지 이동을 하지 않는다(FR-009).
  if (isGroup) {
    return (
      <button
        type="button"
        className={className}
        aria-expanded={isExpanded}
        onClick={() => onToggle(item.path)}
      >
        {content}
      </button>
    )
  }

  return (
    <Link to={item.path} className={className} aria-current={isActive ? 'page' : undefined}>
      {content}
    </Link>
  )
}
