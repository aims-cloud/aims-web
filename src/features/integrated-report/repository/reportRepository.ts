import type { IntegratedReport, ReportDraft } from '../types/report'

/**
 * 보고서 데이터 경계 (specs/012 contracts C-1).
 * 동기 인터페이스 + 구독 — 가짜 Promise·지연·네트워크 흉내를 만들지 않는다(FR-021).
 * API 전환 시 이 인터페이스를 async로 바꾸고 TanStack Query를 붙이는 것은 그 시점의 변경.
 * 생성/수정/삭제는 세션 메모리에서만 반영되며 새로고침 유지는 보장하지 않는다.
 */
export interface ReportRepository {
  /** 안정 스냅샷 — 변경 전까지 같은 배열 참조를 반환한다(useSyncExternalStore 요건) */
  listReports(): IntegratedReport[]
  getReportById(id: string): IntegratedReport | null
  /** draft는 validateDraft 통과 상태를 전제한다 — 새 보고서를 목록 맨 앞에 추가 */
  createReport(draft: ReportDraft): IntegratedReport
  /** 메타 정보만 갱신하고 문서 본문은 유지한다(spec Assumption). 미존재 시 null */
  updateReport(id: string, draft: ReportDraft): IntegratedReport | null
  removeReport(id: string): void
  subscribe(listener: () => void): () => void
}
