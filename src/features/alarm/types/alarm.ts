/**
 * 관측 > 알람 화면용 ViewModel (specs/010-alarm-management/data-model.md).
 * 실제 API 계약이 아니다 — endpoint·서버 필드를 암시하지 않는다(FR-025).
 * 발생 이력·정책·마법사 Draft는 서로 다른 타입 계열로 유지한다.
 */

export type AlarmLevel = 'info' | 'warning' | 'critical'
export type AlarmChannel = 'email' | 'sms'
export type TransmissionStatus = 'success' | 'sending' | 'failed'
export type RecipientType = 'person' | 'organization'

// ── 1. 발생 이력 계열 ─────────────────────────────────────────────

/** 알람 확인 상태 — 확인 여부에 따라 셀 버튼과 Modal이 달라진다(R-05) */
export type AlarmAckState =
  | { status: 'unacked' }
  | { status: 'acked'; ackedAtText: string; ackedBy: string; note: string }

/** 채널 전송 결과 — 개인(단일 상태)과 조직(카운터)의 표현이 다르다(Figma 10:24005) */
export type ChannelResultViewModel =
  | { kind: 'single'; channel: AlarmChannel; status: TransmissionStatus }
  | { kind: 'counts'; channel: AlarmChannel; success: number; sending: number; failed: number }

/** 확장 행 1행 = 수신 대상 1건 */
export interface TransmissionEntryViewModel {
  id: string
  targetName: string
  targetType: RecipientType
  results: ChannelResultViewModel[]
  /** 메시지 열의 이메일/SMS 버튼 — 보유 채널만 노출 */
  messageChannels: AlarmChannel[]
}

/** 발생 이력 행 (Figma 10:22537 컬럼) */
export interface AlarmHistoryItemViewModel {
  id: string
  occurredAtText: string
  level: AlarmLevel
  resourceType: string
  resourceName: string
  criterion: string
  observedValue: string
  role: string
  deployZone: string
  policyName: string
  transmissionCount: number
  ack: AlarmAckState
  transmissions: TransmissionEntryViewModel[]
}

// ── 2. 메시지 상세 계열 (Modal 10:24972~10:25234) ────────────────

export interface MessageRecipientViewModel {
  id: string
  name: string
  loginId: string
  /** 이메일 주소 또는 전화번호 (channel에 따름) */
  address: string
  status: TransmissionStatus
  /** 미전송이면 '-' */
  sentAtText: string
  /** 실패 시 ⓘ 툴팁 내용 */
  failReason: string | null
}

export interface MessageDetailViewModel {
  policyName: string
  resourceName: string
  channel: AlarmChannel
  targetName: string
  targetType: RecipientType
  /** 조직 변형에만 존재 — 총 대상자 수·성공/실패 카운터 행 (Figma 10:25046) */
  orgSummary: { totalRecipients: number; successCount: number; failedCount: number } | null
  subject: string
  bodyLines: string[]
  recipients: MessageRecipientViewModel[]
}

// ── 3. 알람 정책 계열 ────────────────────────────────────────────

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

/** 정책 목록 행 + 상세 (Figma 10:31004 · 10:35625) */
export interface AlarmPolicyViewModel {
  id: string
  name: string
  role: string
  deployZone: string
  resourceType: string
  criterion: string
  level: AlarmLevel
  /** 목록·상세 표기 문자열 ('Email + SMS' 등 — Figma 원문 유지) */
  notifyMethodsText: string
  creator: string
  createdAtText: string
  updatedAtText: string
  description: string
  targets: PolicyTargetViewModel[]
  recipients: PolicyRecipientViewModel[]
}

// ── 4. 마법사 Draft 계열 (정책 ViewModel과 분리) ─────────────────

export interface DraftRecipient {
  id: string
  name: string
  type: RecipientType
}

/** 마법사 1~3단계 입력 상태 — AlarmPolicyWizardPage 지역 useState로만 산다(FR-023) */
export interface PolicyDraft {
  /** 알람 종류 — 메트릭 알람만 선택 가능(Figma 24:74640, 로그 알람 비활성) */
  kind: 'metric'
  name: string
  role: string | null
  deployZone: string | null
  resourceType: string | null
  targetScope: 'all' | 'individual'
  targetIds: string[]
  description: string
  metricType: string | null
  metric: string | null
  threshold: string | null
  operator: string | null
  level: AlarmLevel
  recipients: DraftRecipient[]
  channels: { email: boolean; sms: boolean }
}

export type WizardMode = 'create' | 'edit' | 'clone'

// ── 5. 전송 설정 조직 fixture ────────────────────────────────────

export interface OrgTreeNodeViewModel {
  id: string
  name: string
  /** 회사 > 본부 > 팀 (팀 = leaf) */
  children?: OrgTreeNodeViewModel[]
}

export interface OrgMemberViewModel {
  id: string
  name: string
  teamId: string
}

// ── 6. 필터·옵션 ────────────────────────────────────────────────

export interface OptionItem {
  value: string
  label: string
}

export type HistorySearchColumn = 'resourceName' | 'policyName' | null
export type PolicySearchColumn = 'name' | 'creator' | null
