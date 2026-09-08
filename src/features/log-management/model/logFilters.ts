/**
 * 기간 유효성 (FR-011·FR-026).
 * Phase 1 의 클라이언트 필터(matchesLogFilter)는 서버 필터로 대체되어 제거됐다(specs/011 Phase 2, DIFF-005).
 *
 * LOG-API-UI-DIFF-013 (specs/011-log-management/api-ui-differences.md)
 * 화면: 시작>종료면 조회하지 않고 오류 상태 표시
 * Swagger: from>to 일 때 서버 동작 미기재
 * 처리: 클라이언트에서 사전 판정해 요청 자체를 보내지 않는다(query enabled=false)
 * 제한: 서버 동작에 의존하지 않으므로 실측 불필요
 */
export function isValidRange(rangeStart: string | null, rangeEnd: string | null): boolean {
  if (rangeStart === null || rangeEnd === null) return true
  return rangeStart <= rangeEnd
}
