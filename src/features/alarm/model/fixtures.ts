import type {
  AlarmChannel,
  AlarmHistoryItemViewModel,
  AlarmPolicyViewModel,
  MessageDetailViewModel,
  MessageRecipientViewModel,
  OptionItem,
  OrgMemberViewModel,
  OrgTreeNodeViewModel,
  TransmissionEntryViewModel,
} from '../types/alarm'

/**
 * 관측 > 알람 mock fixture — 화면용 ViewModel 고정 데이터(FR-025~027).
 * 날짜·전송 상태는 전부 고정 값이며 세션 중에도 변하지 않는다(순수 UI 데모).
 * 표본 텍스트는 Figma 원문을 재사용한다(10:22537·10:24847·10:31004 등).
 */

// ── 필터 옵션 ────────────────────────────────────────────────────

export const LEVEL_FILTER_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'critical', label: '심각' },
  { value: 'warning', label: '주의' },
  { value: 'info', label: '정보' },
]

export const ROLE_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'Project A', label: 'Project A' },
  { value: 'Project B', label: 'Project B' },
  { value: 'Project C', label: 'Project C' },
]

export const ZONE_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'Credential 1', label: 'Credential 1' },
  { value: 'Credential 2', label: 'Credential 2' },
]

/** 기간 프리셋 — Figma에 옵션 목록 미정의라 fixture 기본값(발생 일시 문자열 prefix 매칭) */
export const PERIOD_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: '2026. 03.', label: '2026년 3월' },
  { value: '2026. 02.', label: '2026년 2월' },
]

export const HISTORY_SEARCH_COLUMN_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'resourceName', label: '대상 자원' },
  { value: 'policyName', label: '정책명' },
]

export const POLICY_SEARCH_COLUMN_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '정책명' },
  { value: 'creator', label: '생성자' },
]

// ── 마법사 옵션 ──────────────────────────────────────────────────

export const RESOURCE_TYPE_OPTIONS: OptionItem[] = [
  { value: 'node', label: '노드' },
  { value: 'vm', label: '가상머신' },
  { value: 'gpu', label: 'GPU' },
]

export const WIZARD_ROLE_OPTIONS: OptionItem[] = ROLE_OPTIONS.filter((o) => o.value !== 'all')
export const WIZARD_ZONE_OPTIONS: OptionItem[] = ZONE_OPTIONS.filter((o) => o.value !== 'all')

export const TARGET_OPTIONS: OptionItem[] = Array.from({ length: 8 }, (_, i) => {
  const name = `node 0${i + 1}`
  return { value: name, label: name }
})

export const METRIC_TYPE_OPTIONS: OptionItem[] = [
  { value: 'CPU', label: 'CPU' },
  { value: 'Memory', label: 'Memory' },
  { value: 'File System', label: 'File System' },
]

export const METRIC_OPTIONS: Record<string, OptionItem[]> = {
  CPU: [
    { value: 'CPU Used(%)', label: 'CPU Used(%)' },
    { value: 'CPU Utilization', label: 'CPU Utilization' },
  ],
  Memory: [
    { value: 'Memory Used(%)', label: 'Memory Used(%)' },
    { value: 'Memory Available(GB)', label: 'Memory Available(GB)' },
  ],
  'File System': [
    { value: 'FS Used(%)', label: 'FS Used(%)' },
    { value: 'Inode Used(%)', label: 'Inode Used(%)' },
  ],
}

export const THRESHOLD_OPTIONS: OptionItem[] = ['60', '70', '80', '90'].map((v) => ({
  value: v,
  label: v,
}))

export const OPERATOR_OPTIONS: OptionItem[] = [
  { value: '초과', label: '초과' },
  { value: '이상', label: '이상' },
  { value: '미만', label: '미만' },
  { value: '이하', label: '이하' },
]

export const PREVIEW_PERIOD_OPTIONS: OptionItem[] = [
  { value: '5m', label: '최근 5분' },
  { value: '1h', label: '최근 1시간' },
]

/** 2단계 미리보기 고정 시계열 (Figma 24:74245 — 12.09~12.13, 0~100) */
export const PREVIEW_SERIES: { time: string; value: number }[] = [
  { time: '12.09', value: 42 },
  { time: '12.10', value: 55 },
  { time: '12.11', value: 48 },
  { time: '12.12', value: 71 },
  { time: '12.13', value: 63 },
]

