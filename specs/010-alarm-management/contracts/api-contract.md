# API Contract: 관측 알람 (발생 이력·정책) — API 연동 단계

**Feature**: 010-alarm-management Phase 2 | **조사일**: 2026-09-08 | **출처**: 연결된 Swagger MCP + `GET /v3/api-docs`(AIMS Cloud Backend API v0.1.0, OpenAPI 3.1.0). 인증 호출은 사용자가 대화로 제공한 서비스 계정으로 **읽기(GET)만** 수행했고 값·토큰은 기록하지 않는다. 정책 변경·확인 처리·Email/SMS 발송은 실행하지 않았다.

Swagger 문서 인증(없음 — 공개)과 서비스 사용자 인증(Bearer JWT, 023-common-api-auth 구현)을 구분한다. 이 문서는 Swagger에 기록된 내용만 옮기고 미기재는 "미기재"로 남긴다.

## 0. 이 화면의 API 식별

- 사용: 태그 `관측 > 알람 (발생 이력)` 5개 + `관측 > 알람 (정책)` 8개 = **13 endpoint**. description이 Figma 화면(확장 서브테이블, 메시지 모달, 위저드 4단계, 하단 상세 탭)을 직접 언급한다.
- **사용하지 않음(동명 오인 주의)**: 태그 `알람`의 `/api/v1/monitoring/alarms/rules*`(규칙 CRUD), `/monitoring/alarms/history`(mdcId·status 파라미터, `ApiResponseObject`), `PATCH /monitoring/alarms/history/{alarmId}/status` — 다른 세대의 API로 화면 설명이 없다.
- 부가 동작 endpoint **부재**: 알람 이력/정책 Excel·CSV 내보내기, 정책 활성/비활성 토글, 알람 삭제, 재전송.

## 1. 실측 요약 (2026-09-08, ADMIN 계정 읽기 호출)

| 호출 | 결과 |
|------|------|
| 위 13 endpoint 중 GET 10종(목록·상세·후보·카탈로그·미존재 id 포함) | **전부 403, body 0바이트** |
| 같은 토큰 `GET /monitoring/resource-explorer/root/roles`, `/topology/deploy-zones`, `/monitoring/alarms/history`(legacy), `/users` | 200 |
| 결론 | 알람 화면 endpoint 컨트롤러의 **서버 권한 설정 문제**(011 감사 로그와 동일 양상). 응답 표본·정렬 허용 필드·from/to 포맷·오류 형태는 실측 불가 → 스키마 기준으로만 기록 |

## 2. 발생 이력

### 2.1 목록 — `GET /api/v1/monitoring/alarms/histories` (`getHistories`)

description: "발생 일시/레벨/대상 자원/기준/관측값/역할/배포영역/정책명/전송 이력 수/확인 여부. 레벨(다중)·역할·배포영역·자원 유형·특정 자원(resourceId)·정책(policyId — 정책 탭 발생 이력)·기간·키워드 필터와 컬럼 정렬, 페이징. page 1부터, sort '{필드},{asc|desc}', from/to 미지정 시 오늘 00시~현재."

| query | type | default | 비고 |
|-------|------|---------|------|
| `level` | string[] enum `INFO\|WARNING\|CRITICAL` | — | 다중 |
| `roleId` | string | — | 값 출처 미기재(§6 옵션 API 참조) |
| `deploymentId` | string | — | |
| `resourceType` | string | — | enum 아님(자유 문자열) |
| `resourceId` | string | — | 자원 탐색기용 — 010 미사용 |
| `policyId` | int64 | — | 정책 발생 이력 탭 |
| `keyword` | string | — | 검색 대상 필드 미기재 |
| `from`, `to` | string | 오늘 00시~현재 | 포맷 미기재 |
| `page` | int32 ≥1 | 1 | |
| `size` | int32 1~100 | 10 | |
| `sort` | string | `occurredAt,desc` | 허용 필드 미기재 |

응답 `ApiResponse<PageResponse<AlarmHistoryListItemResponse>>` — `items[]`, `page`, `size`, `totalElements`(int64), `totalPages`.

`AlarmHistoryListItemResponse`: `alarmId`(int64), `occurredAt`(date-time), `level`(enum), `resourceType`, `resourceId`, `resourceName`, `criterion`, `observedValue`, `roleName`, `deploymentId`, `policyId`(int64), `policyName`, `deliveryCount`(int64), `acknowledged`(boolean). **required·nullable 선언 없음**(전 스키마 공통). 확인자·확인 시각·전송 상세는 목록에 없다.

### 2.2 전송 이력(확장 행) — `GET /api/v1/monitoring/alarms/histories/{alarmId}/deliveries` (`getDeliveries`)

description: "목록 행 확장 서브테이블 — 대상(개인/조직)별 Email·SMS 전송 결과. 개인은 채널별 단일 상태, 조직은 채널별 성공/전송중/실패 카운트."

