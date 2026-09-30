import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { PLATFORM_META, resolvePlatformId, type PlatformMeta } from '../model/platform'
import { PLATFORM_MENU_TREE } from '../model/platformMenuTree'
import type { MenuItem } from '../types/menu'

export type Platform = PlatformMeta & { menuTree: MenuItem[] }

/**
 * 현재 플랫폼 (specs/002-layout-redesign/data-model.md 8, FR-027).
 *
 * 입력은 `useLocation().pathname` 하나뿐이다. 따라서 전환 UI 선택·주소 직접
 * 입력·새로고침·브라우저 뒤로/앞으로·로그인 복귀(returnTo)에서 플랫폼·메뉴·
 * 콘텐츠가 같은 경로에서 파생되어 서로 어긋나지 않는다. Zustand 등에 저장하지
 * 않는다(research R-015-6).
 */
export function usePlatform(): { platform: Platform } {
  const { pathname } = useLocation()
  const id = resolvePlatformId(pathname)
  const platform = useMemo<Platform>(
    () => ({ ...PLATFORM_META[id], menuTree: PLATFORM_MENU_TREE[id] }),
    [id],
  )
  return { platform }
}
