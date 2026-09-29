# Contract: 알람 Query·Mutation·Mapper 계약 (Phase 2)

**Feature**: 010-alarm-management | **갱신 2026-09-29**: 역할·배포영역 옵션(DIFF-043~049) — 아래 §1·§2·§4의 `roleId/deploymentId`·`fetchRoleOptions/fetchDeployZones`는 §6으로 대체(구현 전) | 파일: `src/features/alarm/api/alarmApi.ts`(DTO·fetch), `alarmMapper.ts`, `alarmQueries.ts`, `model/alarmQuery.ts`. Phase 1 fixture 경계(`model/fixtures.ts`·`listFilters.ts`)를 대체한다. 컴포넌트는 Phase 1 ViewModel(`types/alarm.ts`)만 소비한다.

공통 클라이언트: `apiClient.get/post/put/delete<T>`는 envelope `data`를 반환하고 비-2xx·`success:false`는 `ApiError`로 throw(`specs/023-common-api-auth/contracts/api-client-contract.md`).

## 1. 적용 조회 조건 (`model/alarmQuery.ts`)

```ts
export interface AppliedHistoryQuery {
  level: AlarmLevel | null          // null = 전체(미전달). API level[] 1개로 전송
  roleName: string | null              // 2026-09-29 §6: 필터 역할(옛 roleId). scope 있으면 null 고정
  areaId: string | null                // 2026-09-29 §6: 필터 배포영역(옛 deploymentId). 역할 변경 시 null
  from: string | null               // 'YYYY-MM-DD' 로컬 (DIFF-003·034)
  to: string | null
  keyword: string                   // '' = 미전달
  page: number                      // 1-based
  size: number                      // 10
  sort: { column: 'occurredAt'; direction: 'asc' | 'desc' } | null   // null = API 기본 occurredAt,desc
  policyId: string | null           // 정책 발생 이력 탭 (DIFF-017)
}
export type PeriodPreset = 'today' | 'last7' | 'last30' | 'custom'
export function initialHistoryQuery(today: Date, policyId?: string): AppliedHistoryQuery   // from=to=오늘
export function rangeFromPreset(preset: PeriodPreset, today: Date): { from: string; to: string } | null   // custom → null(캘린더 값 사용)
export function withHistoryFilter(q, patch): AppliedHistoryQuery   // page → 1
export function withHistoryPage(q, page): AppliedHistoryQuery

export interface AppliedPolicyQuery {
  roleName: string | null; areaId: string | null; keyword: string   // 2026-09-29 §6 (옛 roleId/deploymentId)
  page: number; size: number
  sort: { column: 'createdAt'; direction: 'asc' | 'desc' } | null   // null = createdAt,desc
}
export interface AppliedResourceQuery { keyword: string; page: number; size: number }   // sort 기본 name,asc 고정
```

## 2. DTO (`api/alarmApi.ts`) — 전 필드 optional (required·nullable 미선언)

`PageResponse<T>`, `AlarmHistoryListItemResponse`, `AlarmDeliveryResponse`+`ChannelSummary`, `AlarmMessageDetailResponse`+`ResultSummary`+`Recipient`, `AlarmAcknowledgementResponse`, `AlarmAcknowledgeRequest`, `AlarmPolicyListItemResponse`, `AlarmPolicyDetailResponse`, `AlarmPolicyRequest`+`Condition`+`Delivery`, `AlarmPolicyResourceResponse`, `AlarmPolicyRecipientResponse`, `AlarmRecipientCandidatesResponse`+`OrgNode`+`Member`, `AlarmMetricCatalogResponse`+`MetricOption` — 필드는 contracts/api-contract.md §2·§3과 1:1. enum 필드는 `string`으로 받고 mapper가 판정한다.

fetch 함수(모두 `signal?` 수용, GET은 `apiClient.get`, 변경은 `post/put/delete`):

