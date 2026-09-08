# Contract: 알람 Query·Mutation·Mapper 계약 (Phase 2)

**Feature**: 010-alarm-management | 파일: `src/features/alarm/api/alarmApi.ts`(DTO·fetch), `alarmMapper.ts`, `alarmQueries.ts`, `model/alarmQuery.ts`. Phase 1 fixture 경계(`model/fixtures.ts`·`listFilters.ts`)를 대체한다. 컴포넌트는 Phase 1 ViewModel(`types/alarm.ts`)만 소비한다.

공통 클라이언트: `apiClient.get/post/put/delete<T>`는 envelope `data`를 반환하고 비-2xx·`success:false`는 `ApiError`로 throw(`specs/023-common-api-auth/contracts/api-client-contract.md`).

## 1. 적용 조회 조건 (`model/alarmQuery.ts`)

```ts
export interface AppliedHistoryQuery {
  level: AlarmLevel | null          // null = 전체(미전달). API level[] 1개로 전송
  roleId: string | null
  deploymentId: string | null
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
  roleId: string | null; deploymentId: string | null; keyword: string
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
| `fetchRoleOptions()` / `fetchDeployZones()` | `GET /monitoring/resource-explorer/root/roles?size=100`, `GET /topology/deploy-zones` (DIFF-005 미확정 — 키 확인 후 mapper) |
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
  deployZoneOptions: ['alarms','options','deploy-zones'] as const,
}
useAlarmHistories(q, enabled)            // enabled = isValidRange
useAlarmDeliveries(alarmId)              // 확장 시 마운트
useAlarmMessage(alarmId, deliveryId, channel)
useAlarmAcknowledgement(alarmId, enabled)
useAlarmPolicies(q) · useAlarmPolicy(policyId: string | null)   // enabled: /^\d+$/
useAlarmPolicyResources(policyId, q) · useAlarmPolicyRecipients(policyId)
useRecipientCandidates(keyword) · useMetricCatalog(resourceType | null)
useRoleOptions() · useDeployZoneOptions()   // DIFF-005 확인 전: 훅은 존재, 컴포넌트는 결과를 옵션에 쓰지 않고 disabled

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