// ── 발생 이력 fixture ────────────────────────────────────────────

/** 개인 대상 전송 내역 (Figma 10:24011~ 표본) */
const personEntry = (
  id: string,
  name: string,
  results: TransmissionEntryViewModel['results'],
  messageChannels: AlarmChannel[],
): TransmissionEntryViewModel => ({ id, targetName: name, targetType: 'person', results, messageChannels })

const orgEntry = (
  id: string,
  name: string,
  results: TransmissionEntryViewModel['results'],
  messageChannels: AlarmChannel[],
): TransmissionEntryViewModel => ({ id, targetName: name, targetType: 'organization', results, messageChannels })

const TRANSMISSIONS_FULL: TransmissionEntryViewModel[] = [
  personEntry(
    'tr-1',
    '홍길동(gildong_hong)',
    [
      { kind: 'single', channel: 'email', status: 'success' },
      { kind: 'single', channel: 'sms', status: 'success' },
    ],
    ['email', 'sms'],
  ),
  personEntry(
    'tr-2',
    '홍길동(gildong_hong)',
    [
      { kind: 'single', channel: 'email', status: 'success' },
      { kind: 'single', channel: 'sms', status: 'failed' },
    ],
    ['email'],
  ),
  personEntry(
    'tr-3',
    '홍길동(gildong_hong)',
    [
      { kind: 'single', channel: 'email', status: 'sending' },
      { kind: 'single', channel: 'sms', status: 'success' },
    ],
    ['sms'],
  ),
  orgEntry(
    'tr-4',
    '클라우드 기획팀',
    [
      { kind: 'single', channel: 'email', status: 'success' },
      { kind: 'single', channel: 'sms', status: 'success' },
    ],
    ['email', 'sms'],
  ),
  orgEntry(
    'tr-5',
    '클라우드 디자인팀',
    [
      { kind: 'counts', channel: 'email', success: 99, sending: 0, failed: 0 },
      { kind: 'counts', channel: 'sms', success: 0, sending: 99, failed: 99 },
    ],
    ['email', 'sms'],
  ),
]

const TRANSMISSIONS_SHORT: TransmissionEntryViewModel[] = [
  personEntry('tr-6', '김철수(cheolsu_kim)', [{ kind: 'single', channel: 'email', status: 'success' }], ['email']),
  orgEntry(
    'tr-7',
    '클라우드 기획팀',
    [{ kind: 'counts', channel: 'email', success: 12, sending: 1, failed: 2 }],
    ['email'],
  ),
]

interface HistorySeed {
  id: string
  occurredAtText: string
  level: AlarmHistoryItemViewModel['level']
  resourceType: string
  resourceName: string
  criterion: string
  observedValue: string
  role: string
  deployZone: string
  policyName: string
  acked: boolean
  transmissions: TransmissionEntryViewModel[]
}

