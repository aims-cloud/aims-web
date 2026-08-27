import { Link } from 'react-router-dom'
import chevronNormal from '../../../shared/assets/icons/chevron-normal.svg'
import chevronOpen from '../../../shared/assets/icons/chevron-open.svg'
import type { MenuItem } from '../types/menu'

export type NavigationItemProps = {
  item: MenuItem
  /** 리프에만 true가 될 수 있다. 그룹은 항상 false(research.md R-005). */
  isActive: boolean
  /** 그룹이 펼쳐져 있는지. 리프에서는 의미 없다. */
  isExpanded: boolean
  /** 현재 경로의 조상 그룹인지. 그룹의 click 상태 표현에 쓰인다. */
  isAncestor: boolean
  onToggle: (path: string) => void
}

/**
 * depth별 렌더링 규격 (research.md R-003).
 *
 * 1depth는 아이콘을 포함하므로 좌우 패딩이 같고,
 * 2·3depth는 계층 들여쓰기를 위해 좌측 패딩이 40px이다.
 */
const DEPTH_STYLE = {
  1: 'h-[44px] px-[10px] gap-[16px]',
  2: 'h-[40px] pl-[40px] pr-[10px] gap-[16px]',
  3: 'h-[38px] pl-[40px] pr-[10px] gap-[16px]',
} as const

/**
 * Navigation 단일 항목.
 *
 * Figma 상태 변형: normal / hover / click (research.md R-004)
 * - normal: 배경 없음, gray-600 Medium
 * - hover: gray-50 배경, gray-600 Medium
 * - click(리프): gray-50 배경, brand Bold
 * - click(그룹): 배경 없음, gray-900 Bold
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
    ? 'bg-gray-50 text-brand font-bold'
    : isAncestor
      ? 'text-gray-900 font-bold hover:bg-gray-50'
      : 'text-gray-600 hover:bg-gray-50'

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
        {item.depth === 3 ? (
          <span className="flex min-w-px flex-1 items-center gap-[10px]">
            <span
              aria-hidden
              className={`h-[1.5px] w-[8px] shrink-0 ${
                isActive ? 'bg-brand' : 'bg-gray-200'
              }`}
            />
            <span className="min-w-px flex-1 truncate">{item.label}</span>
          </span>
        ) : (
          <span className="min-w-px flex-1 truncate">{item.label}</span>
        )}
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
