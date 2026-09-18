/**
 * 자원 탐색기 표시 변환 공통 계층 (query contract §1).
 * 단위 변환·반올림·'-' 규칙은 여기서만 수행한다. 컴포넌트·mapper는 산술을 하지 않는다.
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-029: fixture 표시 문자열("2026. 03. 10 12:43:10", "12.09") ↔ ISO date-time·Unix 초·number →
 *   날짜 `YYYY-MM-DD HH:mm:ss`, 축 라벨 HH:mm / MM.DD, 소수 1자리, null → '-', 0 → '0'.
 */

export const EMPTY_VALUE = '-'

const isNum = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/** 숫자 표시. null → '-', 0 → '0'. digits 지정 시 고정 소수. */
export function displayNumber(value: number | null | undefined, digits?: number): string {
  if (!isNum(value)) return EMPTY_VALUE
  return digits === undefined ? String(value) : value.toFixed(digits)
}

/** 백분율 값 + ' %'(소수 1자리, 정수면 그대로). */
export function formatPercent(value: number | null | undefined): string {
  if (!isNum(value)) return EMPTY_VALUE
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)} %`
}

export function formatGb(value: number | null | undefined): string {
  if (!isNum(value)) return EMPTY_VALUE
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)} GB`
}

/** 24시간 증감 — 부호 포함(0은 `0 GB`) */
export function formatSignedGb(value: number | null | undefined): string {
  if (!isNum(value)) return EMPTY_VALUE
  const sign = value > 0 ? '+' : ''
  return `${sign}${Number.isInteger(value) ? String(value) : value.toFixed(1)} GB`
}

export function formatGhz(value: number | null | undefined): string {
  if (!isNum(value)) return EMPTY_VALUE
  return `${value.toFixed(1)} GHz`
}

export function formatUnit(value: number | null | undefined, unit: string, digits = 1): string {
  if (!isNum(value)) return EMPTY_VALUE
  return `${Number.isInteger(value) ? String(value) : value.toFixed(digits)} ${unit}`
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-013: Network Traffic 카드 값 ↔ `receiveBytesPerSec`(B/s) → 자동 단위(전송률, 누적 전송량 아님).
 */
export function formatBytesPerSec(value: number | null | undefined): string {
  if (!isNum(value)) return EMPTY_VALUE
  const units = ['B/s', 'KB/s', 'MB/s', 'GB/s', 'TB/s']
  let scaled = value
  let index = 0
  while (scaled >= 1024 && index < units.length - 1) {
    scaled /= 1024
    index += 1
  }
  return `${index === 0 ? String(Math.round(scaled)) : scaled.toFixed(1)} ${units[index]}`
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

/** ISO date-time → 로컬 `YYYY-MM-DD HH:mm:ss`. 파싱 불가 → 원문. */
export function formatDateTime(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}

/** 시계열 축 라벨 — Unix 초. 하루를 넘는 구간이면 `MM.DD HH:mm`, 아니면 `HH:mm`. */
export function formatAxisTime(unixSeconds: number, spanSeconds: number): string {
  const date = new Date(unixSeconds * 1000)
  const hm = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  if (spanSeconds > 24 * 60 * 60) return `${pad2(date.getMonth() + 1)}.${pad2(date.getDate())} ${hm}`
  return hm
}

/** 갱신 실패 배지용 "HH:mm" */
export function formatLastUpdated(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** 문자열 표시 — null·빈 문자열 → '-' */
export function displayText(value: string | null | undefined): string {
  return value === null || value === undefined || value === '' ? EMPTY_VALUE : value
}

/**
 * 가동 시간 — RESOURCE-EXPLORER-UI-DESIGN-023.
 *
 * `SystemSummaryResponse.uptimeSeconds`는 **초**이고 표기 변환은 프론트 책임이다(계약 명시).
 * 노드 정보의 `uptimeDays`(number, 일 단위)와는 **다른 필드**라 포맷 함수를 공유하지 않는다 —
 * 공유하면 단위를 잘못 해석해도 타입 검사에 걸리지 않는다.
 */
export function formatUptime(seconds: number | null | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return EMPTY_VALUE
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  if (days > 0) return `${days}일 ${hours}시간`
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours > 0 ? `${hours}시간 ${minutes}분` : `${minutes}분`
}

/** IOPS·컨텍스트 스위치 등 `/s` 지표 — 소수 1자리, null은 `-` */
export function formatPerSec(value: number | null | undefined, unit = '/s'): string {
  return typeof value === 'number' && Number.isFinite(value) ? `${displayNumber(value, 1)}${unit}` : EMPTY_VALUE
}

/** 지연(ms) — 구간에 I/O가 없으면 `null`이 오며 이는 0과 다른 의미다(계약 설명) */
export function formatMs(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? `${displayNumber(value, 1)} ms` : EMPTY_VALUE
}