응답 `ApiResponse<AlarmDeliveryResponse[]>`. `AlarmDeliveryResponse`: `deliveryId`(int64), `targetType`(enum `INDIVIDUAL\|ORGANIZATION`), `targetName`, `targetId`, `channels: ChannelSummary[]`. `ChannelSummary`: `channel`(enum `EMAIL\|SMS`), `status`(enum `SUCCESS\|SENDING\|FAILED` — 개인), `successCount`·`sendingCount`·`failedCount`(int64 — 조직). 페이징 없음.

### 2.3 메시지 상세 — `GET /api/v1/monitoring/alarms/histories/{alarmId}/deliveries/{deliveryId}/message` (`getMessageDetail`)

query `channel`* enum `EMAIL\|SMS`. 응답 `AlarmMessageDetailResponse`: `policyName`, `resourceName`, `channel`, `targetType`, `targetName`, `totalRecipientCount`(int32), `resultSummary { successCount, failedCount }`, `messageBody`(string 1개), `recipients: Recipient[]`. **`Recipient`는 `{ targetType, targetId }` 두 필드만** — 이름·로그인 ID·수신 주소·전송 결과·실패 사유·전송 일시가 스키마에 없다(description은 있다고 서술 → 계약 모순, §7).

### 2.4 알람 확인 내역 — `GET /api/v1/monitoring/alarms/histories/{alarmId}/acknowledgement` (`getAcknowledgement`)

응답 `AlarmAcknowledgementResponse`: `occurredAt`, `level`, `resourceType`, `resourceName`, `criterion`, `observedValue`, `acknowledgedAt`(date-time), `acknowledgedBy`, `content`.

### 2.5 알람 확인 — `POST /api/v1/monitoring/alarms/histories/{alarmId}/acknowledge` (`acknowledge`)

description: "미확인 알람을 확인 처리 — 확인 내용(필수) 저장, 확인자·확인 시각은 인증 사용자 기준 서버 기록." body* `AlarmAcknowledgeRequest { content: string }`(required 배열 없음 — description상 필수). 응답 `AlarmAcknowledgementResponse`. 이미 확인된 알람에 대한 응답·중복 호출 동작 미기재. **이 단계에서 호출하지 않았다.**

## 3. 정책

### 3.1 목록 — `GET /api/v1/monitoring/alarms/policies` (`getPolicies`)

query: `roleId`, `deploymentId`, `resourceType`, `resourceId`(탐색기용), `level`(단일 enum), `keyword`, `page`(1~), `size`(≤100), `sort`(기본 `createdAt,desc`). 응답 `PageResponse<AlarmPolicyListItemResponse>`: `policyId`, `policyName`, `roleName`, `deploymentId`, `resourceType`, `targetResourceCount`(int64), `criterion`, `level`, `createdBy`, `createdAt`. **알림 방식(channels)·수정 일시·설명은 목록에 없음**(상세에 있음).

### 3.2 상세 — `GET /api/v1/monitoring/alarms/policies/{policyId}` (`getPolicy_1`)

응답 `AlarmPolicyDetailResponse`: `policyId`, `alarmType`(enum `METRIC\|LOG`), `policyName`, `roleId`, `roleName`, `deploymentId`, `resourceType`, `targetScope`(enum `ALL\|INDIVIDUAL`), `criterion`(string), `level`, `channels`(enum[] `EMAIL\|SMS`), `durationSeconds`(int32), `createdBy`, `createdAt`, `updatedAt`, `description`. **조건의 구조화 필드(metricType·metric·operator·threshold)·대상 자원 목록·수신자 목록은 없음** → 각각 §3.5·§3.6·criterion 문자열.

### 3.3 생성 — `POST /api/v1/monitoring/alarms/policies` (`createPolicy_1`)

description: "위저드 4단계 payload. 로그 알람의 조건 필드는 화면 확정 전 잠정." body* `AlarmPolicyRequest`:

| field | type | 비고 |
|-------|------|------|
| `alarmType` | enum `METRIC\|LOG` | 화면은 METRIC만 선택 가능 |
| `policyName`, `roleId`, `deploymentId`, `resourceType`, `description` | string | |
| `targetScope` | enum `ALL\|INDIVIDUAL` | |
| `targetResourceIds` | string[] | INDIVIDUAL 시 |
| `condition` | `Condition { metricType, metric, operator enum GT\|GTE\|LT\|LTE\|EQ, threshold number(double), level enum, logLevel, logKeyword }` | logLevel·logKeyword는 LOG용 |
| `delivery` | `Delivery { durationSeconds int32, channels enum[], recipients: Recipient[]{targetType, targetId} }` | |

required 배열 없음(서버 검증 규칙 미기재). 응답 `AlarmPolicyDetailResponse`. 오류 응답 미문서화.

### 3.4 편집 — `PUT /api/v1/monitoring/alarms/policies/{policyId}` (`updatePolicy_1`) — body·응답 3.3과 동일.

### 3.5 대상 자원 — `GET /api/v1/monitoring/alarms/policies/{policyId}/resources` (`getPolicyResources`)

query `keyword`, `page`, `size`, `sort`(기본 `name,asc`). 응답 `PageResponse<AlarmPolicyResourceResponse { resourceId, name, alias }>`.

