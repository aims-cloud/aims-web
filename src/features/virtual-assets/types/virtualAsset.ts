/**
 * 가상화 자산 도메인 모델 (specs/021-virtual-assets data-model.md §P2-2).
 *
 * VIRTUAL-ASSET-API-UI-DIFF-002: 합성 id(`vasset-01`·`vs-01-01`) ↔ 서버 식별자 → 상위 행 키 = `hostId`(하이퍼바이저 hostname,
 *   응답 내 유일), 하위 행 키 = `vmId`(UUID). 전역 유일성은 계약에 없어 동일 응답 내 행 키·하위 조회 키로만 쓴다.
 * VIRTUAL-ASSET-API-UI-DIFF-005: Swagger에 required·nullable 표기가 없고 OpenStack에서는 alias·serialNumber·datastoreCount·
 *   cluster·datastores가 전건 null → 값 없음을 `null`로 보존하고 표시에서만 '-'. 가짜 값으로 채우지 않는다.
 *   배열 필드는 `null`(provider 미지원)과 `[]`(지원하지만 값 없음)을 구분해 보존한다.
 * VIRTUAL-ASSET-API-UI-DIFF-011: `statusRaw`는 OpenStack Nova 원값(ACTIVE·PAUSED·SHUTOFF …)을 그대로 보존한다 — 열거 고정 없음.
 * VIRTUAL-ASSET-API-UI-DIFF-018: `provider`를 보존해 provider별 분기 지점을 남기되 OpenStack 외 기능은 구현하지 않는다.
 */

/** 상위 테이블 한 행 — 서버 `HostSummary` (타입 이름은 Phase 1 유지, research R-9g). */
export interface VirtualizationAsset {
  /** 행 키·하위 VM 조회 path·query key. 화면에 표시하지 않는다. */
  hostId: string
  /** 분류 필터 값(코드, 예 'openstack'). 라벨은 providerLabel()로 변환한다(DIFF-003). */
  provider: string | null
  deployZone: string | null
  hostName: string | null
  alias: string | null
  serialNumber: string | null
  /** 서버 제공 값 그대로 — 하위 목록 길이로 덮어쓰지 않는다(DIFF-009). 0은 0으로 표시. */
  vmCount: number | null
  datastoreCount: number | null
  /** 서버 키는 `vcore`(소문자) — mapper가 변환한다(DIFF-006). */
  vCore: number | null
  allocatedCore: number | null
}

/** 펼침 영역 한 행 — 서버 `HostVm`. */
export interface VirtualServer {
  /** Table getRowId 전용. `vmId`가 있으면 그대로, 없으면 `${hostId}#${index}`(이름으로 합치지 않음). */
  rowKey: string
  vmId: string | null
  name: string | null
  alias: string | null
  /** OpenStack 원값. 표시 색은 statusTone()이 정하고 미지 값은 중립색 + 원값 라벨. */
  statusRaw: string | null
  /** null = 미지원, [] = 값 없음 — 둘 다 표시는 '-'. */
  ipAddresses: string[] | null
  cluster: string | null
  datastores: string[] | null
}
