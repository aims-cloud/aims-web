# Data Model: 관측 알람 관리 UI

모든 타입은 화면용 ViewModel이다 — 실제 API 계약(request/response)이 아니며 endpoint·서버 필드를 암시하지 않는다(FR-025). 정의 위치: `src/features/alarm/types/alarm.ts`. 발생 이력·정책·마법사 Draft는 서로 다른 타입 계열로 유지한다(무리한 단일화 금지 — plan directive 9).

## 공통 리터럴

```ts
export type AlarmLevel = 'info' | 'warning' | 'critical'          // 정보 | 주의 | 심각
export type AlarmChannel = 'email' | 'sms'
export type TransmissionStatus = 'success' | 'sending' | 'failed'  // 성공 | 전송중 | 실패
export type RecipientType = 'person' | 'organization'              // 개인 | 조직
```

## 1. 발생 이력 계열

```ts
/** 발생 이력 행 (Figma 10:22537 컬럼) */
export interface AlarmHistoryItemViewModel {
  id: string
  occurredAtText: string        // '2026. 03. 16 12:35:40' — 고정 fixture 문자열
  level: AlarmLevel
  resourceType: string          // 대상 자원 유형 ('노드' 등)
  resourceName: string          // 대상 자원 (링크 시각)
  criterion: string             // 기준 ('CPU Used > 80%')
  observedValue: string         // 관측값 ('92%')
  role: string
  deployZone: string
  policyName: string            // 링크 시각
  transmissionCount: number     // 알림 전송 이력 셀 숫자 (확장 토글)
  ack: AlarmAckState
  transmissions: TransmissionEntryViewModel[]   // 확장 행 내용
}

/** 알람 확인 상태 — 확인 여부에 따라 셀·Modal이 달라진다 (discriminated union) */
export type AlarmAckState =
  | { status: 'unacked' }
  | { status: 'acked'; ackedAtText: string; ackedBy: string; note: string }

/** 확장 행 1행 = 수신 대상 1건 (Figma 10:24005) */
export interface TransmissionEntryViewModel {
  id: string
  targetName: string            // '홍길동(gildong_hong)' | '클라우드 기획팀'
  targetType: RecipientType
  results: ChannelResultViewModel[]      // 채널별 전송 결과 칩 (1~2개)
  messageChannels: AlarmChannel[]        // 메시지 열의 이메일/SMS 버튼
}

/** 채널 전송 결과 — 개인(단일 상태)과 조직(카운터) 표현이 다르다 */
export type ChannelResultViewModel =
  | { kind: 'single'; channel: AlarmChannel; status: TransmissionStatus }
  | { kind: 'counts'; channel: AlarmChannel; success: number; sending: number; failed: number }
```

## 2. 메시지 상세 계열 (Modal 10:24972~10:25234)

```ts
export interface MessageDetailViewModel {
  policyName: string
  resourceName: string
  channel: AlarmChannel                     // 알람 방식
  targetName: string
  targetType: RecipientType
  /** 조직 변형에만 존재 — 총 대상자 수 · 성공/실패 카운터 행 (Figma 10:25046) */
  orgSummary: { totalRecipients: number; successCount: number; failedCount: number } | null
  subject: string                           // 메시지 박스 제목 헤더
  bodyLines: string[]                       // 본문 줄 단위 (템플릿 텍스트 그대로)
  recipients: MessageRecipientViewModel[]   // 전송 대상 목록 표
}

export interface MessageRecipientViewModel {
  id: string
  name: string
  loginId: string
  address: string               // 이메일 또는 전화번호 (channel에 따름)
  status: TransmissionStatus
  sentAtText: string            // 미전송 '-'
  failReason: string | null     // 실패 시 ⓘ 툴팁 내용
}
```

조회 키: `MESSAGE_DETAILS`는 `(historyId, transmissionEntryId, channel)`로 찾는 Record fixture — 확장 행의 이메일/SMS 버튼이 해당 변형을 연다.

## 3. 알람 정책 계열

```ts
/** 정책 목록 행 + 상세 (Figma 10:31004 · 10:35625) */
export interface AlarmPolicyViewModel {
  id: string
  name: string
  role: string
  deployZone: string
  resourceType: string
  criterion: string             // 'Memory Used > 80%'
  level: AlarmLevel
  notifyMethodsText: string     // 'Email + SMS' (목록·상세 표기 문자열)
  creator: string
  createdAtText: string
  updatedAtText: string
  description: string
  targets: PolicyTargetViewModel[]        // 대상 자원 탭·상세 페이지 표
  recipients: PolicyRecipientViewModel[]  // 전송 대상 탭 표
}

export interface PolicyTargetViewModel {
  id: string
  name: string                  // 링크 시각
  alias: string
  resourceId: string
}

export interface PolicyRecipientViewModel {
  id: string
  name: string
  type: RecipientType
}
```

