import type { VmTreeIdentity } from '../types/explorer'

/**
 * 트리 `id` → 가상머신 계열 조회 식별자 파싱 (RESOURCE-EXPLORER-UI-DESIGN-019, 계약 api-contract.md §12).
 *
 * **이 파일 밖에서 트리 `id`를 `split(':')` 하지 않는다.** `id` 문법은 OpenAPI에 정의돼 있지 않은 서버 내부 표현이라
 * 바뀌면 타입 검사·린트에 걸리지 않고 런타임에서만 드러난다. 의존 지점을 한 곳에 모아 두어야 수정 범위가 한정된다.
 *
 * 사용 규칙(DESIGN-019 / research D-58):
 * - **필드 우선 · 파싱 대체** — 서버가 `nsId`·`infraId`·`nodeGroupId`를 주면 그 값이 항상 이긴다. 파싱은 필드가 없을 때만.
 *   백엔드 요청 B-1이 반영되면 이 모듈은 호출되지 않고 삭제 대상이 된다.
 * - **안전 실패** — 접두사와 세그먼트 수를 함께 검증해 하나라도 어긋나면 `null`. 부분 파싱 값을 만들지 않는다.
 *   값 자체에 `:`가 섞이면 세그먼트 수가 어긋나 **틀린 식별자를 만드는 대신 거부**된다.
 * - **대상은 가상머신 계열뿐** — 물리 노드 계열(`MDC`·`PHYSICAL_HOST`·마운트·GPU 장치)은 실서버 표본이 없어 문법을 모른다(C-3).
 *   그쪽은 종전대로 `resourceId` 필드를 쓴다.
 * - `roleName`은 서버가 모든 노드에 필드로 내려주므로 파싱 대상이 아니다(검증용으로만 읽는다).
 *
 * 실측 문법 (2026-09-16 ADMIN 세션):
 *   `ns:{roleName}:{nsId}` · `infra:{roleName}:{nsId}:{infraId}`
 *   `ng:{roleName}:{nsId}:{infraId}:{nodeGroupId}` · `tbvm:{roleName}:{nsId}:{infraId}:{vmId}`
 *   카테고리는 `cat:{부모 id}:{TYPE}`
 */

const SEPARATOR = ':'
const CATEGORY_PREFIX = 'cat'

/** 카테고리 노드 id의 접미사로 올 수 있는 트리 `type` (계약 enum) */
const CATEGORY_TYPES = new Set([
  'CPU',
  'MEMORY',
  'DISK',
  'DISK_IO',
  'FILE_SYSTEM',
  'NETWORK',
  'PROCESS',
  'SERVICE_STATUS',
  'SWAP',
  'SYSTEM',
  'GPU_GROUP',
  'GPU_DEVICE',
  'HARDWARE',
  'HW_TEMPERATURE',
  'HW_FAN',
  'HW_POWER',
  'HW_VOLTAGE',
  'HW_HEALTH',
  'HW_EVENTS',
])

interface IdRule {
  /** 기대 세그먼트 수 — 값에 `:`가 섞이면 여기서 걸러진다 */
  segments: number
  build: (parts: readonly string[]) => VmTreeIdentity
}

const RULES: Record<string, IdRule> = {
  ns: {
    segments: 3,
    build: (p) => ({ roleName: p[1], nsId: p[2], infraId: null, nodeGroupId: null, vmId: null }),
  },
  infra: {
    segments: 4,
    build: (p) => ({ roleName: p[1], nsId: p[2], infraId: p[3], nodeGroupId: null, vmId: null }),
  },
  ng: {
    segments: 5,
    build: (p) => ({ roleName: p[1], nsId: p[2], infraId: p[3], nodeGroupId: p[4], vmId: null }),
  },
  tbvm: {
    segments: 5,
    build: (p) => ({ roleName: p[1], nsId: p[2], infraId: p[3], nodeGroupId: null, vmId: p[4] }),
  },
}

/** 카테고리 id(`cat:{부모}:{TYPE}`)에서 부모 id를 복원한다. 알려진 `type` 접미사가 아니면 null. */
function parentOfCategoryId(id: string): string | null {
  const parts = id.split(SEPARATOR)
  if (parts.length < 3 || parts[0] !== CATEGORY_PREFIX) return null
  const suffix = parts[parts.length - 1]
  if (!CATEGORY_TYPES.has(suffix)) return null
  return parts.slice(1, -1).join(SEPARATOR)
}

/**
 * 트리 `id`에서 가상머신 계열 식별자를 얻는다. 형식이 기대와 다르면 `null` — 호출부는 "식별자 미제공"으로 처리한다.
 * 카테고리 노드는 부모(VM·NodeGroup 등) id로 한 단계 올라가 해석한다.
 */
export function parseTreeId(id: string | null | undefined): VmTreeIdentity | null {
  if (typeof id !== 'string' || id === '') return null

  if (id.startsWith(`${CATEGORY_PREFIX}${SEPARATOR}`)) {
    const parentId = parentOfCategoryId(id)
    return parentId === null ? null : parseTreeId(parentId)
  }

  const parts = id.split(SEPARATOR)
  const rule = RULES[parts[0]]
  // 세그먼트 수가 규칙과 다르면 해석하지 않는다(값에 `:`가 섞인 경우 포함)
  if (rule === undefined || parts.length !== rule.segments) return null
  // 빈 세그먼트(`ns:ADMIN:`)는 식별자로 쓸 수 없다
  if (parts.some((part) => part === '')) return null

  return rule.build(parts)
}
