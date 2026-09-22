/**
 * 3D 표현용 기본값 — API 에 없는 물리 치수·배치 규칙 (specs/019 FR-033, data-model §16).
 *
 * RACK-LAYOUT-API-UI-DIFF-026: `Rack` 스키마에 폭·깊이·U 높이 필드가 없다(2026-09-22 /v3/api-docs 재확인).
 *   EIA-310 19인치 랙 규격을 표현용 기본값으로 쓰고 범례에 "표현용 기본값" 을 표기한다.
 * RACK-LAYOUT-API-UI-DIFF-027: layout `placement` 는 위치 문자열이라 좌표가 없다.
 *   랙은 필터 결과 목록 순서대로 X축 일렬로 놓는다 — 실제 위치가 아니다.
 *
 * 이 값들은 **데이터 사실이 아니다**. 백엔드가 치수·좌표 필드를 추가하면 `rack3dScene` 의
 * 파생 함수에서 이 상수 대신 데이터 값을 읽도록 교체한다(교체 지점 한 곳).
 * 단위는 미터.
 */
export const RACK_3D_DEFAULTS = {
  /** 1U = 44.45mm (EIA-310) */
  unitHeightM: 0.04445,
  /** 캐비닛 외폭 600mm — 표현용 */
  rackWidthM: 0.6,
  /** 캐비닛 깊이 1000mm — 표현용 */
  rackDepthM: 1.0,
  /** 19인치 레일 내폭 482.6mm */
  railInnerWidthM: 0.4826,
  /** 하단 베이스(캐스터·플린스) 높이 */
  baseHeightM: 0.1,
  /** 상판 두께·여유 */
  topHeightM: 0.05,
  /** 랙 간 간격 — 표현용 배치 규칙(DIFF-027) */
  rackGapM: 0.15,
  /** 범용 장비 깊이 — 표현용 */
  deviceDepthM: 0.7,
  /** 포스트(수직 프레임) 단면 */
  postSizeM: 0.05,
  /** 측판 두께 */
  panelThicknessM: 0.012,
} as const

export type Rack3dDefaults = typeof RACK_3D_DEFAULTS
