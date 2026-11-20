/**
 * 관측 > 알람 화면용 ViewModel (specs/010-alarm-management/data-model.md Phase 2).
 * API DTO(api/alarmApi.ts)를 mapper(api/alarmMapper.ts)가 이 타입으로 변환한다.
 * 컴포넌트는 이 타입만 소비한다(FR-029). 발생 이력·정책·마법사 Draft는 서로 다른 타입 계열로 유지한다.
 */

export type AlarmLevel = 'info' | 'warning' | 'critical'
export type AlarmChannel = 'email' | 'sms'
export type TransmissionStatus = 'success' | 'sending' | 'failed'
export type RecipientType = 'person' | 'organization'

// ── 1. 발생 이력 계열 ─────────────────────────────────────────────

/**
 * 알람 확인 상태. 확인 상세(확인자·일시·내용)는 별도 API(getAcknowledgement)라 여기 두지 않는다.
 * 확인은 acknowledge 1종·단방향이며 해제/종료 상태는 없다(ALARM-API-UI-DIFF-032 — AlarmAckModal 참조).
 */
export interface AlarmAckState {
  status: 'unacked' | 'acked'
}

/** 채널 전송 결과 — 개인(단일 상태)과 조직(카운터)의 표현이 다르다(Figma 10:24005) */
export type ChannelResultViewModel =
  | { kind: 'single'; channel: AlarmChannel; status: TransmissionStatus }
  | { kind: 'counts'; channel: AlarmChannel; success: number; sending: number; failed: number }

/** 확장 행 1행 = 전송 이력(delivery) 1건 */
export interface TransmissionEntryViewModel {
  /** API deliveryId — 메시지 상세 조회 키 */
  id: string
  targetName: string
  targetType: RecipientType
  results: ChannelResultViewModel[]
  /** 메시지 열의 이메일/SMS 버튼 — 보유 채널만 노출 */
  messageChannels: AlarmChannel[]
}

/** 발생 이력 행 (Figma 10:22537 컬럼). 전송 이력은 확장 시 별도 조회한다. */
export interface AlarmHistoryItemViewModel {
  /** API alarmId → 문자열 */
  id: string
  occurredAt: Date
  occurredAtText: string
  level: AlarmLevel
  resourceType: string
  resourceName: string
  criterion: string
  observedValue: string
  role: string
  deployZone: string
  policyId: string | null
  policyName: string
  /** 알림 전송 이력 셀 숫자 — API deliveryCount */
  transmissionCount: number
  ack: AlarmAckState
  /**
   * 처리 상태(Swagger enum OPEN|ACKNOWLEDGED|RESOLVED). 누락·미지 값은 null — 활성으로 세지 않는다.
   * 2026-11-19 019 Phase 3(RACK-LAYOUT-API-UI-DIFF-038) 요구로 가산. 010 화면은 사용하지 않는다.
   */
  status: AlarmLifecycleStatus | null
  /** 억제 여부 — 누락은 null */
  inhibited: boolean | null
}

export type AlarmLifecycleStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'

/** 알람 확인 내역 Modal(10:24910) — getAcknowledgement 응답 */
export interface AlarmAckDetailViewModel {
  occurredAtText: string
  level: AlarmLevel
  resourceType: string
  resourceName: string
  criterion: string
  observedValue: string
  ackedAtText: string
  ackedBy: string
  note: string
}

// ── 2. 메시지 상세 계열 (Modal 10:24972~10:25234) ────────────────

/**
 * 전송 대상 1건. API `Recipient`는 targetType·targetId만 제공한다
 * (ALARM-API-UI-DIFF-009 — MessageDetailModal 참조). 이름·주소·결과·일시는 계약에 없어 두지 않는다.
 */
export interface MessageRecipientViewModel {
  id: string
  targetType: RecipientType
}

export interface MessageDetailViewModel {
  policyName: string
  resourceName: string
  channel: AlarmChannel
  targetName: string
  targetType: RecipientType
  /** 조직 변형에만 존재 — 총 대상자 수·성공/실패 카운터 행 (Figma 10:25046) */
  orgSummary: { totalRecipients: number; successCount: number; failedCount: number } | null
  /** messageBody 를 줄 단위로 나눈 것 */
  bodyLines: string[]
  recipients: MessageRecipientViewModel[]
}