| 함수 | endpoint |
|------|----------|
| `fetchHistories(params)` | `GET /api/v1/monitoring/alarms/histories` |
| `fetchDeliveries(alarmId)` | `GET .../histories/{alarmId}/deliveries` |
| `fetchMessageDetail(alarmId, deliveryId, channel)` | `GET .../deliveries/{deliveryId}/message?channel=` |
| `fetchAcknowledgement(alarmId)` | `GET .../histories/{alarmId}/acknowledgement` |
| `acknowledgeAlarm(alarmId, { content })` | `POST .../histories/{alarmId}/acknowledge` |
| `fetchPolicies(params)` / `fetchPolicy(policyId)` | `GET /policies`, `GET /policies/{id}` |
| `createPolicy(body)` / `updatePolicy(policyId, body)` | `POST /policies`, `PUT /policies/{id}` |
| `deletePolicies(ids)` | `DELETE /policies?ids=a,b` (`params: { ids: ids.join(',') }`) |
| `duplicatePolicy(policyId)` | `POST /policies/{id}/duplicate` (body 없음) |
| `fetchPolicyResources(policyId, params)` / `fetchPolicyRecipients(policyId)` | `GET /policies/{id}/resources`, `/recipients` |
| `fetchRecipientCandidates(keyword?)` / `fetchMetricCatalog(resourceType?)` | `GET /policies/recipient-candidates`, `/metric-catalog` |
| ~~`fetchRoleOptions()` / `fetchDeployZones()`~~ → `fetchRoleCandidates()` / `fetchAreaCandidates(roleName?)` | ~~root/roles, deploy-zones~~ → `GET /monitoring/alarms/policies/role-candidates`, `GET .../area-candidates?roleName=` (2026-09-29 §6, DIFF-043·044) |
| `fetchNodeTrend(nodeId, metric, interval)` | `GET /monitoring/resource-explorer/node/{nodeId}/metrics/trend` (DIFF-022 확인 전 미호출) |

## 3. Mapper (`api/alarmMapper.ts`) — 순수 함수, 위장 대신 `MappingError(field)` throw(값 미포함)

