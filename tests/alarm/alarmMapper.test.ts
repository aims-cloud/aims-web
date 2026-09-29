/**
 * 010-alarm-management Phase 3 — 역할·배포영역 옵션·요청 매핑 단위 테스트 (tasks T114·T115·T116·T119·T121·T122).
 * Node 내장 러너(node --test, 타입 스트리핑) — 새 패키지 없음. 대상 모듈은 타입 import 만 가지므로 런타임 의존이 없다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MappingError,
  draftFromDetail,
  findOptionByValue,
  isValidationError,
  mapAreaOptions,
  mapPolicyDetail,
  mapRoleOptions,
  toHistoryParams,
  toPolicyParams,
  toPolicyRequest,
} from '../../src/features/alarm/api/alarmMapper.ts'
import { initialHistoryQuery, initialPolicyQuery } from '../../src/features/alarm/model/alarmQuery.ts'
import type { AlarmPolicyViewModel, PolicyDraft } from '../../src/features/alarm/types/alarm.ts'

const FULL_DRAFT: PolicyDraft = {
  kind: 'metric',
  name: ' 정책 A ',
  role: 'role-ops',
  deployZone: 'TB:ns-1',
  resourceType: 'vm',
  targetScope: 'all',
  targetIds: [],
  description: '설명',
  metricType: 'CPU',
  metric: 'CPU_USED_PERCENT',
  threshold: '80',
  operator: '초과',
  logLevel: null,
  logKeyword: '',
  level: 'critical',
  recipients: [{ id: 'u1', name: '홍길동', type: 'person' }],
  channels: { email: true, sms: false },
  sourceCriterion: null,
  preserve: null,
}

// ── T114 label ↔ value ─────────────────────────────────────────

test('mapRoleOptions: value=roleName, label=name(없으면 roleName), roleName 누락은 MappingError', () => {
  assert.deepEqual(mapRoleOptions([{ roleName: 'r1', name: '운영' }, { roleName: 'r2' }]), [
    { value: 'r1', label: '운영' },
    { value: 'r2', label: 'r2' },
  ])
  assert.throws(() => mapRoleOptions([{ name: '이름만' }]), MappingError)
})

test('mapAreaOptions: value=areaId, label=name, areaKind 는 라벨에 없음', () => {
  assert.deepEqual(mapAreaOptions([{ areaId: 'mdc-a', name: '서울', areaKind: 'MDC', roleName: 'r1' }]), [
    { value: 'mdc-a', label: '서울' },
  ])
  assert.throws(() => mapAreaOptions([{ name: '값 없음' }]), MappingError)
})

test('필터 파라미터는 라벨이 아닌 value 를 그대로 roleName·areaId 로 보낸다', () => {
  const q = { ...initialHistoryQuery(new Date(2026, 8, 29)), roleName: 'r1', areaId: 'TB:ns1' }
  const params = toHistoryParams(q)
  assert.equal(params.roleName, 'r1')
  assert.equal(params.areaId, 'TB:ns1')
})

// ── T115 전체·미선택·필수 ────────────────────────────────────

test("'전체'(null)는 roleName·areaId 키 자체가 없다 — 빈 문자열·'all' 없음", () => {
  const history = toHistoryParams(initialHistoryQuery(new Date(2026, 8, 29)))
  assert.equal('roleName' in history && history.roleName !== undefined, false)
  assert.equal('areaId' in history && history.areaId !== undefined, false)
  const policy = toPolicyParams(initialPolicyQuery())
  assert.equal(policy.roleName, undefined)
  assert.equal(policy.areaId, undefined)
  const serialized = JSON.stringify(policy)
  assert.equal(serialized.includes('"all"'), false)
  assert.equal(serialized.includes('""'), false)
})

test('toPolicyRequest: 역할·배포영역 필수(DIFF-045 권고안), body 는 roleName·areaId 만', () => {
  const noRole = toPolicyRequest({ ...FULL_DRAFT, role: null })
  assert.ok(isValidationError(noRole) && noRole.field === 'role')
  const noArea = toPolicyRequest({ ...FULL_DRAFT, deployZone: null })
  assert.ok(isValidationError(noArea) && noArea.field === 'deployZone')
  const body = toPolicyRequest(FULL_DRAFT)
  assert.ok(!isValidationError(body))
  assert.equal(body.roleName, 'role-ops')
  assert.equal(body.areaId, 'TB:ns-1')
  assert.equal('roleId' in body, false)
  assert.equal('deploymentId' in body, false)
})

// ── T116 동명 항목 ─────────────────────────────────────────────

test('같은 라벨은 해당 항목만 (value) 접미로 구분되고 value 는 유지된다', () => {
  const options = mapAreaOptions([
    { areaId: 'mdc-a', name: '서울' },
    { areaId: 'TB:ns-a', name: '서울' },
    { areaId: 'mdc-b', name: '부산' },
  ])
  assert.deepEqual(options, [
    { value: 'mdc-a', label: '서울 (mdc-a)' },
    { value: 'TB:ns-a', label: '서울 (TB:ns-a)' },
    { value: 'mdc-b', label: '부산' },
  ])
  const roles = mapRoleOptions([
    { roleName: 'r1', name: '운영' },
    { roleName: 'r2', name: '운영' },
  ])
  assert.deepEqual(
    roles.map((o) => o.label),
    ['운영 (r1)', '운영 (r2)'],
  )
  // 선택·비교는 value 로만
  assert.equal(findOptionByValue(options, 'TB:ns-a')?.label, '서울 (TB:ns-a)')
  assert.equal(findOptionByValue(options, 'none'), null)
  assert.equal(findOptionByValue(options, null), null)
})

// ── T119 옵션 페이지네이션 누락 — List 전량 매핑 ─────────────────

test('옵션 응답 150건이 잘리지 않고 전량 OptionItem 으로 변환된다', () => {
  const rows = Array.from({ length: 150 }, (_, i) => ({ areaId: `area-${i}`, name: `영역 ${i}` }))
  const options = mapAreaOptions(rows)
  assert.equal(options.length, 150)
  assert.equal(options[149].value, 'area-149')
})

// ── T121 목록 파라미터·생성 payload 스냅샷 ───────────────────────

test('toHistoryParams 전체 조건 직렬화(필터 경로)', () => {
  const q = {
    ...initialHistoryQuery(new Date(2026, 8, 29), '7'),
    level: 'warning' as const,
    roleName: 'r1',
    areaId: 'mdc-a',
    keyword: ' cpu ',
    page: 3,
    sort: { column: 'occurredAt' as const, direction: 'asc' as const },
  }
  assert.deepEqual(toHistoryParams(q), {
    from: '2026-09-29',
    to: '2026-09-29',
    level: ['WARNING'],
    roleName: 'r1',
    areaId: 'mdc-a',
    policyId: '7',
    keyword: 'cpu',
    page: 3,
    size: 10,
    sort: 'occurredAt,asc',
  })
})

test('scope 가 있으면 필터 roleName·areaId 를 무시하고 스코프 4필드만 실린다(DIFF-048)', () => {
  const scope = { roleName: 'scope-role', areaId: 'TB:scope', resourceType: 'vm' as const, resourceId: 'vm-1' }
  const q = { ...initialHistoryQuery(new Date(2026, 8, 29), null, scope), roleName: 'filter-role', areaId: 'filter-area' }
  const params = toHistoryParams(q)
  assert.equal(params.roleName, 'scope-role')
  assert.equal(params.areaId, 'TB:scope')
  assert.equal(params.resourceType, 'vm')
  assert.equal(params.resourceId, 'vm-1')
})

test('toPolicyRequest 전체 body 스냅샷', () => {
  const body = toPolicyRequest(FULL_DRAFT)
  assert.deepEqual(body, {
    alarmType: 'METRIC',
    policyName: '정책 A',
    roleName: 'role-ops',
    areaId: 'TB:ns-1',
    resourceType: 'vm',
    targetScope: 'ALL',
    targetResourceIds: [],
    description: '설명',
    condition: { metricType: 'CPU', metric: 'CPU_USED_PERCENT', operator: 'GT', threshold: 80, level: 'CRITICAL' },
    delivery: { durationSeconds: 0, channels: ['EMAIL'], recipients: [{ targetType: 'INDIVIDUAL', targetId: 'u1' }] },
  })
})

// ── T122 수정·복제 회귀 — 상세 → draft → 요청 왕복 ─────────────

const DETAIL_DTO = {
  policyId: 12,
  alarmType: 'METRIC',
  policyName: '기존 정책',
  roleName: 'r1',
  areaId: 'mdc-a',
  areaKind: 'MDC',
  resourceType: 'node',
  targetScope: 'INDIVIDUAL',
  criterion: 'CPU Used > 80%',
  level: 'WARNING',
  channels: ['EMAIL', 'SMS'],
  durationSeconds: 60,
  createdBy: 'admin',
  createdAt: '2026-09-01T00:00:00Z',
  updatedAt: '2026-09-02T00:00:00Z',
  description: '',
}

test('mapPolicyDetail: roleName·areaId 원값 + 표시 문자열, 옛 roleId·deploymentId 미사용', () => {
  const vm: AlarmPolicyViewModel = mapPolicyDetail(DETAIL_DTO)
  assert.equal(vm.roleName, 'r1')
  assert.equal(vm.role, 'r1')
  assert.equal(vm.areaId, 'mdc-a')
  assert.equal(vm.deployZone, 'mdc-a')
  const missing = mapPolicyDetail({ ...DETAIL_DTO, roleName: undefined, areaId: undefined })
  assert.equal(missing.roleName, '')
  assert.equal(missing.areaId, '')
  assert.equal(missing.role, '-')
})

test('편집 왕복: draftFromDetail → 조건 재입력 → toPolicyRequest 가 roleName·areaId·보존값을 유지한다', () => {
  const detail = mapPolicyDetail(DETAIL_DTO)
  const draft = draftFromDetail(detail, [{ id: 'org-1', name: '운영팀', type: 'organization' }], ['node-1', 'node-2'])
  assert.equal(draft.role, 'r1')
  assert.equal(draft.deployZone, 'mdc-a')
  assert.equal(draft.metric, null) // 2단계 재입력(DIFF-025)
  const body = toPolicyRequest({ ...draft, metricType: 'CPU', metric: 'CPU_USED_PERCENT', operator: '이상', threshold: '70' })
  assert.ok(!isValidationError(body))
  assert.equal(body.roleName, 'r1')
  assert.equal(body.areaId, 'mdc-a')
  assert.equal(body.alarmType, 'METRIC')
  assert.equal(body.delivery.durationSeconds, 60)
  assert.deepEqual(body.targetResourceIds, ['node-1', 'node-2'])
  assert.deepEqual(body.delivery.recipients, [{ targetType: 'ORGANIZATION', targetId: 'org-1' }])
})

test('편집 프리필에 값이 없으면 role·deployZone 은 null(빈 문자열 전송 없음)', () => {
  const detail = mapPolicyDetail({ ...DETAIL_DTO, roleName: undefined, areaId: undefined, targetScope: 'ALL' })
  const draft = draftFromDetail(detail, [], [])
  assert.equal(draft.role, null)
  assert.equal(draft.deployZone, null)
})

test('역할·영역이 바뀐 편집은 보존 대상(preserve.targetResourceIds)을 비워 INDIVIDUAL 제출을 막는다(T103)', () => {
  const detail = mapPolicyDetail(DETAIL_DTO)
  const draft = draftFromDetail(detail, [], ['node-1'])
  // WizardStepTarget.handleRoleChange 와 동일한 patch — 범위 UI 가 없으므로 ALL 로 전환(DIFF-053)
  const changed = {
    ...draft,
    role: 'r2',
    deployZone: null,
    targetScope: 'all' as const,
    targetIds: [],
    preserve: { ...draft.preserve!, targetResourceIds: [] },
  }
  const asAll = toPolicyRequest({ ...changed, deployZone: 'mdc-z', metricType: 'CPU', metric: 'CPU_USED_PERCENT', operator: '초과', threshold: '90' })
  assert.ok(!isValidationError(asAll))
  assert.equal(asAll.targetScope, 'ALL')
  assert.deepEqual(asAll.targetResourceIds, [])
})

// ── DIFF-052 로그 알람 ─────────────────────────────────────────

test('로그 알람: alarmType LOG, condition 은 logLevel·logKeyword·level 만(메트릭 필드 없음)', () => {
  const body = toPolicyRequest({ ...FULL_DRAFT, kind: 'log', metricType: null, metric: null, threshold: null, operator: null, logLevel: 'warning', logKeyword: ' OOM ' })
  assert.ok(!isValidationError(body))
  assert.equal(body.alarmType, 'LOG')
  assert.deepEqual(body.condition, { logLevel: 'WARNING', logKeyword: 'OOM', level: 'CRITICAL' })
})

test('로그 알람 필수: logLevel → logKeyword 순으로 검증', () => {
  const noLevel = toPolicyRequest({ ...FULL_DRAFT, kind: 'log', logLevel: null, logKeyword: 'x' })
  assert.ok(isValidationError(noLevel) && noLevel.field === 'logLevel')
  const noKeyword = toPolicyRequest({ ...FULL_DRAFT, kind: 'log', logLevel: 'info', logKeyword: '   ' })
  assert.ok(isValidationError(noKeyword) && noKeyword.field === 'logKeyword')
})

test('편집 프리필: 상세 alarmType 이 kind 로 들어가고 LOG 정책도 조건은 재입력', () => {
  const draft = draftFromDetail(mapPolicyDetail({ ...DETAIL_DTO, alarmType: 'LOG', targetScope: 'ALL' }), [], [])
  assert.equal(draft.kind, 'log')
  assert.equal(draft.logLevel, null)
  assert.equal(draft.logKeyword, '')
  assert.equal(draftFromDetail(mapPolicyDetail(DETAIL_DTO), [], []).kind, 'metric')
})
