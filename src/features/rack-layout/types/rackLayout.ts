/**
 * 랙실장도 도메인 타입 (specs/019-rack-layout data-model.md).
 * 랙 이름·위치 값은 fixture 리터럴 권위값이다 — 파싱·생성 로직을 만들지 않는다.
 */

/** 색은 rackPresentation의 매핑 상수 1곳에서만 해석한다 — 데이터에 raw color 금지(Clarifications 18) */
export type RackDeviceColorKey = 'green' | 'blue' | 'purple'

export interface RackDevice {
  id: string
  /** innogrid, host_001 … — fixture 리터럴 */
  name: string
  /** 의미 전달용 분류(서버·스토리지 등) — 색상 비의존(FR-013) */
  type: string
  /** 점유 시작 U — 1 = 랙 최하단(화면 전체 단일 규칙, research R-3c) */
  startUnit: number
  /** 점유 U 수(>= 1) — 장비 높이 계산 기준 */
  unitSize: number
  colorKey: RackDeviceColorKey
}

export interface RackLayout {
  /** 고유 식별자(Clarifications 17) */
  id: string
  /** "[DCOJ]2F-Z1-01-01" — 위치 필드와 일관된 fixture 리터럴 */
  name: string
  /** 분류 — 독립 필터 */
  classification: string
  /** 물리 위치 계층 — 장소 > 층 > 구역 > 열 > 위치(종속 필터) */
  place: string
  floor: string
  zone: string
  row: string
  position: string
  /** 기본 42 */
  totalUnits: number
  /** fixture는 겹침·범위 초과 없이 구성한다(FR-012) */
  devices: RackDevice[]
}