| 함수 | 규칙 | DIFF |
|------|------|------|
| `mapLevel(raw)` | `INFO→info, WARNING→warning, CRITICAL→critical`, 그 외 throw | 002·006 |
| `toApiLevel(level)` | 역변환 대문자 | 002 |
| `mapTransmissionStatus(raw)` | `SUCCESS→success, SENDING→sending, FAILED→failed`, 그 외 throw | 008 |
| `mapRecipientType(raw)` / `toApiRecipientType(t)` | `INDIVIDUAL↔person`, `ORGANIZATION↔organization` | 008·016·038 |
| `mapChannel(raw)` / `toApiChannel(c)` | `EMAIL↔email`, `SMS↔sms` | 008·014 |
| `formatDateTime(iso)` | 로컬 `YYYY. MM. DD HH:mm:ss`, Invalid → throw | 006 |
| `serializeRange(from,to)` | 임시 `YYYY-MM-DD` 그대로(실측 후 수정) | 003·034 |
| `toHistoryParams(q)` | level→`level:[X]`(1개), 나머지 그대로, `''`/null 생략, sort → `occurredAt,asc\|desc` | 001·017 |
| `mapHistoryItem(dto)` | → `AlarmHistoryItemViewModel`: `id=String(alarmId)`, `occurredAtText`, `role=roleName`, `deployZone=deploymentId`, `transmissionCount=deliveryCount`, `ack={status: acknowledged?'acked':'unacked'}`(acked 상세는 `getAcknowledgement`로 — ViewModel의 `ackedAtText/ackedBy/note`는 별도 `AlarmAckDetailViewModel`로 분리), `transmissions` 제거 | 006·011 |
| `mapHistoryPage(page)` | → `{ items, totalElements, totalPages, page }` | 001 |
| `mapDelivery(dto)` | `targetType INDIVIDUAL` → `results[{kind:'single', channel, status}]`(status 누락 throw); `ORGANIZATION` → `results[{kind:'counts', ...}]`(카운트 누락 throw); `messageChannels=channels[].channel`; `id=String(deliveryId)` | 008 |
| `mapMessageDetail(dto)` | `bodyLines = messageBody.split('\n')`, `subject` 제거, `orgSummary` = ORGANIZATION일 때 `{totalRecipients, successCount, failedCount}`, `recipients` = `{targetType, targetId}`만(표시 열 축소) | 009 |
| `mapAcknowledgement(dto)` | → `AlarmAckDetailViewModel { occurredAtText, level, resourceType, resourceName, criterion, observedValue, ackedAtText, ackedBy, note }` | 011 |
| `mapPolicyListItem(dto)` | → `AlarmPolicyViewModel` 부분(`notifyMethodsText·updatedAtText·description·targets·recipients` 없음) → 목록 전용 `AlarmPolicyListItemViewModel` 신설 | 013 |
| `mapPolicyDetail(dto)` | `channels→'Email + SMS'`(EMAIL, SMS 순), `role=roleName`, `deployZone=deploymentId`, `createdAtText/updatedAtText` | 014 |
| `mapResource(dto)` / `mapRecipient(dto)` | → `PolicyTargetViewModel`, `PolicyRecipientViewModel` | 015·016 |
| `mapCandidates(dto)` | → `OrgTreeNodeViewModel[]`(1단, children 없음) + 멤버 `{id:userId, name, teamId:orgId}` | 023 |
| `mapCatalog(dto[])` | → `{ metricType, metrics:[{value:metric, label: unit? \`${displayName}(${unit})\` : displayName, unit}] }` | 020·036 |
| `toCondition(draft, catalog)` | `operator 초과→GT·이상→GTE·미만→LT·이하→LTE`, `threshold Number()`(NaN throw), `level` 대문자 | 021·036 |
| `toRecipients(draft.recipients)` | `{targetType, targetId}` 동일 쌍 중복 제거 | 038 |
| `toPolicyRequest(draft, preserve?)` | `alarmType: preserve?.alarmType ?? 'METRIC'`, `targetScope` 대문자, `targetResourceIds`(INDIVIDUAL·preserve 전량), `condition`, `delivery { durationSeconds: preserve?.durationSeconds ?? 0, channels, recipients }`. 읽기 전용(policyId·createdBy·createdAt·updatedAt·roleName) 미포함 | 019·024·035·037 |
| `draftFromDetail(detail, recipients)` | 1단계·3단계 채움, 2단계 null + `sourceCriterion` 참고 문구. criterion 파싱 없음 | 025 |

## 4. Query·Mutation hooks (`api/alarmQueries.ts`)

```ts
export const alarmKeys = {
  histories: (q) => ['alarms','histories', q] as const,
  deliveries: (alarmId) => ['alarms','deliveries', alarmId] as const,
  message: (alarmId, deliveryId, channel) => ['alarms','message', alarmId, deliveryId, channel] as const,
  ack: (alarmId) => ['alarms','ack', alarmId] as const,
  policies: (q) => ['alarms','policies', q] as const,
  policy: (policyId) => ['alarms','policy', policyId] as const,
  policyResources: (policyId, q) => ['alarms','policy-resources', policyId, q] as const,
  policyRecipients: (policyId) => ['alarms','policy-recipients', policyId] as const,
  candidates: (keyword) => ['alarms','recipient-candidates', keyword] as const,
  catalog: (resourceType) => ['alarms','metric-catalog', resourceType] as const,
  roleOptions: ['alarms','options','roles'] as const,
  deployZoneOptions: ['alarms','options','deploy-zones'] as const,   // 2026-09-29 §6: areaOptions(roleName) 로 대체
}
useAlarmHistories(q, enabled)            // enabled = isValidRange
useAlarmDeliveries(alarmId)              // 확장 시 마운트
useAlarmMessage(alarmId, deliveryId, channel)
useAlarmAcknowledgement(alarmId, enabled)
useAlarmPolicies(q) · useAlarmPolicy(policyId: string | null)   // enabled: /^\d+$/
useAlarmPolicyResources(policyId, q) · useAlarmPolicyRecipients(policyId)
useRecipientCandidates(keyword) · useMetricCatalog(resourceType | null)
useRoleOptions() · useDeployZoneOptions()   // DIFF-005 확인 전: 훅은 존재, 컴포넌트는 결과를 옵션에 쓰지 않고 disabled → 2026-09-29 §6: useRoleOptions()·useAreaOptions(roleName) 활성

useAcknowledgeAlarm()      // onSuccess: setQueryData(ack), invalidate(['alarms','histories'])
useCreatePolicy() · useUpdatePolicy()   // onSuccess: invalidate(['alarms','policies']), invalidate(policy(id))
useDeletePolicies()        // onSuccess: invalidate(['alarms','policies']), removeQueries(policy(id))
useDuplicatePolicy()       // onSuccess(newDetail): invalidate(['alarms','policies']) → 호출자가 navigate(edit)

export type AlarmErrorKind = 'not-found' | 'forbidden' | 'network' | 'server'
classifyAlarmError(e)      // ApiError 404 / 403 / 0 / 그 외(MappingError 포함)
```