const HISTORY_SEEDS: HistorySeed[] = [
  { id: 'h-01', occurredAtText: '2026. 03. 16 12:35:40', level: 'info', resourceType: '노드', resourceName: 'node 01', criterion: 'CPU Used > 80%', observedValue: '92%', role: 'Project A', deployZone: 'Credential 1', policyName: 'alarm 01', acked: false, transmissions: TRANSMISSIONS_FULL },
  { id: 'h-02', occurredAtText: '2026. 03. 15 09:12:03', level: 'critical', resourceType: '노드', resourceName: 'node 02', criterion: 'Memory Used > 80%', observedValue: '95%', role: 'Project A', deployZone: 'Credential 1', policyName: 'alarm 02', acked: true, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-03', occurredAtText: '2026. 03. 14 18:44:21', level: 'warning', resourceType: '가상머신', resourceName: 'vm 01', criterion: 'FS Used > 70%', observedValue: '78%', role: 'Project B', deployZone: 'Credential 2', policyName: 'alarm 03', acked: false, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-04', occurredAtText: '2026. 03. 13 07:02:55', level: 'critical', resourceType: '노드', resourceName: 'node 03', criterion: 'CPU Used > 90%', observedValue: '97%', role: 'Project B', deployZone: 'Credential 1', policyName: 'alarm 01', acked: true, transmissions: TRANSMISSIONS_FULL },
  { id: 'h-05', occurredAtText: '2026. 03. 12 22:18:34', level: 'info', resourceType: 'GPU', resourceName: 'gpu 01', criterion: 'GPU Util > 80%', observedValue: '84%', role: 'Project C', deployZone: 'Credential 2', policyName: 'alarm 04', acked: false, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-06', occurredAtText: '2026. 03. 11 11:30:00', level: 'warning', resourceType: '노드', resourceName: 'node 04', criterion: 'Memory Used > 70%', observedValue: '75%', role: 'Project A', deployZone: 'Credential 2', policyName: 'alarm 02', acked: false, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-07', occurredAtText: '2026. 03. 10 12:43:40', level: 'info', resourceType: '노드', resourceName: 'node 01', criterion: 'CPU Used > 80%', observedValue: '92%', role: 'Project A', deployZone: 'Credential 1', policyName: 'alarm 01', acked: true, transmissions: TRANSMISSIONS_FULL },
  { id: 'h-08', occurredAtText: '2026. 03. 08 15:21:09', level: 'critical', resourceType: '가상머신', resourceName: 'vm 02', criterion: 'FS Used > 90%', observedValue: '93%', role: 'Project C', deployZone: 'Credential 1', policyName: 'alarm 03', acked: false, transmissions: TRANSMISSIONS_FULL },
  { id: 'h-09', occurredAtText: '2026. 03. 05 04:59:47', level: 'info', resourceType: '노드', resourceName: 'node 05', criterion: 'CPU Used > 80%', observedValue: '81%', role: 'Project B', deployZone: 'Credential 2', policyName: 'alarm 04', acked: false, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-10', occurredAtText: '2026. 02. 27 20:10:12', level: 'warning', resourceType: 'GPU', resourceName: 'gpu 02', criterion: 'GPU Mem > 80%', observedValue: '88%', role: 'Project C', deployZone: 'Credential 2', policyName: 'alarm 04', acked: true, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-11', occurredAtText: '2026. 02. 20 13:33:26', level: 'info', resourceType: '노드', resourceName: 'node 06', criterion: 'CPU Used > 80%', observedValue: '86%', role: 'Project A', deployZone: 'Credential 1', policyName: 'alarm 02', acked: false, transmissions: TRANSMISSIONS_SHORT },
  { id: 'h-12', occurredAtText: '2026. 02. 15 06:47:58', level: 'critical', resourceType: '노드', resourceName: 'node 07', criterion: 'Memory Used > 90%', observedValue: '96%', role: 'Project B', deployZone: 'Credential 2', policyName: 'alarm 03', acked: false, transmissions: TRANSMISSIONS_FULL },
]

export const ALARM_HISTORY: AlarmHistoryItemViewModel[] = HISTORY_SEEDS.map((seed) => ({
  id: seed.id,
  occurredAtText: seed.occurredAtText,
  level: seed.level,
  resourceType: seed.resourceType,
  resourceName: seed.resourceName,
  criterion: seed.criterion,
  observedValue: seed.observedValue,
  role: seed.role,
  deployZone: seed.deployZone,
  policyName: seed.policyName,
  transmissionCount: seed.transmissions.length === 5 ? 35 : 12,
  ack: seed.acked
    ? {
        status: 'acked',
        ackedAtText: '2026. 03. 10 12:43:40',
        ackedBy: 'superadmin',
        note: '확인 내용이 들어갑니다. 확인 내용이 들어갑니다.',
      }
    : { status: 'unacked' },
  transmissions: seed.transmissions,
}))

// ── 메시지 상세 fixture ──────────────────────────────────────────

/** Email 본문 템플릿 (Figma 10:24972 원문) */
const EMAIL_SUBJECT = '[TabCloudit 알림] {metric_name} 모니터링 알람 발생 안내'
const EMAIL_BODY: string[] = [
  '안녕하세요.',
  '모니터링 중인 대상 자원에서 알람이 발생했습니다.',
  '',
  '정책명: {정책명}',
  '대상 자원: {자원명}',
  '메트릭: {메트릭}',
  '조건: {조건}',
  '관측값: {관측값}',
  '발생 시각: {발생 시각}',
  '',
  '자세한 내용은 TabCloudit 포털에서 확인해 주세요.',
]