### 3.6 전송 대상 — `GET /api/v1/monitoring/alarms/policies/{policyId}/recipients` (`getPolicyRecipients`)

응답 `AlarmPolicyRecipientResponse[] { targetType enum, targetId, name }`. 페이징 없음.

### 3.7 복제 — `POST /api/v1/monitoring/alarms/policies/{policyId}/duplicate` (`duplicatePolicy`)

description: "선택한 정책의 설정을 복사한 **새 정책을 생성**." body 없음. 응답 `AlarmPolicyDetailResponse`(새 정책). 서버가 즉시 생성한다 — 화면의 "값 채운 마법사" 흐름과 다름(차이표 참조).

### 3.8 삭제 — `DELETE /api/v1/monitoring/alarms/policies` (`deletePolicies`)

query `ids`* int64[] (콤마 구분 다중). 응답 `ApiResponseVoid`. description: "목록 체크박스로 선택한 정책들을 삭제."

### 3.9 수신자 후보 — `GET /api/v1/monitoring/alarms/policies/recipient-candidates` (`getRecipientCandidates`)

query `keyword`. 응답 `AlarmRecipientCandidatesResponse { organizations: OrgNode[] }`, `OrgNode { orgId, name, members: Member[]{ userId, name } }`. **1단계 트리(하위 조직 중첩 필드 없음)** — description의 "하위 조직·멤버"와 달리 `OrgNode`에 children이 없다.

### 3.10 메트릭 카탈로그 — `GET /api/v1/monitoring/alarms/policies/metric-catalog` (`getMetricCatalog`)

query `resourceType`. 응답 `AlarmMetricCatalogResponse[] { metricType, metrics: MetricOption[]{ metric, displayName, unit } }`. description: "미리보기 차트는 자원 탐색기 trend API를 재사용."

## 4. 미리보기 차트(위저드 2단계) — 자원 탐색기 trend API

- 노드: `GET /monitoring/resource-explorer/node/{nodeId}/metrics/trend` query `metric` enum `CPU\|MEMORY\|FILE_SYSTEM\|NETWORK\|GPU\|VRAM`, `interval` enum `LAST_10M\|LAST_1H\|LAST_6H\|LAST_24H\|LAST_30D\|LAST_90D`(기본 LAST_10M).
- VM: `GET /monitoring/resource-explorer/vm/metrics/trend` query `nsId`*·`infraId`*·`nodeId`*·`roleName`·`metric`·`interval`.
- 특정 자원 식별자가 필수 → 대상 미선택·`ALL` 범위에서는 호출 불가. 카탈로그의 `metricType`과 trend `metric` enum의 대응은 미기재.

## 5. 공통

- 인증: 전역 Bearer(023 apiClient가 주입). 미인증·변조·권한 부족 모두 403 빈 body(023 실측).
- envelope `{ success, data, message }`. 404는 `{ success:false, message }`(023 실측, `/users`). 알람 endpoint의 404/400 형태는 미확인.
- date-time 문자열 시간대 미기재(011과 동일 처리: 로컬 표시).

## 6. 필터 옵션 출처(알람 태그 외)

| 화면 필터 | 후보 API | 응답 | 비고 |
|-----------|----------|------|------|
| 역할 | `GET /monitoring/resource-explorer/root/roles` (200 실측) | `PageResponse<RoleListItemResponse{ roleName, name, ... }>` — "현재 사용자 토큰에 부여된 역할만" | 알람 API 파라미터명은 `roleId` — `roleName`과 동일한지 미기재(§7) |
| 배포영역 | `GET /topology/deploy-zones` (200 실측) | `ApiResponseListMapStringObject` — **키 미정의** | 표시명·id 키 미기재(§7) |
| 대상 자원 유형 | 없음 | — | 알람 API `resourceType`는 자유 문자열. 화면 옵션(노드/가상머신/GPU) 값 문자열 미기재 |
| 대상 자원(INDIVIDUAL) | 알람 태그에 없음. 노드는 `GET /monitoring/resource-explorer/mdc/nodes`(roleName·mdcId 필터) 후보 | | `targetResourceIds`가 어떤 id인지 미기재(§7) |

## 7. 계약 모순·미확정 (사용자 결정 아님 — 백엔드 확인 필요)

1. 메시지 상세 `recipients: Recipient{targetType,targetId}`만 — description의 수신 주소·전송 결과·실패 사유·전송 일시 부재.
2. `roleId`(요청) vs `roleName`(목록 응답·역할 API) 동일 여부.
3. `deploy-zones` 응답 키 미정의.
4. `targetResourceIds`·`resourceType`의 값 체계, 대상 자원 후보 조회 API.
5. 정책 상세에 condition 구조 필드 없음 → 편집 프리필 불가(criterion 문자열만).
6. `recipient-candidates` OrgNode에 하위 조직 필드 없음(description과 불일치).
7. 카탈로그 `metricType` ↔ trend `metric` enum 대응.
8. 전 endpoint 403 — 권한 설정.
