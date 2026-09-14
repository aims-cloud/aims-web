import type { SchedulerDraft } from '../types/scheduler'

export interface SchedulerDraftErrors {
  scheduleKey?: string
  name?: string
  resourceType?: string
  cronExpression?: string
  description?: string
}

/** SCHEDULER-API-UI-DIFF-012: ScheduleRequest.scheduleId description "영문·숫자로 시작하는 영문·숫자·_ . - 50자 이내" */
export const SCHEDULE_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/
export const NAME_MAX = 100
export const DESCRIPTION_MAX = 300
export const CRON_MAX = 120
/** SCHEDULER-API-UI-DIFF-013: Quartz 6필드(초 분 시 일 월 요일) — 연도(7번째) 필드는 서버 400 */
export const CRON_FIELD_COUNT = 6

/**
 * 생성/편집 폼 검증 — **계약 문면에 기재된 규칙만** 적용한다(FR-015 개정).
 * SCHEDULER-API-UI-DIFF-012: 스케줄 ID 형식·길이, 스케줄명 100자, 설명 300자. 중복은 서버 409(클라이언트 전체 목록 없음).
 * SCHEDULER-API-UI-DIFF-013: 실행 주기는 공백 구분 6필드·120자만 확인한다. 각 필드 구문·최소 간격 60초·일/요일 동시 지정·KST 해석은
 *   서버(`validateCron` 미리보기 + create/update 400)가 판정한다 — 필드 수가 맞아도 유효한 cron으로 보장하지 않는다.
 */
export function validateSchedulerDraft(draft: SchedulerDraft, mode: 'create' | 'edit'): SchedulerDraftErrors {
  const errors: SchedulerDraftErrors = {}

  if (mode === 'create') {
    const key = draft.scheduleKey.trim()
    if (key === '') {
      errors.scheduleKey = '스케줄 ID를 입력해주세요.'
    } else if (!SCHEDULE_KEY_PATTERN.test(key)) {
      errors.scheduleKey = '영문·숫자로 시작하는 영문·숫자·_ . - 50자 이내로 입력해주세요.'
    }
  }

  const name = draft.name.trim()
  if (name === '') {
    errors.name = '스케줄명을 입력해주세요.'
  } else if (name.length > NAME_MAX) {
    errors.name = `스케줄명은 ${NAME_MAX}자 이내여야 합니다.`
  }

  if (draft.resourceType === '') {
    errors.resourceType = '리소스 종류를 선택해주세요.'
  }

  const cron = draft.cronExpression.trim()
  if (cron === '') {
    errors.cronExpression = '실행 주기를 입력해주세요.'
  } else if (cron.length > CRON_MAX) {
    errors.cronExpression = `실행 주기는 ${CRON_MAX}자 이내여야 합니다.`
  } else if (cron.split(/\s+/).length !== CRON_FIELD_COUNT) {
    errors.cronExpression = '실행 주기는 공백으로 구분된 6개 필드여야 합니다(연도 필드 미지원).'
  }

  if (draft.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `설명은 ${DESCRIPTION_MAX}자 이내여야 합니다.`
  }

  return errors
}

/** 빈 생성 폼 초기값 — Switch 기본 OFF(Figma, FR-014). 서버 기본 enabled true에 의존하지 않고 항상 명시 전송(DIFF-011) */
export function emptySchedulerDraft(): SchedulerDraft {
  return {
    scheduleKey: '',
    name: '',
    resourceType: '',
    cronExpression: '',
    autoRun: false,
    enabled: false,
    description: '',
  }
}