- retry: 401·403·404 없음, 그 외 1회. mutation retry 없음. `refetchInterval` 없음.
- 모든 queryFn은 `signal`을 fetch에 전달한다.

## 5. 컴포넌트 배선 요약

| 컴포넌트 | 입력 | 데이터 |
|----------|------|--------|
| AlarmHistoryPanel | `variant`, `policyId?` | 내부 `applied` state + `useAlarmHistories`. 역할·배포영역 옵션 query(미확정 → disabled) |
| AlarmHistoryTable | `items, totalCount, pagination, onPaginationChange, sort, onSortChange, isLoading, isError, errorMessage, onOpenAck/AckHistory/Message` | — |
| TransmissionSubTable | `alarmId, onOpenMessage(deliveryId, channel)` | `useAlarmDeliveries` |
| AlarmAckModal | `item, onClose` | `useAcknowledgeAlarm` |
| AlarmAckHistoryModal | `alarmId, onClose` | `useAlarmAcknowledgement` |
| MessageDetailModal | `alarmId, deliveryId, channel, onClose` | `useAlarmMessage` |
| AlarmPolicyPanel | navigate 콜백(clone 제거) | `applied` + `useAlarmPolicies`, `useDeletePolicies`, `useDuplicatePolicy` |
| PolicyBottomPanel | `policyId, onClickDetail` | `useAlarmPolicy` + 탭별 query |
| PolicyTargetTable | `policyId, paginated` | `useAlarmPolicyResources` |
| AlarmPolicyWizardPage | `mode: 'create' \| 'edit'`, `?from=duplicate` | edit: `useAlarmPolicy`+`useAlarmPolicyRecipients` → draft; 저장 `useCreatePolicy`/`useUpdatePolicy`; 취소(from=duplicate) `useDeletePolicies` |
| WizardStepTarget | `draft, onPatch, showErrors, notice?` | 옵션 query 2종 |
| WizardStepCondition | `draft, onPatch, showErrors, sourceCriterion?, notice?` | `useMetricCatalog(draft.resourceType)`, trend(DIFF-022 확인 전 미호출) |
| RecipientSelector | `recipients, onChange` | `useRecipientCandidates(keyword)` |

## 6. 삭제

`model/fixtures.ts`(데이터·TARGET/METRIC/ORG/PREVIEW 상수), `model/listFilters.ts`, `types/alarm.ts`의 `transmissions`·`ack.acked` 상세(→ `AlarmAckDetailViewModel`), `OrgMemberViewModel.teamId` 의미는 orgId로. `AlarmPage`의 `ALARM_HISTORY` prop. `policy/:policyId/clone` 라우트.

## 6. 갱신 (2026-09-29 — 역할·배포영역 옵션, 구현 전 계약)

근거: contracts/api-contract.md §8, api-ui-differences.md §G(DIFF-043~051). 아래가 §1·§2·§3·§4의 해당 항목을 대체한다.

### 6.1 DTO·fetch (`api/alarmApi.ts`)