/** SMS 본문 템플릿 (Figma 10:25234 원문) */
const SMS_BODY: string[] = [
  '[TabCloudit 알림]',
  '',
  '{대상 자원} 자원에서 모니터링 알람이 발생했습니다.',
  '{메트릭}: {관측값} {조건}',
  '자세한 내용은 TabCloudit 콘솔에서 확인해 주세요.',
]

const personRecipients = (channel: AlarmChannel): MessageRecipientViewModel[] => [
  {
    id: 'mr-1',
    name: '홍길동',
    loginId: 'gildong_hong',
    address: channel === 'email' ? 'gdh@adc.com' : '010-1234-5678',
    status: channel === 'email' ? 'success' : 'sending',
    sentAtText: channel === 'email' ? '2026. 03. 10 12:45:30' : '-',
    failReason: null,
  },
]

const orgRecipients = (channel: AlarmChannel): MessageRecipientViewModel[] => {
  const address = channel === 'email' ? 'gdh@adc.com' : '010-1234-5678'
  return [
    { id: 'mr-1', name: '홍길동', loginId: 'gildong_hong', address, status: 'success', sentAtText: '2026. 03. 10 12:45:30', failReason: null },
    { id: 'mr-2', name: '김철수', loginId: 'cheolsu_kim', address, status: 'failed', sentAtText: '-', failReason: '실패 사유가 들어갑니다.\n실패 사유가 들어갑니다.' },
    { id: 'mr-3', name: '김영희', loginId: 'younghee_kim', address, status: 'failed', sentAtText: '-', failReason: '실패 사유가 들어갑니다.\n실패 사유가 들어갑니다.' },
    { id: 'mr-4', name: '이홍위', loginId: 'hongwi_lee', address, status: 'success', sentAtText: '2026. 03. 10 12:45:30', failReason: null },
  ]
}

/**
 * 확장 행의 이메일/SMS 버튼 → 메시지 상세 Modal 데이터.
 * fixture 조합 함수일 뿐 네트워크 요청이 아니다.
 */
export function getMessageDetail(
  item: AlarmHistoryItemViewModel,
  entry: TransmissionEntryViewModel,
  channel: AlarmChannel,
): MessageDetailViewModel {
  const isOrg = entry.targetType === 'organization'
  return {
    policyName: item.policyName,
    resourceName: item.resourceName,
    channel,
    targetName: entry.targetName,
    targetType: entry.targetType,
    orgSummary: isOrg ? { totalRecipients: 3, successCount: 99, failedCount: 99 } : null,
    subject: EMAIL_SUBJECT,
    bodyLines: channel === 'email' ? EMAIL_BODY : SMS_BODY,
    recipients: isOrg ? orgRecipients(channel) : personRecipients(channel),
  }
}

// ── 알람 정책 fixture ────────────────────────────────────────────

const POLICY_TARGETS = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `pt-${i + 1}`,
    name: `node 0${(i % 8) + 1}`,
    alias: '별칭이 들어갑니다.',
    resourceId: 'ID가 들어갑니다.',
  }))

const POLICY_RECIPIENTS: AlarmPolicyViewModel['recipients'] = [
  { id: 'pr-1', name: '클라우드 기획팀', type: 'organization' },
  { id: 'pr-2', name: '엄홍도', type: 'person' },
  { id: 'pr-3', name: '이홍위', type: 'person' },
]

interface PolicySeed {
  id: string
  name: string
  role: string
  deployZone: string
  resourceType: string
  criterion: string
  level: AlarmPolicyViewModel['level']
  notifyMethodsText: string
  creator: string
}

