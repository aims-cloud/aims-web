/**
 * 관측 > 로그 관리 화면용 ViewModel (specs/011-log-management/data-model.md).
 * 실제 API 계약이 아니다(FR-020). repository 경계(FR-021)는 이 타입만 노출한다.
 */

/** 결과 상태 — 문자열 직접 비교 금지(union) */
export type LogResult = 'success' | 'failure' | 'inProgress'

/** 작업 감사 로그 1건 (Figma 10:37545 컬럼 + 10:40760 상세 항목) */
export interface LogEntry {
  id: string
  /** 생성 일시 — 정렬·표시용. 'YYYY. MM. DD HH:mm:ss' 고정 문자열 */
  createdAtText: string
  /** ISO 'YYYY-MM-DD' — 기간 필터 비교용(fixture에 병기, 010 listFilters 선례) */
  createdDate: string
  /** 완료 일시 — 진행중이면 null → "-" */
  completedAtText: string | null
  userId: string
  userDisplayName: string
  /** 화면 — 없으면 null → "-" */
  screen: string | null
  /** 접속 IP — 상세·하단 패널 전용(목록 컬럼·검색 대상 아님) */
  accessIp: string
  action: string
  content: string
  result: LogResult
  /** 설명 — 없으면 null → "-" */
  description: string | null
}
