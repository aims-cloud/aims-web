import type { MenuItem } from '../types/menu'
import { menuTree } from './menuTree'
import { openstackMenuTree } from './openstackMenuTree'
import type { PlatformId } from './platform'

/**
 * 플랫폼 → 메뉴 트리 (specs/002-layout-redesign/data-model.md 7).
 *
 * CMP는 기존 `menuTree`를 **그대로** 쓴다(FR-026, FR-029). 이 매핑을 분리한
 * 이유는 `platform.ts`가 SVG 자산을 import하지 않아야 node:test에서 순수
 * 함수 `resolvePlatformId`를 검증할 수 있기 때문이다.
 */
export const PLATFORM_MENU_TREE: Record<PlatformId, MenuItem[]> = {
  cmp: menuTree,
  openstack: openstackMenuTree,
}
