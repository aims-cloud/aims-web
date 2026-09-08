import type { AppliedLogQuery, LogSort, LogSortColumn } from '../model/logQuery'
import type { LogEntry, LogListPage, LogResult } from '../types/log'
import type { AuditLogDetailResponse, AuditLogListItemResponse, AuditLogListParams, PageResponse } from './auditLogApi'

/**
 * DTO → ViewModel 변환 및 요청 파라미터 직렬화 (specs/011-log-management/contracts/log-query-contract.md §3).
 * 순수 함수. 값이 계약에 맞지 않으면 위장하지 않고 MappingError 를 throw 한다.
 */

/** 응답 필드명만 담는다 — 로그 본문(값)은 담지 않는다. */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`감사 로그 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

// ---------------------------------------------------------------- 요청 파라미터

/**
 * LOG-API-UI-DIFF-007 (specs/011-log-management/api-ui-differences.md)
 * 화면: 전 컬럼 정렬
 * Swagger: sort '{필드},{asc|desc}' — 허용 필드 미기재, 기본 startedAt,desc
 * 처리: 컬럼 id → 문서상 유일하게 확인된 필드 startedAt 만 매핑
 * 제한: 실측 후 이 표만 확장한다
 */
export const SORT_FIELD_BY_COLUMN: Record<LogSortColumn, string> = {
  createdAt: 'startedAt',
}

export function toSortParam(sort: LogSort | null): string | undefined {
  if (sort === null) return undefined
  return `${SORT_FIELD_BY_COLUMN[sort.column]},${sort.direction}`
}

/**
 * LOG-API-UI-DIFF-004 (specs/011-log-management/api-ui-differences.md)
 * 화면: 캘린더 날짜(YYYY-MM-DD) 양 끝 포함
 * Swagger: from/to string — 포맷(date/date-time)·포함 규칙 미기재
 * 처리: 임시로 'YYYY-MM-DD' 그대로 전달
 * 제한: 실측 후 이 함수만 수정(종료일 23:59:59 포함 보장 포함). DIFF-016 으로 실측 미완
 */
export function serializeRange(from: string | null, to: string | null): { from?: string; to?: string } {
  return { from: from ?? undefined, to: to ?? undefined }
}

/**
 * LOG-API-UI-DIFF-005 (specs/011-log-management/api-ui-differences.md)
 * 화면: 사용자·화면·작업·내용·설명 5필드 부분 일치(대소문자 무시)
 * Swagger: keyword string — 검색 대상·매칭 방식 미기재
 * 처리: keyword 를 그대로 전달하고 클라이언트 후처리 필터는 두지 않는다(페이지 단위 결과)
 * 제한: 실제 검색 범위 확인 후 FR-012 를 서버 동작 기준으로 개정
 */
export function toListParams(query: AppliedLogQuery): AuditLogListParams {
  return {
    ...serializeRange(query.from, query.to),
    keyword: query.keyword === '' ? undefined : query.keyword,
    page: query.page,
    size: query.size,
    sort: toSortParam(query.sort),
  }
}

// ---------------------------------------------------------------- 응답 변환

/**
 * LOG-API-UI-DIFF-001 (specs/011-log-management/api-ui-differences.md)
 * 화면: 결과 Badge 성공·실패
 * Swagger: result enum SUCCESS | FAILURE
 * 처리: 2종 매핑. 그 외 값은 성공으로 취급하지 않고 MappingError
 * 제한: enum 확장 시 types/log.ts LogResult 와 함께 갱신
 */
export function mapResult(raw: unknown): LogResult {
  if (raw === 'SUCCESS') return 'success'
  if (raw === 'FAILURE') return 'failure'
  throw new MappingError('result', typeof raw === 'string' ? '알 수 없는 값' : '문자열 아님')
}

/**
 * LOG-API-UI-DIFF-009 (specs/011-log-management/api-ui-differences.md)
 * 화면: 라우트 :logId 는 문자열
 * Swagger: logId integer(int64)
 * 처리: safe integer 검사 후 문자열로 보관. 요청 시 그대로 path 에 사용
 * 제한: 2^53 초과 id 는 정밀도 손실 위험으로 오류 처리
 */
export function mapLogId(raw: unknown): string {
  if (typeof raw === 'number' && Number.isSafeInteger(raw)) return String(raw)
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return raw
  throw new MappingError('logId', '정수 아님')
}

/**
 * LOG-API-UI-DIFF-003 (specs/011-log-management/api-ui-differences.md)
 * 화면: 'YYYY. MM. DD HH:mm:ss'
 * Swagger: string(date-time) — 시간대 명시 없음
 * 처리: Date 로 파싱해 브라우저 로컬 시간대·초 정밀도로 표시(2026-09-08 clarify)
 * 제한: 오프셋 없는 문자열의 해석(UTC/로컬)은 실측 전 — 현재 new Date(raw) 기본 동작(로컬)
 */
export function parseApiDateTime(raw: unknown, field: string): Date {
  if (typeof raw !== 'string' || raw.length === 0) throw new MappingError(field, '문자열 아님')
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) throw new MappingError(field, '날짜 형식 아님')
  return date
}

export function formatDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** undefined · null · '' → null (displayValue 가 "-"). LOG-API-UI-DIFF-010 */
export function nullableText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

/**
 * LOG-API-UI-DIFF-002 (specs/011-log-management/api-ui-differences.md)
 * 화면: 하단 패널에 접속 IP·"이름 (id)" 표시
 * Swagger: 목록 응답에 userId·clientIp 없음(상세 응답에만)
 * 처리: 목록 항목은 userId·accessIp 를 null 로 두고, 패널·상세는 상세 API 응답(mapDetail)을 사용
 * 제한: 목록 값으로 패널을 부분 표시하거나 "-" 로 채우지 않는다
 */
export function mapListItem(dto: AuditLogListItemResponse): LogEntry {
  const createdAt = parseApiDateTime(dto.startedAt, 'startedAt')
  const completed = nullableText(dto.completedAt)
  return {
    id: mapLogId(dto.logId),
    createdAt,
    createdAtText: formatDateTime(createdAt),
    completedAtText: completed === null ? null : formatDateTime(parseApiDateTime(completed, 'completedAt')),
    userDisplayName: requiredText(dto.userName ?? '', 'userName'),
    userId: null,
    screen: nullableText(dto.screen),
    accessIp: null,
    action: requiredText(dto.action ?? '', 'action'),
    content: requiredText(dto.content ?? '', 'content'),
    result: mapResult(dto.result),
    description: nullableText(dto.description),
  }
}

export function mapDetail(dto: AuditLogDetailResponse): LogEntry {
  return {
    ...mapListItem(dto),
    userId: nullableText(dto.userId),
    accessIp: nullableText(dto.clientIp),
  }
}

/**
 * LOG-API-UI-DIFF-006 (specs/011-log-management/api-ui-differences.md)
 * 화면: 페이징 세트 — 전체 건수·페이지 이동 (FR-005→FR-024)
 * Swagger: getAuditLogs page(1-based, min 1)·size(≤100)·data.totalElements·totalPages
 * 처리: 응답 페이지 정보를 그대로 옮긴다. 화면은 pageIndex(0-based)+1 로 요청하고 totalCount=totalElements
 * 제한: 클라이언트 정렬·필터 없음 — 현재 페이지 데이터만 보유
 */
export function mapListPage(page: PageResponse<AuditLogListItemResponse>, fallback: { page: number; size: number }): LogListPage {
  if (!Array.isArray(page.items)) throw new MappingError('items', '배열 아님')
  const totalElements = typeof page.totalElements === 'number' ? page.totalElements : page.items.length
  const size = typeof page.size === 'number' && page.size > 0 ? page.size : fallback.size
  return {
    items: page.items.map(mapListItem),
    page: typeof page.page === 'number' ? page.page : fallback.page,
    size,
    totalElements,
    totalPages: typeof page.totalPages === 'number' ? page.totalPages : Math.ceil(totalElements / size),
  }
}