정책별 발생 이력: 별도 타입을 만들지 않고 `AlarmHistoryItemViewModel`을 `policyName` 기준으로 사전 필터해 재사용한다(R-01d — 동일 테이블).

## 4. 마법사 Draft 계열 (정책 ViewModel과 분리)

```ts
/** 마법사 1~3단계 입력 상태 — AlarmPolicyWizardPage 지역 useState */
export interface PolicyDraft {
  kind: 'metric'                            // 알람 종류 (메트릭 알람만 선택 가능 — R-01f)
  name: string
  role: string | null                       // Select 값 (옵션 value)
  deployZone: string | null
  resourceType: string | null
  targetScope: 'all' | 'individual'         // 대상 범위 라디오
  targetIds: string[]                       // 개별 선택 시 다중 Select 값
  description: string
  metricType: string | null                 // 2단계 유형
  metric: string | null
  threshold: string | null
  operator: string | null
  level: AlarmLevel                         // 기본 'info' (Figma 기본 선택)
  recipients: DraftRecipient[]              // 3단계 선택된 수신자
  channels: { email: boolean; sms: boolean }
}

export interface DraftRecipient {
  id: string
  name: string
  type: RecipientType
}
```

- 초기값: create = 빈 Draft(level 'info', targetScope 'all'). edit/clone = 대상 `AlarmPolicyViewModel`에서 파생(문자열 값 → 옵션 value 매핑은 fixture 옵션에 존재하는 값으로 구성).
- 단계 이동 시 Draft는 유지(FR-021), 마법사 라우트 이탈 시 폐기(FR-023).
- 필수 검증(FR-022, Figma 필수 표시 기준): 1단계 name·role·deployZone·resourceType·(individual이면 targetIds≥1) / 2단계 metricType·metric·threshold·operator / 3단계 channels 중 1개 이상. 미충족 시 다음 진행 차단 + 필드 오류 표시.

## 5. 전송 설정 조직 fixture

```ts
export interface OrgTreeNodeViewModel {
  id: string
  name: string
  children?: OrgTreeNodeViewModel[]         // 회사 > 본부 > 팀 (팀 = leaf)
}

export interface OrgMemberViewModel {
  id: string
  name: string                              // '홍길동'
  teamId: string
}
```

RecipientSelector 지역 상태: 펼침 노드 set, 선택 팀 id, 체크된 팀/멤버 set. "추가" 시 체크 항목을 `DraftRecipient[]`(조직=팀, 개인=멤버)로 병합, "제거" 시 우측 표에서 체크된 행 제거.

## 6. 필터·옵션 fixture

- `ALARM_HISTORY: AlarmHistoryItemViewModel[]` — 12건. 레벨 3종·확인/미확인·개인/조직 전송·성공/실패/전송중이 고르게 포함(US9 검증 가능하도록).
- `ALARM_POLICIES: AlarmPolicyViewModel[]` — 10건 (Figma 목록 행 수).
- `MESSAGE_DETAILS` — 4변형(Email/SMS × 개인/조직) 이상.
- 옵션 상수: `LEVEL_OPTIONS`(전체/심각/주의/정보 — 008 동일), `ROLE_OPTIONS`, `ZONE_OPTIONS`, `PERIOD_OPTIONS`(기간), `SEARCH_COLUMN_OPTIONS`(화면별), `RESOURCE_TYPE_OPTIONS`, `METRIC_TYPE_OPTIONS`, `METRIC_OPTIONS`, `THRESHOLD_OPTIONS`, `OPERATOR_OPTIONS`, `TARGET_OPTIONS`(개별 대상 다중 선택), `ORG_TREE`, `ORG_MEMBERS`, `PREVIEW_SERIES`(2단계 미리보기 고정 시계열).
- 날짜·상태는 전부 고정 문자열/값(FR-027). 파생 값(필터 결과 등)은 저장하지 않고 계산한다.


---

# Phase 2 Data Model: API 연동 (2026-09-08)

Phase 1 ViewModel은 이력으로 보존한다. Phase 2에서 ViewModel은 mapper 출력이 되고, fixture 전용 필드는 제거·분리된다. DTO·mapper는 [contracts/api-query-contract.md](./contracts/api-query-contract.md) §2·§3.

## 변경 요약