const POLICY_SEEDS: PolicySeed[] = [
  { id: 'p-01', name: 'alarm 01', role: 'Project A', deployZone: 'Credential 1', resourceType: '노드', criterion: 'Memory Used > 80%', level: 'critical', notifyMethodsText: 'Email + SMS', creator: 'admin' },
  { id: 'p-02', name: 'alarm 02', role: 'Project A', deployZone: 'Credential 1', resourceType: '노드', criterion: 'CPU Used > 80%', level: 'info', notifyMethodsText: 'Email', creator: 'admin' },
  { id: 'p-03', name: 'alarm 03', role: 'Project B', deployZone: 'Credential 2', resourceType: '가상머신', criterion: 'FS Used > 70%', level: 'warning', notifyMethodsText: 'SMS', creator: 'operator' },
  { id: 'p-04', name: 'alarm 04', role: 'Project B', deployZone: 'Credential 1', resourceType: '노드', criterion: 'CPU Used > 90%', level: 'critical', notifyMethodsText: 'Email + SMS', creator: 'admin' },
  { id: 'p-05', name: 'alarm 05', role: 'Project C', deployZone: 'Credential 2', resourceType: 'GPU', criterion: 'GPU Util > 80%', level: 'info', notifyMethodsText: 'Email', creator: 'operator' },
  { id: 'p-06', name: 'alarm 06', role: 'Project A', deployZone: 'Credential 2', resourceType: '노드', criterion: 'Memory Used > 70%', level: 'warning', notifyMethodsText: 'Email', creator: 'admin' },
  { id: 'p-07', name: 'alarm 07', role: 'Project C', deployZone: 'Credential 1', resourceType: '가상머신', criterion: 'FS Used > 90%', level: 'critical', notifyMethodsText: 'Email + SMS', creator: 'admin' },
  { id: 'p-08', name: 'alarm 08', role: 'Project B', deployZone: 'Credential 2', resourceType: '노드', criterion: 'CPU Used > 80%', level: 'info', notifyMethodsText: 'SMS', creator: 'operator' },
  { id: 'p-09', name: 'alarm 09', role: 'Project A', deployZone: 'Credential 1', resourceType: 'GPU', criterion: 'GPU Mem > 80%', level: 'warning', notifyMethodsText: 'Email', creator: 'admin' },
  { id: 'p-10', name: 'alarm 10', role: 'Project C', deployZone: 'Credential 2', resourceType: '노드', criterion: 'Memory Used > 90%', level: 'critical', notifyMethodsText: 'Email + SMS', creator: 'operator' },
]

export const ALARM_POLICIES: AlarmPolicyViewModel[] = POLICY_SEEDS.map((seed, index) => ({
  ...seed,
  createdAtText: '2026. 03. 10 12:45:40',
  updatedAtText: '2026. 03. 10 12:45:40',
  description: '설명이 들어갑니다. 설명이 들어갑니다. 설명이 들어갑니다.',
  targets: POLICY_TARGETS(3 + (index % 3)),
  recipients: POLICY_RECIPIENTS,
}))

// ── 전송 설정 조직 fixture (Figma 24:74311) ──────────────────────

export const ORG_TREE: OrgTreeNodeViewModel[] = [
  {
    id: 'org-inno',
    name: '이노그리드',
    children: [
      {
        id: 'org-dev',
        name: '개발본부',
        children: [
          { id: 'team-dev-a', name: '개발본부 팀 A' },
          { id: 'team-dev-b', name: '개발본부 팀 B' },
        ],
      },
      {
        id: 'org-ops',
        name: '운영본부',
        children: [
          { id: 'team-ops-a', name: '운영본부 팀 A' },
          { id: 'team-ops-b', name: '운영본부 팀 B' },
          { id: 'team-ops-c', name: '운영본부 팀 C' },
          { id: 'team-ops-d', name: '운영본부 팀 D' },
        ],
      },
    ],
  },
  { id: 'org-etc-1', name: '다른 본부 이름', children: [{ id: 'team-etc-1', name: '다른 본부 팀 A' }] },
  { id: 'org-etc-2', name: '다른 본부 이름 2', children: [{ id: 'team-etc-2', name: '다른 본부 팀 B' }] },
]

export const ORG_MEMBERS: OrgMemberViewModel[] = [
  { id: 'm-1', name: '홍길동', teamId: 'team-ops-b' },
  { id: 'm-2', name: '김철수', teamId: 'team-ops-b' },
  { id: 'm-3', name: '김영희', teamId: 'team-ops-b' },
  { id: 'm-4', name: '엄홍도', teamId: 'team-ops-b' },
  { id: 'm-5', name: '이홍위', teamId: 'team-ops-b' },
  { id: 'm-6', name: '박민준', teamId: 'team-ops-c' },
  { id: 'm-7', name: '이서연', teamId: 'team-ops-c' },
  { id: 'm-8', name: '최지우', teamId: 'team-dev-a' },
  { id: 'm-9', name: '정하늘', teamId: 'team-dev-b' },
  { id: 'm-10', name: '이방원', teamId: 'team-ops-d' },
]
