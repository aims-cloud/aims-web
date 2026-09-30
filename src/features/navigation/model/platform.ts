/**
 * 플랫폼(CMP · Openstack) 정적 정의와 경로 → 플랫폼 판정.
 *
 * 설계 근거: specs/002-layout-redesign/data-model.md 7~8, research R-015-6,
 * contracts/platform-switch.md §2.
 *
 * - 플랫폼 목록은 사용자가 두 개로 확정했고 서버에서 조회하지 않는다(FR-025).
 * - 현재 플랫폼은 **경로에서 파생**한다(FR-027). 저장하지 않으므로 새로고침·
 *   직접 URL·뒤로/앞으로·로그인 복귀(returnTo)에서 메뉴와 경로가 어긋날 수 없다.
 * - CMP 경로는 접두어 없이 기존 그대로다(FR-026 회귀 금지). Openstack만
 *   `/openstack` 접두어를 갖는다.
 *
 * 이 파일은 SVG 자산을 import하지 않는다 — `resolvePlatformId`를 node:test로
 * 검증하기 위해서다(tests/navigation/resolvePlatform.test.ts). 플랫폼별 메뉴
 * 트리는 `platformMenuTree.ts`에서 결합한다.
 */

export type PlatformId = 'cmp' | 'openstack'

export type PlatformMeta = {
  id: PlatformId
  /** 전환 UI 항목 라벨 (Figma 593:79754 이미지: `CMP`, `Openstack`) */
  label: string
  /** LNB 플랫폼 영역 표기 (Figma 591:78893 `CMP`, 591:78944 `OPENSTACK`) */
  navLabel: string
  /** LNB 상태 점 배경 클래스 — 토큰은 src/index.css `--color-platform-*` */
  dotColorClass: string
  /** 경로 접두어. CMP는 빈 문자열(기존 경로 보존), Openstack은 `/openstack` */
  pathPrefix: '' | '/openstack'
  /** 전환 UI에서 선택했을 때 이동하는 경로 (FR-028, clarify 2026-09-30) */
  entryPath: string
}

export const OPENSTACK_PATH_PREFIX = '/openstack'

export const DEFAULT_PLATFORM_ID: PlatformId = 'cmp'

/** 표시 순서 = Figma 이미지 순서(CMP → Openstack). */
export const PLATFORM_ORDER: readonly PlatformId[] = ['cmp', 'openstack']

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  cmp: {
    id: 'cmp',
    label: 'CMP',
    navLabel: 'CMP',
    dotColorClass: 'bg-platform-active',
    pathPrefix: '',
    // `/`는 기존 index 라우트가 `/dashboard/gpu`로 리다이렉트한다(specs/003).
    // 직전 CMP 페이지를 복원하지 않는다(clarify 2026-09-30).
    entryPath: '/',
  },
  openstack: {
    id: 'openstack',
    label: 'Openstack',
    navLabel: 'OPENSTACK',
    dotColorClass: 'bg-platform-openstack',
    pathPrefix: OPENSTACK_PATH_PREFIX,
    // 플랫폼 루트. 특정 리프로 리다이렉트하지 않는다 — Figma에 Openstack 기본
    // 화면 정의가 없다(clarify 2026-09-30, research R-015-9-5).
    entryPath: OPENSTACK_PATH_PREFIX,
  },
}

/**
 * 경로에서 플랫폼을 판정한다.
 *
 * 세그먼트 경계에서만 일치를 인정한다 — `useMenuActivation.matchesPrefix`와
 * 같은 규칙이다. `/openstackx`는 Openstack이 아니다.
 * 어떤 접두어에도 맞지 않으면 기본 플랫폼(CMP)이다(FR-026).
 */
export function resolvePlatformId(pathname: string): PlatformId {
  if (pathname === OPENSTACK_PATH_PREFIX || pathname.startsWith(`${OPENSTACK_PATH_PREFIX}/`)) {
    return 'openstack'
  }
  return DEFAULT_PLATFORM_ID
}