```ts
export interface AlarmRoleCandidateResponse { roleName?: string; name?: string; areaCount?: number }
export interface AlarmAreaCandidateResponse { roleName?: string; areaId?: string; areaKind?: string; name?: string }
export function fetchRoleCandidates(signal?): Promise<AlarmRoleCandidateResponse[]>            // GET /api/v1/monitoring/alarms/policies/role-candidates
export function fetchAreaCandidates(roleName: string | null, signal?): Promise<AlarmAreaCandidateResponse[]>  // GET .../area-candidates?roleName= (null → 미전달)
// 삭제: fetchRoleOptions, fetchDeployZones, RoleListItemResponse(알람 내), AlarmScopeParams 주석의 roleId·deploymentId 언급
// AlarmPolicyRequest: roleId·deploymentId → roleName·areaId (DIFF-046)
// AlarmPolicyDetailResponse: roleId·deploymentId → roleName·areaId·areaKind (DIFF-047 — 추가 필드 targetResourceIds·metricType·metric·operator·threshold·recipients·enabled 는 optional 로 선언만, 이번 범위 미사용)
```

### 6.2 Mapper (`api/alarmMapper.ts`)

| 함수 | 규칙 | DIFF |
|------|------|------|
| `mapRoleOptions(dto[])` | `OptionItem { value: roleName, label: name ?? roleName }`. `roleName` 누락 행은 `MappingError('roleName')` | 043 |
| `mapAreaOptions(dto[])` | `OptionItem { value: areaId, label: name ?? areaId }`. `areaId` 누락 행은 `MappingError('areaId')`. `areaKind` 는 라벨에 넣지 않음 | 044 |
| `toHistoryParams` / `toPolicyParams` | `scope` 가 있으면 scope 4필드, 없으면 `roleName`·`areaId` 필터(null → 미전달). 둘이 동시에 값을 갖지 않음 | 048 |
| `toPolicyRequest` | `roleName: draft.role`, `areaId: draft.deployZone`. 검증: role null → 'role', deployZone null → 'deployZone'(DIFF-045 권고안 유지 — 사용자 결정 시 완화) | 045·046 |
| `mapPolicyDetail` | `role=roleName`, `deployZone=areaId`, ViewModel 원값 `roleName`·`areaId`(옛 `roleId`·`deploymentId` 제거) | 047 |
| `draftFromDetail` | `role = roleName || null`, `deployZone = areaId || null` | 047 |

### 6.3 Query (`api/alarmQueries.ts`)

```ts
roleOptions: ['alarms','options','roles'] as const,
areaOptions: (roleName: string | null) => ['alarms','options','areas', roleName] as const,   // deployZoneOptions 삭제
useRoleOptions(enabled = true)                     // select: mapRoleOptions, staleTime 5분, retry shouldRetry, signal 전달
useAreaOptions(roleName: string | null, enabled = true)   // select: mapAreaOptions. 필터: 역할 '전체'면 roleName null 로 조회(전체 영역). 마법사: 역할 null 이면 enabled=false
                                                   // 403·404 실패 시 roleOptions 1회 invalidate(T109 ②)
toOptionSelectState(result, 'filter' | 'wizard'): { isLoading, isError, description?, placeholder }   // §6.6
findOptionByValue(options, value): OptionItem | null   // alarmMapper — Select value 는 null 폴백
useSyncFilterWithOptions(result, selected, reset)      // components/useSyncFilterWithOptions.ts — §6.7 옵션 밖 값 복귀(isSuccess 시 1회)
// placeholderData·keepPreviousData 금지 — 역할 전환 중 이전 역할 옵션 잔류 방지(R-23b)
```

오류: `classifyAlarmError` 재사용. 403·404·네트워크 → Select `isError`(조회 실패), 빈 배열 → 활성·옵션 없음(DIFF-049). 옵션 실패가 목록 조회를 막지 않는다.

### 6.4 조회 조건 (`model/alarmQuery.ts`)

