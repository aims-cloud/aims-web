import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useMenuActivation } from '../hooks/useMenuActivation'
import { menuTree } from '../model/menuTree'
import type { MenuItem } from '../types/menu'
import NavigationItem from './NavigationItem'
import PlatformSelector from './PlatformSelector'

/**
 * 공통 Navigation (LNB).
 *
 * Figma: 4784-59106 — 폭 248px, 메뉴 영역 좌우 패딩 8px, 3 depth.
 *
 * 자체 세로 스크롤 영역을 가진다. 전체 메뉴 높이가 화면을 초과하므로
 * 이 스크롤 없이는 마지막 메뉴에 도달할 수 없다(FR-018, SC-007).
 */
export default function Navigation() {
  const { pathname } = useLocation()
  const { activePath, ancestorPaths } = useMenuActivation()

  /**
   * 사용자가 펼친 그룹 경로. AppLayout 하위에서만 쓰이는 지역 상태다.
   *
   * 초기값은 현재 경로의 조상뿐이다 — 나머지 그룹은 모두 접힌 채로 시작한다
   * (spec.md Session 2026-08-27 clarification, FR-009).
   *
   * Figma의 Navigation 컴포넌트가 14개 그룹이 모두 펼쳐진 형태(전체 높이
   * 3374px)로 그려진 것은 전체 메뉴 구조를 한 화면에 나타내기 위한 표현이며,
   * 초기 표시 상태를 지정한 것이 아니다.
   */
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(ancestorPaths),
  )
  const [lastPathname, setLastPathname] = useState(pathname)

  /**
   * 경로가 바뀌면 새 조상을 펼침 집합에 **합집합으로** 더한다(FR-014).
   * 대입이 아니어야 사용자가 직접 펼쳐 둔 다른 그룹이 접히지 않는다.
   *
   * 이펙트가 아니라 렌더 중에 조정한다 — 이펙트에서 setState하면
   * 조상 그룹이 한 프레임 접힌 채로 먼저 그려진다.
   */
  if (lastPathname !== pathname) {
    setLastPathname(pathname)
    if ([...ancestorPaths].some((path) => !expandedGroups.has(path))) {
      setExpandedGroups(new Set([...expandedGroups, ...ancestorPaths]))
    }
  }

  /** 한 그룹을 여는 것이 다른 그룹을 접지 않는다 — 다중 펼침(FR-009). */
  const toggleGroup = (path: string) => {
    setExpandedGroups((previous) => {
      const next = new Set(previous)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const renderItems = (items: MenuItem[]) =>
    items.map((item) => {
      const isGroup = Boolean(item.children)
      const isExpanded = isGroup && expandedGroups.has(item.path)

      return (
        <li key={item.path}>
          <NavigationItem
            item={item}
            isActive={!isGroup && item.path === activePath}
            isExpanded={isExpanded}
            isAncestor={isGroup && ancestorPaths.has(item.path)}
            onToggle={toggleGroup}
          />
          {isExpanded && item.children ? <ul>{renderItems(item.children)}</ul> : null}
        </li>
      )
    })

  return (
    <nav
      aria-label="주 메뉴"
      className="flex w-[248px] shrink-0 flex-col overflow-y-auto border-r border-gray-75 bg-white"
    >
      <PlatformSelector />
      <ul className="px-[8px] py-[8px]">{renderItems(menuTree)}</ul>
    </nav>
  )
}
