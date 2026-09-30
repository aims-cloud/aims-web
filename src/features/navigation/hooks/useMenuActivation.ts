import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import type { MenuItem } from '../types/menu'

export type MenuActivation = {
  /** 선택 상태로 표시할 리프 항목의 경로. 매칭 실패 시 null. */
  activePath: string | null
  /** activePath의 모든 조상 그룹 경로. 자동 펼침 대상(FR-012). */
  ancestorPaths: Set<string>
}

/**
 * 경로가 항목 경로와 정확히 같거나, 세그먼트 경계에서 이어지는지 검사한다.
 *
 * 단순 startsWith는 `/asset`이 `/assets-report`의 접두어라고 오판한다(FR-011).
 */
function matchesPrefix(pathname: string, itemPath: string): boolean {
  return pathname === itemPath || pathname.startsWith(itemPath + '/')
}

type Candidate = { item: MenuItem; ancestors: string[] }

/** 리프 항목만 후보로 수집하며, 각 후보의 조상 그룹 경로를 함께 기록한다. */
function collectMatches(
  items: MenuItem[],
  pathname: string,
  ancestors: string[],
  out: Candidate[],
): void {
  for (const item of items) {
    if (item.children) {
      collectMatches(item.children, pathname, [...ancestors, item.path], out)
    } else if (matchesPrefix(pathname, item.path)) {
      out.push({ item, ancestors })
    }
  }
}

/**
 * 현재 경로에 대응하는 메뉴 항목을 판정한다 (FR-011, FR-012, FR-014).
 *
 * 접두어 일치하는 리프 후보 중 경로가 가장 긴 하나만 선택 상태가 된다.
 * 그룹은 선택 대상이 아니며 자동 펼침만 적용된다(research R-002).
 *
 * 판정 규칙은 선행 명세에서 확정된 내용을 그대로 승계했다. 최대 깊이가
 * 3에서 2로 줄었지만 이 알고리즘은 깊이를 가정하지 않아 그대로 성립한다
 * (specs/002-layout-redesign/research.md R-011, data-model.md 3).
 *
 * 입력이 경로뿐이므로 메뉴 클릭·주소 직접 입력·새로고침·브라우저
 * 뒤로/앞으로에서 동일하게 동작한다.
 *
 * `items`는 **현재 플랫폼의 메뉴 트리**다(specs/002 FR-031, 증분 2026-09-30).
 * 다른 플랫폼의 항목은 후보에 들어가지 않는다. 두 트리의 경로가 `/openstack`
 * 접두어로 분리되어 있어 어느 트리를 넘기든 오판이 없지만, 대상 트리를
 * 명시적으로 받아 렌더 대상과 판정 대상을 일치시킨다.
 */
export function useMenuActivation(items: MenuItem[]): MenuActivation {
  const { pathname } = useLocation()

  return useMemo(() => {
    const candidates: Candidate[] = []
    collectMatches(items, pathname, [], candidates)

    // 어떤 메뉴에도 대응하지 않는 경로에서도 레이아웃은 정상 동작한다(FR-014).
    if (candidates.length === 0) {
      return { activePath: null, ancestorPaths: new Set<string>() }
    }

    const deepest = candidates.reduce((best, current) =>
      current.item.path.length > best.item.path.length ? current : best,
    )

    return {
      activePath: deepest.item.path,
      ancestorPaths: new Set(deepest.ancestors),
    }
  }, [items, pathname])
}
