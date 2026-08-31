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
 * Figma: PuiZBVgfA7nUCKunjFessY 14:179909 — 폭 248px, 메뉴 영역
 * padding 8px 8px 20px, 항목 간 gap 4px, 최대 2depth (research R-002).
 *
 * 폭과 세로 스크롤은 이 컴포넌트가 아니라 `MainNav` 슬롯이 제공한다
 * (`width: 248px`, `overflow-y: auto`, research R-005).
 */
export default function Navigation() {
  const { pathname } = useLocation()
  const { activePath, ancestorPaths } = useMenuActivation()

  /**
   * 사용자가 펼친 그룹 경로. AppLayout 하위에서만 쓰이는 지역 상태다 —
   * 여러 페이지가 공유하지 않으므로 Zustand에 두지 않는다(Constitution IV).
   *
   * 초기값은 현재 경로의 조상뿐이다. 나머지 그룹은 모두 접힌 채로 시작한다
   * (FR-013).
   *
   * Figma가 모든 그룹이 펼쳐진 형태로 그려진 것은 전체 메뉴 구조를 한 화면에
   * 보이기 위한 표현이며 초기 표시 상태를 지정한 것이 아니다.
   */
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(ancestorPaths),
  )
  const [lastPathname, setLastPathname] = useState(pathname)

  /**
   * 경로가 바뀌면 새 조상을 펼침 집합에 **합집합으로** 더한다(FR-012).
   * 대입이 아니어야 사용자가 직접 펼쳐 둔 다른 그룹이 접히지 않는다(FR-010).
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

  /** 한 그룹을 여는 것이 다른 그룹을 접지 않는다 — 다중 펼침(FR-010). */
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

  /*
    루트는 div다. 슬롯인 `MainNav`가 이미 `<nav>` 요소로 렌더링되므로
    여기서 다시 `<nav>`를 쓰면 navigation 랜드마크가 중첩된다.
    `MainNav`는 `children`·`className`만 받아 aria 속성을 넘길 수 없어
    바깥 랜드마크에 접근 가능한 이름을 줄 수단이 없다(research R-013-7).
  */
  return (
    <div className="flex w-full flex-col">
      <PlatformSelector />
      <ul className="flex flex-col gap-[4px] px-[8px] pb-[20px] pt-[8px]">
        {renderItems(menuTree)}
      </ul>
    </div>
  )
}
