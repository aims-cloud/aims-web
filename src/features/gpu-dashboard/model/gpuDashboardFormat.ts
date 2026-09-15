/**
 * GPU 대시보드 표시 변환 공통 계층 (query contract §1).
 * 단위 변환·반올림·'-' 규칙은 여기서만 수행한다. 컴포넌트·mapper는 산술을 하지 않는다.
 *
 * GPU-DASHBOARD-API-UI-DIFF-022: null(미수집) → '-', 0(유효한 0) → '0'. null을 0으로 바꾸지 않는다.
 */

export const EMPTY_VALUE = '-'

const MB_PER_GB = 1024

const roundTo = (value: number, digits: number): string => value.toFixed(digits)

/** 숫자 표시. null → '-', 0 → '0'. digits 지정 시 고정 소수. */
export function displayNumber(value: number | null, digits?: number): string {
  if (value === null || Number.isNaN(value)) return EMPTY_VALUE
  return digits === undefined ? String(value) : roundTo(value, digits)
}

/** 백분율. 소수 1자리 + ' %'. */
export function formatPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) return EMPTY_VALUE
  return `${roundTo(value, 1)} %`
}

/**
 * GPU-DASHBOARD-API-UI-DIFF-009: Figma GB 표시 ↔ 서버 `*Mb`(MB) → ÷1024 소수 1자리.
 * 1000 vs 1024는 백엔드 정의 미확인(B-목록) — 잠정 1024.
 */
export function formatGb(mb: number | null): string {
  if (mb === null || Number.isNaN(mb)) return EMPTY_VALUE
  return roundTo(mb / MB_PER_GB, 1)
}

/** "765.0 / 1875.0 GB". 한쪽이라도 null이면 '-'. */
export function formatUsedTotalGb(usedMb: number | null, totalMb: number | null): string {
  if (usedMb === null || totalMb === null) return EMPTY_VALUE
  return `${formatGb(usedMb)} / ${formatGb(totalMb)} GB`
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

/** GPU-DASHBOARD-API-UI-DIFF-016: `DataPoint.timestamp`(Unix 초) → 로컬 HH:mm */
export function formatHm(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000)
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** 갱신 실패 배지용 "HH:mm" */
export function formatLastUpdated(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}