| 타입 | 변경 | 근거 |
|------|------|------|
| `AlarmHistoryItemViewModel` | `transmissions` 제거(확장 시 `useAlarmDeliveries`), `ack`를 `{ status: 'unacked' \| 'acked' }`로 축소(상세는 `AlarmAckDetailViewModel`), `occurredAt: Date` 추가, `policyId: string` 추가 | DIFF-007·011·017 |
| `AlarmAckDetailViewModel` (신설) | `occurredAtText, level, resourceType, resourceName, criterion, observedValue, ackedAtText, ackedBy, note` | DIFF-011 |
| `TransmissionEntryViewModel` | `id = String(deliveryId)` — 메시지 조회 키 | DIFF-007·009 |
| `MessageDetailViewModel` | `subject` 제거, `recipients: { targetType, targetId }[]`로 축소, `orgSummary` 유지 | DIFF-009 |
| `AlarmPolicyListItemViewModel` (신설) | 목록 전용: `id, name, role, deployZone, resourceType, criterion, level, creator, createdAtText` | DIFF-013 |
| `AlarmPolicyViewModel` | 상세 전용으로: `notifyMethodsText`(channels 조합)·`updatedAtText`·`description`·`durationSeconds`·`alarmType`·`targetScope`·~~`roleId`·`deploymentId`~~ 추가, `targets`·`recipients` 제거(별도 query). **2026-09-29**: `roleId·deploymentId` → 원값 `roleName`·`areaId`(표시 문자열 `role`·`deployZone`과 분리) — DIFF-047 | DIFF-014·047 |
| `OrgTreeNodeViewModel` | `children` 제거(1단), `id = orgId` | DIFF-023 |
| `OrgMemberViewModel` | `teamId → orgId`, `id = userId` | DIFF-023·038 |
| `PolicyDraft` | 유지 + `sourceCriterion: string \| null`(편집 참고 문구), `preserve: { alarmType, durationSeconds, targetResourceIds } \| null`(PUT 전체 교체 보존값) | DIFF-025·037 |
| `WizardMode` | `'create' \| 'edit'` (`clone` 제거) | DIFF-026 |
| 옵션 상수 | `model/options.ts`: 레벨 필터·기간 프리셋(`today/last7/last30/custom`)·연산자 4종·미리보기 기간(`LAST_10M/LAST_1H`)·자원 유형 라벨. 값 목록(대상·메트릭·수신자)은 API | DIFF-003·019·020·022·023 |

## 상태 전이

| 대상 | 전이 | 트리거 |
|------|------|--------|
| 알람 확인 | `unacked → acked` (단방향) | `acknowledgeAlarm` 200 → 목록 invalidate |
| 정책 | 없음 → 생성 / 편집(전체 교체) / 삭제. 복제 = 서버 생성 후 편집 | mutation 성공 시 목록 invalidate |
| 마법사 draft | 단계 이동은 draft만. `resourceType` 변경 → 2단계 값·`targetIds` 초기화(+안내). `metricType` 변경 → `metric` 초기화 | onPatch |
| 조회 조건 | 필터·정렬 변경 → page 1. 새로고침 → `initialHistoryQuery(now)`/`initialPolicyQuery()` | 툴바 |

## 검증 규칙 (mapper)

- 필수: `alarmId/policyId/deliveryId`(safe integer), `occurredAt/createdAt`(파싱 가능), enum 필드(허용 값). 실패 → `MappingError(field)`, 부분 렌더 없음.
- 선택(null·''→"-"): `resourceName`, `criterion`, `observedValue`, `roleName`, `deploymentId`, `policyName`, `description`, `updatedAt`.
- `ChannelSummary`: INDIVIDUAL이면 `status` 필수, ORGANIZATION이면 카운트 3종 필수.
- 요청: `toPolicyRequest`가 enum·숫자 변환 실패를 필드 오류로 반환(제출 차단).

## 2026-09-29 갱신 — 역할·배포영역 옵션 (구현 전)

- `PolicyDraft.role` = API `roleName`, `PolicyDraft.deployZone` = API `areaId`(옛 주석 "roleId/deploymentId 값" 폐기). 필드명은 유지한다(컴포넌트 시그니처 무변경).
- 신규 옵션 모델(공통 `OptionItem { value, label }` 재사용): 역할 `{ value: roleName, label: name ?? roleName }`, 배포영역 `{ value: areaId, label: name ?? areaId }`. `areaCount`·`areaKind`·행 `roleName`은 ViewModel에 두지 않는다.
- `AppliedHistoryQuery`·`AppliedPolicyQuery`: `roleName: string | null`, `areaId: string | null` 추가(초기 null = 전체). `scope` non-null이면 둘 다 null.
- 필수 검증: 1단계 role 필수(API roleName 필수). deployZone 필수는 **DIFF-045 사용자 결정 전 Figma 기준 유지**.
- 옵션 상태(컴포넌트 지역, 훅 파생): `loading | empty | error(kind) | ready` — TanStack 상태에서 파생하며 별도 저장 없음. `error.kind`는 `classifyAlarmError` 결과(`forbidden` 분리 표시).
- 종속 정리 전이: `role 변경 → deployZone=null, targetIds=[]` / `deployZone 변경 → targetIds=[]` / 필터 `roleName 변경 → areaId=null, page=1`.
- 동명 구분: `OptionItem.label`은 표시 전용, 중복 시 `(식별자)` 접미. 식별·비교·요청은 `value`.
