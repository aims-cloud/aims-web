import { useQuery } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api'
import type { AppliedLogQuery } from '../model/logQuery'
import { fetchAuditLog, fetchAuditLogs } from './auditLogApi'
import { mapDetail, mapListPage, toListParams } from './auditLogMapper'

/**
 * 감사 로그 TanStack Query 훅 (specs/011-log-management/contracts/log-query-contract.md §4).
 * query key 에 결과를 바꾸는 모든 조건(applied 전체)을 넣고, queryFn 의 signal 을 fetch 에 전달해
 * 조건이 빨리 바뀔 때 이전 응답이 새 결과를 덮어쓰지 않게 한다. placeholderData 는 쓰지 않는다.
 */

export const auditLogKeys = {
  all: ['audit-logs'] as const,
  list: (query: AppliedLogQuery) => ['audit-logs', 'list', query] as const,
  detail: (logId: string) => ['audit-logs', 'detail', logId] as const,
}

const NO_RETRY_STATUSES = new Set([401, 403, 404])

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY_STATUSES.has(error.status)) return false
  return failureCount < 1
}

export function useAuditLogList(query: AppliedLogQuery, enabled: boolean) {
  return useQuery({
    queryKey: auditLogKeys.list(query),
    queryFn: ({ signal }) =>
      fetchAuditLogs(toListParams(query), signal).then((page) => mapListPage(page, { page: query.page, size: query.size })),
    enabled,
    retry: shouldRetry,
  })
}

export const LOG_ID_PATTERN = /^\d+$/

export function useAuditLogDetail(logId: string | null) {
  const valid = logId !== null && LOG_ID_PATTERN.test(logId)
  return useQuery({
    queryKey: auditLogKeys.detail(logId ?? ''),
    queryFn: ({ signal }) => fetchAuditLog(logId ?? '', signal).then(mapDetail),
    enabled: valid,
    retry: shouldRetry,
  })
}

export type DetailErrorKind = 'not-found' | 'forbidden' | 'server'

/**
 * LOG-API-UI-DIFF-011 (specs/011-log-management/api-ui-differences.md)
 * 화면: 존재하지 않는 로그 → Not Found 안내(FR-009), 그 외 오류 구분(FR-032)
 * Swagger: 오류 응답 미문서화. 실측(023): 미존재 id 404 + {success:false,message}, 권한 403 빈 body
 * 처리: 404 → not-found, 403 → forbidden(공통 계층이 갱신·재시도 후 남긴 403 = 권한 부족), 그 외 → server
 * 제한: 미인증 403 은 공통 계층이 로그인 이동으로 처리해 여기 도달하지 않는다
 */
export function classifyDetailError(error: unknown): DetailErrorKind {
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
  }
  return 'server'
}