- `AppliedHistoryQuery`·`AppliedPolicyQuery` 에 `roleName`·`areaId`(`string | null`, 초기 null) 추가 — key 포함. `withHistoryFilter`/`withPolicyFilter` patch 키에 `roleName`·`areaId` 추가(page → 1). 역할 patch 시 `areaId: null` 동반.
- `scope`가 non-null이면 `roleName`·`areaId`는 null로 유지되며, `withXxxFilter`는 이 두 키의 patch를 무시한다(패널이 Select를 숨기는 것과 별개로 상태 계층에서 보장 — DIFF-042·048).

### 6.5 컴포넌트

| 컴포넌트 | 변경 |
|---|---|
| `AlarmHistoryPanel`(variant full, scope 없음) · `AlarmPolicyPanel`+`AlarmPolicyToolbar` | 역할 Select = `useRoleOptions()` 옵션 + '전체'(value null). 배포영역 Select = `useAreaOptions(applied.roleName)` 옵션 + '전체'(null). 역할 변경 → 배포영역 '전체'로 초기화·page 1. Toolbar 는 `roleFilter`·`areaFilter: ScopeFilterSelect { options, state, value, onChange }` props 로 받고 선택 상태는 Panel `applied`. `isError` 는 훅 오류 시에만. 옵션 밖 선택값은 `useSyncFilterWithOptions` 가 isSuccess 시 null 복귀. refresh 는 `['alarms','options']` invalidate |
| `WizardStepTarget` | 역할 Select = `useRoleOptions()`. 배포영역 Select = `useAreaOptions(draft.role)`; 역할 null 이면 비활성(placeholder), 역할 변경 시 `onPatch({ deployZone: null })` + 재조회. '전체' 옵션은 DIFF-045 결정 전 두지 않음. 편집 시 서버 값이 옵션에 없으면 `{value, label: value}` 로 표시·보존 |
| `WizardStepSummary` · `AlarmPolicyWizardPage` | 페이지가 `useRoleOptions`·`useAreaOptions(draft.role)` 로 라벨(옵션 label 우선, 없으면 상세 표시값)과 1단계 `notice`(역할 옵션 오류 / 옵션에 없는 역할)를 계산해 StepTarget·Summary 에 전달. notice 가 있으면 다음·제출 차단 |

### 6.6 Select 상태 매트릭스 (plan Phase 3 §6, R-23d)

| 훅 상태 | Select | 비고 |
|---|---|---|
| `isPending` | `isLoading` | |
| `isSuccess && data.length===0` | `options=[]`(컴포넌트 기본 비활성·없음 문구, 커스텀 없음) | 필터는 '전체'(null) 조회 계속 |
| `isError` (forbidden 외) | `isError` + `description=alarmErrorMessage(error)` | 목록 조회 비차단 |
| `isError` (forbidden) | `isError` + `description="조회할 권한이 없습니다."` | |
| 마법사 `showErrors && 값 null` | `variant='err'` + `errMessage` | 조회 실패와 별개 |

### 6.7 선택값 규칙

- '전체' = Select `value=null`(placeholder '전체'). `OptionItem{value:''}` 같은 sentinel 옵션을 만들지 않는다. 직렬화는 null 생략.
- Select `value`는 `OptionItem | null`만 전달한다. `Array.find` 결과는 반드시 `?? null`. undefined는 '삭제된 선택값' 오류 상태를 유발한다(SEL-FEEDBACK-DELETED-VALUE).
- 라벨 중복 시 `mapAreaOptions/mapRoleOptions`가 해당 항목 라벨에 `(areaId)`/`(roleName)` 접미(R-23a). 선택 비교는 value.
- 옵션 조회가 `isSuccess`일 때만, 현재 필터 선택값이 옵션에 없으면 `applyFilter({ roleName: null, areaId: null })`(page 1). 로딩·오류 중에는 판정하지 않는다. 마법사 편집 프리필 값이 옵션에 없으면 `{ value, label: value }`로 표시. areaId는 보존 전송, roleName은 저장 차단(안내).
- 역할 변경: 필터 `{ roleName, areaId: null }`, 마법사 `onPatch({ role, deployZone: null, targetIds: [] })`(+ `preserve.targetResourceIds` 미보존). 배포영역 변경: 마법사 `onPatch({ deployZone, targetIds: [] })`.
