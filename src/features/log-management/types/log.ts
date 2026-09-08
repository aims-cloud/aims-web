/**
 * 관측 > 로그 관리 화면용 ViewModel (specs/011-log-management/data-model.md Phase 2).
 * API DTO(api/auditLogApi.ts)를 mapper 가 이 타입으로 변환한다. 컴포넌트는 이 타입만 소비한다(FR-021·023).
 */

/**
 * 결과 상태 — 문자열 직접 비교 금지(union).
 * LOG-API-UI-DIFF-001 (specs/011-log-management/api-ui-differences.md)
 * 화면: 결과 Badge (Phase 1 은 성공·실패·진행중 3종)
 * Swagger: getAuditLogs/getAuditLog result enum SUCCESS | FAILURE
 * 처리: 2종으로 축소(2026-09-08 clarify). 완료 일시 없음은 "-" 로만 표기, 진행중 파생 금지
 * 제한: 서버 enum 확장 시 mapper.mapResult 와 이 union 을 함께 갱신
 */
export type LogResult = 'success' | 'failure'

/** 작업 감사 로그 1건 (Figma 10:37545 컬럼 + 10:40760 상세 항목) */
export interface LogEntry {
  /** API logId(int64) → 문자열 (LOG-API-UI-DIFF-009). 라우트 :logId · Table getRowId */
  id: string
  /** 생성 일시 표시용 'YYYY. MM. DD HH:mm:ss' (브라우저 로컬) */
  createdAtText: string
  /** 생성 일시 원본 — 표시 재계산용(문자열 재파싱 금지) */
  createdAt: Date
  /** 완료 일시 — 없으면 null → "-" */
  completedAtText: string | null
  userDisplayName: string
  /** 사용자 ID — 상세 응답에만 존재(LOG-API-UI-DIFF-002). 목록 항목은 null */
  userId: string | null
  /** 화면 — 없으면 null → "-" */
  screen: string | null
  /** 접속 IP — 상세 응답에만 존재(LOG-API-UI-DIFF-002). 목록 항목은 null */
  accessIp: string | null
  action: string
  content: string
  result: LogResult
  /** 설명 — 없으면 null → "-" */
  description: string | null
}

/** 서버 페이지 응답을 화면 모델로 옮긴 것 (LOG-API-UI-DIFF-006) */
export interface LogListPage {
  items: LogEntry[]
  /** API 1-based */
  page: number
  size: number
  totalElements: number
  totalPages: number
}
