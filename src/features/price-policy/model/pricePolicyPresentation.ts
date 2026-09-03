import type { PricePolicy, ResourceType } from '../types/pricePolicy'

/**
 * 가격 정책 표시 규칙 (specs/014 contracts C-8).
 * 통화 포맷은 NumberField 비권장 범위라 호출부(여기)가 담당한다(NUM 명세).
 * 계산은 number, 표시만 문자열 — 문자열 연결로 통화 계산을 하지 않는다.
 */

/** 천 단위 콤마 표시. 값 없음·비정상 값은 "-"(FR-002). */
export function formatKrw(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-'
  return value.toLocaleString('ko-KR')
}

/** 빈 문자열·누락 텍스트를 "-"로 표시한다(FR-002). */
export function textOrDash(value: string | null | undefined): string {
  return value !== null && value !== undefined && value.trim() !== '' ? value : '-'
}

/** 자원 가격 조회 — 해당 항목 행이 없으면 null("값 없음"). */
export function getResourcePrice(policy: PricePolicy, resourceType: ResourceType): number | null {
  return policy.resourcePrices.find((price) => price.resourceType === resourceType)?.hourlyPrice ?? null
}

/** 카탈로그 가격 조회 — 해당 항목 행이 없으면 null("값 없음"). */
export function getCatalogPrice(policy: PricePolicy, catalogId: string): number | null {
  return policy.catalogPrices.find((price) => price.catalogId === catalogId)?.hourlyPrice ?? null
}

/**
 * 정렬용 timestamp — 표시 문자열 정렬 금지(FR-003).
 * 'YYYY-MM-DD'와 'YYYY-MM-DD HH:mm:ss'를 모두 받는다(공백은 T로 치환해 파싱 호환).
 */
export function toTimestamp(dateText: string): number {
  return new Date(dateText.replace(' ', 'T')).getTime()
}

/** 'YYYY-MM-DD' 텍스트를 로컬 Date로 — DateField 프리필용(edit 모드, FR-016). */
export function parseDateText(text: string): Date | null {
  const [y, m, d] = text.split('-').map(Number)
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null
  return new Date(y, m - 1, d)
}
