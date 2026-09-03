import type { SchedulerDraft } from '../types/scheduler'

export interface SchedulerDraftErrors {
  id?: string
  name?: string
  resourceType?: string
  cronExpression?: string
}

interface ValidateOptions {
  mode: 'create' | 'edit'
  /** create의 스케줄 ID 중복 검사용 — 기존 목록 id(data-model §5). */
  existingIds: string[]
}

/**
 * 생성/편집 폼 검증 (FR-014/015, data-model §5).
 * 실행 주기는 공백 구분 6개 또는 7개 필드 형태만 확인한다(Clarifications —
 * 각 필드 구문 해석·다음 실행 시각 계산은 API 범위).
 */
export function validateSchedulerDraft(
  draft: SchedulerDraft,
  { mode, existingIds }: ValidateOptions,
): SchedulerDraftErrors {
  const errors: SchedulerDraftErrors = {}

  if (mode === 'create') {
    const id = draft.id.trim()
    if (id === '') {
      errors.id = '스케줄 ID를 입력해주세요.'
    } else if (existingIds.includes(id)) {
      errors.id = '이미 존재하는 스케줄 ID입니다.'
    }
  }

  if (draft.name.trim() === '') {
    errors.name = '스케줄명을 입력해주세요.'
  }

  if (draft.resourceType === '') {
    errors.resourceType = '리소스 종류를 선택해주세요.'
  }

  const cron = draft.cronExpression.trim()
  if (cron === '') {
    errors.cronExpression = '실행 주기를 입력해주세요.'
  } else {
    const fieldCount = cron.split(/\s+/).length
    if (fieldCount !== 6 && fieldCount !== 7) {
      errors.cronExpression = '실행 주기는 공백으로 구분된 6개 또는 7개 필드여야 합니다.'
    }
  }

  return errors
}

/** 빈 생성 폼 초기값 — Switch 기본 OFF(Figma, FR-014). */
export function emptySchedulerDraft(): SchedulerDraft {
  return {
    id: '',
    name: '',
    resourceType: '',
    cronExpression: '',
    autoRun: false,
    enabled: false,
    description: '',
  }
}
