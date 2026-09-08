import { apiClient } from '../../../shared/api'

/**
 * 감사 로그 API (specs/011-log-management/contracts/api-contract.md §2·§3).
 *
 * LOG-API-UI-DIFF-012 (specs/011-log-management/api-ui-differences.md)
 * 화면: 인증 요구사항 없음(011 범위 밖)
 * Swagger: 전역 Bearer JWT. 미인증 403 빈 body
 * 처리: 공통 apiClient(023)가 토큰 주입·갱신·인증 실패 처리를 담당 — 이 모듈은 토큰을 다루지 않는다
 * 제한: 감사 로그 endpoint 는 유효 ADMIN 토큰에도 403 (DIFF-016, 백엔드 권한 설정) — 화면은 권한 오류로 표시
 *
 * LOG-API-UI-DIFF-010
 * 화면: 값 없는 필드 "-"
 * Swagger: 응답 스키마에 required·nullable 선언 없음
 * 처리: 모든 DTO 필드를 optional 로 선언하고 mapper 가 필수 키 누락을 MappingError 로 승격
 * 제한: 어떤 필드가 실제로 null 이 오는지는 실측 전(DIFF-016 으로 실측 불가)
 */

export interface PageResponse<T> {
  items?: T[]
  page?: number
  size?: number
  totalElements?: number
  totalPages?: number
}

export interface AuditLogListItemResponse {
  logId?: number
  startedAt?: string
  completedAt?: string | null
  userName?: string
  screen?: string | null
  action?: string
  content?: string
  /** 문서 enum SUCCESS | FAILURE — 미지 값 대비 string 으로 받고 mapper 가 판정(DIFF-001) */
  result?: string
  description?: string | null
}

export interface AuditLogDetailResponse extends AuditLogListItemResponse {
  userId?: string
  clientIp?: string
}

export interface AuditLogListParams {
  keyword?: string
  from?: string
  to?: string
  page: number
  size: number
  sort?: string
}

const LIST_PATH = '/api/v1/monitoring/portal-logs'

/** GET /api/v1/monitoring/portal-logs (getAuditLogs). envelope data 를 반환(023 apiClient 계약) */
export function fetchAuditLogs(params: AuditLogListParams, signal?: AbortSignal) {
  return apiClient.get<PageResponse<AuditLogListItemResponse>>(LIST_PATH, { params: { ...params }, signal })
}

/** GET /api/v1/monitoring/portal-logs/{logId} (getAuditLog). logId 는 호출 전 정수 문자열임을 보장한다(DIFF-009) */
export function fetchAuditLog(logId: string, signal?: AbortSignal) {
  return apiClient.get<AuditLogDetailResponse>(`${LIST_PATH}/${encodeURIComponent(logId)}`, { signal })
}
