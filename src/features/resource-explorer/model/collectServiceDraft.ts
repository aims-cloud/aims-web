import type { CollectServiceRequestDto } from '../api/resourceExplorerApi'
import type { DiscoveredServiceViewModel, ServiceDetailViewModel, ValidationIssueViewModel } from '../types/explorer'

/**
 * 수집 서비스 추가·편집 위저드 draft (RESOURCE-EXPLORER-UI-DESIGN-013, Figma 10:51885~52243).
 * draft는 위저드 페이지의 지역 상태로만 살고 라우트 이탈 시 폐기된다(010 FR-023 준용).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-034: 검증(`validate`) 성공 = 3단계 진입만, 저장 성공 = "설정 저장"(수집 시작 아님).
 * 클라이언트 검증은 계약 설명이 명시한 규칙만 — "로그 또는 트레이스 수집 중 하나 이상", 로그 경로·트레이스 포트 필수(활성 시). 그 외는 서버 `issues`.
 */
export interface CollectServiceDraft {
  serviceName: string | null
  description: string
  logEnabled: boolean
  syslogEnabled: boolean
  /** 입력 순서 유지, 빈 문자열은 전송 시 제외 */
  logPaths: string[]
  traceEnabled: boolean
  tracePorts: number[]
}

export const EMPTY_COLLECT_DRAFT: CollectServiceDraft = {
  serviceName: null,
  description: '',
  logEnabled: true,
  syslogEnabled: false,
  logPaths: [''],
  traceEnabled: false,
  tracePorts: [],
}

export type CollectDraftField = 'serviceName' | 'collection' | 'logPaths' | 'tracePorts'

export interface CollectDraftError {
  field: CollectDraftField
  message: string
}

/** 1단계: 탐지 서비스 선택 → draft 초기값(설명·포트는 탐지 값에서 프리필) */
export function draftFromDiscovered(draft: CollectServiceDraft, service: DiscoveredServiceViewModel): CollectServiceDraft {
  return {
    ...draft,
    serviceName: service.serviceName,
    description: service.description ?? '',
    // 수집 가능 유형(capabilities)에 따라 토글 기본값 — 원문 문자열 포함 여부만 판단(enum 미기재)
    logEnabled: service.capabilities.length === 0 ? true : service.capabilities.some((cap) => /log/i.test(cap)),
    traceEnabled: service.capabilities.some((cap) => /trace/i.test(cap)),
    tracePorts: service.port === null ? draft.tracePorts : Array.from(new Set([...draft.tracePorts, service.port])),
  }
}

/** 편집 프리필 — 목록 행의 logCollection·traceCollection */
export function draftFromDetail(detail: ServiceDetailViewModel): CollectServiceDraft {
  return {
    serviceName: detail.serviceName,
    description: detail.description ?? '',
    logEnabled: detail.logEnabled,
    syslogEnabled: detail.syslogEnabled,
    logPaths: detail.logPaths.length === 0 ? [''] : detail.logPaths,
    traceEnabled: detail.traceEnabled,
    tracePorts: detail.tracePorts,
  }
}

const cleanPaths = (paths: string[]) => paths.map((path) => path.trim()).filter((path) => path !== '')

/** 단계별 클라이언트 검증(계약 설명 규칙만) */
export function validateStep(step: number, draft: CollectServiceDraft): CollectDraftError[] {
  const errors: CollectDraftError[] = []
  if (step === 0 && draft.serviceName === null) errors.push({ field: 'serviceName', message: '서비스를 선택해주세요.' })
  if (step === 1) {
    if (!draft.logEnabled && !draft.traceEnabled) {
      errors.push({ field: 'collection', message: '로그 또는 트레이스 수집 중 하나 이상을 사용해야 합니다.' })
    }
    if (draft.logEnabled && cleanPaths(draft.logPaths).length === 0) errors.push({ field: 'logPaths', message: '로그 경로를 하나 이상 입력해주세요.' })
    if (draft.traceEnabled && draft.tracePorts.length === 0) errors.push({ field: 'tracePorts', message: '트레이스 포트를 하나 이상 선택해주세요.' })
  }
  return errors
}

/** 계약 body — 필드 추가 없음 */
export function toCollectServiceRequest(draft: CollectServiceDraft): CollectServiceRequestDto | null {
  if (draft.serviceName === null) return null
  return {
    serviceName: draft.serviceName,
    description: draft.description.trim() === '' ? undefined : draft.description.trim(),
    logCollection: { enabled: draft.logEnabled, syslogEnabled: draft.logEnabled && draft.syslogEnabled, logPaths: draft.logEnabled ? cleanPaths(draft.logPaths) : [] },
    traceCollection: { enabled: draft.traceEnabled, ports: draft.traceEnabled ? draft.tracePorts : [] },
  }
}

/**
 * 서버 `issues[].field`(원문) → 입력 필드. 계약에 field 값 집합이 없어 문자열 포함으로 매칭하고, 실패한 항목은 상단 목록(field null)에 남긴다.
 */
export function mapServerIssues(issues: ValidationIssueViewModel[]): { fieldErrors: CollectDraftError[]; unmapped: string[] } {
  const fieldErrors: CollectDraftError[] = []
  const unmapped: string[] = []
  for (const issue of issues) {
    const field = issue.field ?? ''
    if (/logPath/i.test(field)) fieldErrors.push({ field: 'logPaths', message: issue.message })
    else if (/port/i.test(field)) fieldErrors.push({ field: 'tracePorts', message: issue.message })
    else if (/serviceName/i.test(field)) fieldErrors.push({ field: 'serviceName', message: issue.message })
    else if (/collection|enabled/i.test(field)) fieldErrors.push({ field: 'collection', message: issue.message })
    else unmapped.push(field === '' ? issue.message : `${field}: ${issue.message}`)
  }
  return { fieldErrors, unmapped }
}
