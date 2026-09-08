/**
 * 적용된 조회 조건 (specs/011-log-management/contracts/log-query-contract.md §1).
 * 툴바의 입력(draft)과 분리된, 실제 요청에 쓰이는 조건이다. query key 는 이 객체 전체다.
 */

export type SortDirection = 'asc' | 'desc'

/**
 * 정렬 가능 컬럼(LogTable ColDef id).
 * LOG-API-UI-DIFF-007 (specs/011-log-management/api-ui-differences.md)
 * 화면: 8컬럼 전부 정렬 아이콘 (Figma 10:39992)
 * Swagger: sort '{필드},{asc|desc}', 기본 startedAt,desc — 허용 필드 목록 미기재
 * 처리: 문서에 명시된 startedAt(=createdAt 컬럼)만 허용. 실측 후 이 union 과 mapper.SORT_FIELD_BY_COLUMN 확장
 * 제한: 나머지 7컬럼은 enableSorting:false — 400 을 유발할 수 있는 추측 요청 금지
 */
export type LogSortColumn = 'createdAt'

export interface LogSort {
  column: LogSortColumn
  direction: SortDirection
}

export interface AppliedLogQuery {
  /** 'YYYY-MM-DD' 로컬 날짜. null = 미전달 */
  from: string | null
  to: string | null
  /** 확정된 검색어. '' = 미전달 */
  keyword: string
  /** API 1-based */
  page: number
  size: number
  /** null = API 기본 정렬(startedAt,desc) */
  sort: LogSort | null
}

export const LOG_PAGE_SIZE = 10

/** Date → 'YYYY-MM-DD' (로컬) */
export function toLocalDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * 초기 조건 — 오늘~오늘.
 * LOG-API-UI-DIFF-004 (specs/011-log-management/api-ui-differences.md)
 * 화면: Phase 1 은 기간 미지정 = 전체 목록
 * Swagger: from/to 미지정 시 서버가 오늘 00시~현재를 기본 적용
 * 처리: 캘린더 초기값을 오늘~오늘로 표시해 서버 기본과 화면 표시를 일치(2026-09-08 clarify). 새로고침도 오늘로 복귀
 * 제한: from/to 파라미터 포맷·양 끝 포함 보장은 실측 전 — mapper.serializeRange 에 격리
 */
export function initialLogQuery(today: Date): AppliedLogQuery {
  const date = toLocalDateString(today)
  return { from: date, to: date, keyword: '', page: 1, size: LOG_PAGE_SIZE, sort: null }
}

/** 기간 변경 → 첫 페이지 (FR-028) */
export function withRange(query: AppliedLogQuery, from: string | null, to: string | null): AppliedLogQuery {
  return { ...query, from, to, page: 1 }
}

/** 검색어 확정 → 첫 페이지 (FR-028) */
export function withKeyword(query: AppliedLogQuery, keyword: string): AppliedLogQuery {
  return { ...query, keyword: keyword.trim(), page: 1 }
}

/** 정렬 변경 → 첫 페이지 (FR-028) */
export function withSort(query: AppliedLogQuery, sort: LogSort | null): AppliedLogQuery {
  return { ...query, sort, page: 1 }
}

export function withPage(query: AppliedLogQuery, page: number): AppliedLogQuery {
  return { ...query, page: Math.max(1, page) }
}
