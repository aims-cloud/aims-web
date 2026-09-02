import type { IntegratedReport, ReportDraft } from '../types/report'

/**
 * 생성/수정 폼 검증 (FR-012, research R-10).
 * 7필드 필수 + 대상 1개 이상 + 시작일 ≤ 종료일.
 * Figma에 없는 제목 길이·문자 형식 규칙은 추가하지 않는다.
 */
export type DraftErrorField =
  | 'kind'
  | 'frequency'
  | 'period'
  | 'title'
  | 'resourceType'
  | 'targetIds'
  | 'includeCharts'

export type DraftErrors = Partial<Record<DraftErrorField, string>>

export function validateDraft(draft: ReportDraft): DraftErrors {
  const errors: DraftErrors = {}
  if (draft.kind === null) errors.kind = '종류를 선택해주세요.'
  if (draft.frequency === null) errors.frequency = '주기를 선택해주세요.'
  if (draft.startDate === null || draft.endDate === null) {
    errors.period = '기간을 선택해주세요.'
  } else if (draft.startDate.getTime() > draft.endDate.getTime()) {
    errors.period = '시작일은 종료일보다 늦을 수 없습니다.'
  }
  if (draft.title.trim() === '') errors.title = '제목을 입력해주세요.'
  if (draft.resourceType === null) errors.resourceType = '유형을 선택해주세요.'
  if (draft.targetIds.length === 0) errors.targetIds = '대상을 1개 이상 선택해주세요.'
  if (draft.includeCharts === null) errors.includeCharts = '차트 포함 여부를 선택해주세요.'
  return errors
}

export function isDraftValid(draft: ReportDraft): boolean {
  return Object.keys(validateDraft(draft)).length === 0
}

/** 카드 검색 — 보고서 제목 부분 일치, 대소문자 무시 (FR-003, 검색 대상은 제목만) */
export function matchesReportTitle(report: IntegratedReport, keyword: string): boolean {
  const trimmed = keyword.trim().toLowerCase()
  if (trimmed === '') return true
  return report.title.toLowerCase().includes(trimmed)
}