// ── 3. 알람 정책 계열 ────────────────────────────────────────────

/** 정책 목록 행 (Figma 10:31004) — 목록 API 응답 범위(알림 방식·수정 일시·설명 없음, DIFF-013) */
export interface AlarmPolicyListItemViewModel {
  id: string
  name: string
  role: string
  deployZone: string
  resourceType: string
  criterion: string
  level: AlarmLevel
  creator: string
  createdAtText: string
}

/** 정책 상세 (하단 패널 상세 탭·상세 페이지 카드) — getPolicy 응답 */
export interface AlarmPolicyViewModel {
  id: string
  alarmType: 'METRIC' | 'LOG'
  name: string
  /** API roleName 원값('' = 없음) — 편집 프리필용. role 은 표시 문자열 */
  roleName: string
  role: string
  /** API areaId 원값('' = 없음) — 편집 프리필용(DIFF-047). deployZone 은 표시 문자열 */
  areaId: string
  deployZone: string
  resourceType: string
  targetScope: 'all' | 'individual'
  criterion: string
  level: AlarmLevel
  channels: AlarmChannel[]
  /** 'Email + SMS' 등 표기 문자열(channels 조합) */
  notifyMethodsText: string
  durationSeconds: number
  creator: string
  createdAtText: string
  updatedAtText: string
  description: string
}

export interface PolicyTargetViewModel {
  id: string
  name: string
  alias: string
  resourceId: string
}

export interface PolicyRecipientViewModel {
  id: string
  name: string
  type: RecipientType
}

// ── 4. 마법사 Draft 계열 (정책 ViewModel과 분리) ─────────────────

export interface DraftRecipient {
  id: string
  name: string
  type: RecipientType
}

/** 마법사 1~3단계 입력 상태 — AlarmPolicyWizardPage 지역 useState로만 산다(FR-023) */
export interface PolicyDraft {
  /** 알람 종류 — API alarmType METRIC|LOG (ALARM-API-UI-DIFF-052: 2026-09-29 사용자 요청으로 로그 알람 선택 허용) */
  kind: AlarmKind
  name: string
  /** API roleName 값(role-candidates.roleName) — 2026-09-29 계약 */
  role: string | null
  /** API areaId 값(area-candidates.areaId, MDC=mdcId | Namespace=TB:{nsId}) — 2026-09-29 계약 */
  deployZone: string | null
  resourceType: string | null
  targetScope: 'all' | 'individual'
  targetIds: string[]
  description: string
  metricType: string | null
  metric: string | null
  threshold: string | null
  operator: string | null
  /** 로그 알람 조건 — Condition.logLevel(enum)·logKeyword. kind 'log' 일 때만 사용 */
  logLevel: AlarmLevel | null
  logKeyword: string
  level: AlarmLevel
  recipients: DraftRecipient[]
  channels: { email: boolean; sms: boolean }
  /** 편집 시 기존 조건 문자열(읽기 전용 참고 — ALARM-API-UI-DIFF-025) */
  sourceCriterion: string | null
  /** 편집(PUT 전체 교체) 시 UI가 편집하지 않는 서버 값 보존 (ALARM-API-UI-DIFF-037) */
  preserve: { durationSeconds: number; targetResourceIds: string[] } | null
}

export type AlarmKind = 'metric' | 'log'

export type WizardMode = 'create' | 'edit'

// ── 5. 수신자 후보 (getRecipientCandidates — 1단 트리) ───────────

export interface OrgTreeNodeViewModel {
  /** API orgId */
  id: string
  name: string
  members: OrgMemberViewModel[]
}

export interface OrgMemberViewModel {
  /** API userId */
  id: string
  name: string
  orgId: string
}

// ── 6. 옵션 ────────────────────────────────────────────────────

export interface OptionItem {
  value: string
  label: string
}

/** 메트릭 카탈로그 (getMetricCatalog) */
export interface MetricCatalogGroupViewModel {
  metricType: string
  metrics: { value: string; label: string; unit: string | null }[]
}
