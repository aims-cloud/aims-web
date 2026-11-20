# Operational Data Contract: 3D 운영 정보 패널 (019-rack-layout Phase 3)

**Date**: 2026-11-19 | **Spec**: [spec.md — 2026-11-19 범위 확장 (Phase 3)](../spec.md) | **Research**: R-20~R-27
**근거**: `/v3/api-docs` 2026-11-19 전문(문서). **실측 없음** — 이 세션에 백엔드 계정이 없어 모든 항목은 "문서" 이며, 2026-09-17 실측을 인용한 곳만 "실측(09-17)" 로 표기한다.

이 문서는 패널이 소비하는 **데이터 원천을 3단계(Tier)** 로 나누고, 각 원천의 필드·해석 규칙·미제공 처리를 정한다. Tier 는 구현 포함 여부를 결정한다.

| Tier | 의미 | 구현 |
|---|---|---|
| **A 확정** | 랙실장도 태그 3종 — 계약·실측(09-17) 존재 | Phase 3 에서 구현·검증 |
| **B 조건부** | endpoint 는 문서에 있으나 **랙/장비 연결 키 또는 권한이 미확인** | 어댑터·매핑·섹션 UI 는 구현하되 **연결 키 확인 전까지 비활성(unavailable)**. 활성화 조건을 코드 상수 1곳에 둔다 |
| **C 백엔드 선행** | endpoint·필드가 없음 | 구현하지 않음. 섹션은 `unavailable("미제공")`. 백엔드 요청 항목으로 기록 |

---

## 1. 섹션 ↔ 원천 매트릭스

| 패널 섹션 | 선택 없음 | 랙 선택 | 장비 선택 | 원천 | Tier |
|---|---|---|---|---|---|
| 용량(총/사용/가용 U·점유율) | 표시 랙 합계 | 랙 | — | layout `units[]`·`totalUnits`(+`usedUnits/freeUnits` 대조) | A |
| 전력 용량 | 합계(0 포함) | 랙 `powerCapacityKw` | — | `Rack.powerCapacityKw` | A |
| 소비 전력 | — | 미제공 | 노드 `powerWatts`(연결 시) | `scheduler/nodes/{nodeId}` | B(장비) / C(랙) |
| 장비 수·유형 분포 | 합계 | 랙 | — | layout `devices[]`(DIFF-010 병합) | A |
| 상태 4단계 건수 | 캐시된 랙만 합산 + "n/N 랙 조회됨" | 랙 장비 전수(BMC 연동 장비만 호출) | — | hardware `health`·응답 분기 | A |
| 장비 상태·전원·수집 시각 | — | — | 장비 | hardware `health`·`powerState`·`live`·`collectedAt` | A |
| 센서 최근값(온도) | — | 미제공 | 노드 `temperatureCelsius`(연결 시, 수집 시각 없음) | `scheduler/nodes/{nodeId}` | B |
| 센서 최근값(팬 속도 등) | — | 미제공 | 미제공 | 없음(GPU 장치 fan 은 서버 팬 아님) | C |
| 활성 알람 | — | 장비 알람 합산(연결 시) | 장비(연결 시) | `alarms/histories?resourceType=node&resourceId=` | B |

---

## 2. Tier A — 랙실장도 API 3종

기존 `api-contract.md` §1~3 계약을 그대로 쓴다. Phase 3 가 새로 읽는 필드와 해석만 적는다.

### 2.1 용량 파생 (layout)

```text
usedUnitsDerived  = count(units[].occupied === true)
freeUnitsDerived  = totalUnits − usedUnitsDerived
occupancyPercent  = totalUnits > 0 ? round1(usedUnitsDerived / totalUnits × 100) : null   // null → "—"
capacityMismatch  = (usedUnits !== undefined && usedUnits !== usedUnitsDerived)
                 || (freeUnits !== undefined && freeUnits !== freeUnitsDerived)
```

- 권위값은 **슬롯 집계**(FR-053). `capacityMismatch` 면 패널에 "서버 값과 불일치(서버 사용 U {usedUnits})" 표기. 값을 고치지 않는다.
- `totalUnits` 는 기존 mapper 규칙(DIFF-004: `units[]` 길이 권위)을 따른다.
- 장비 수 = `RackLayout.devices.length`(병합 후), 유형 분포 = `devices[].type` groupBy. `excludedUnitCount>0` 은 기존 경고 그대로.

### 2.2 전력 용량 (`Rack.powerCapacityKw`)

- 타입 `number(double)`, 실측(09-17) `0.0`. **정격 용량**으로 라벨링: "전력 용량(서버 값)". 단위 kW 고정(스키마명).
- `undefined/null` → `unavailable`("미제공"), `0` → `0 kW` 표시, 음수·NaN → "값 오류(원문)".
- 소비 전력로 표기하거나 용량에서 소비를 추정하지 않는다(FR-056·063).

### 2.3 장비 상태 (`hardware`)

응답 3분기(실측 09-17, DIFF-014·015)에 따라 **`DeviceHealthReading`** 을 만든다.

| 응답 | health | freshness | unavailableReason | 비고 |
|---|---|---|---|---|
| 200 + `data` 없음(`bmcEndpointId:null` 장비) | `unknown` | `unavailable` | `bmc-not-linked` | 호출 전에 layout `bmcEndpointId===null` 로 판정 가능 → **호출 생략** |
| 200 + `live:true` | 매핑(아래) | `fresh` | — | `collectedAt` 가 있으면 함께 표시(조회 시각 아님) |
| 200 + `live:false` | 매핑 | `stale` | — | "마지막 수집: collectedAt (n분 전)" |
| 404 / 5xx / 네트워크 | `unknown` | `unavailable` | `fetch-failed` | 재시도 제공 |
| `MappingError` | `unknown` | `unavailable` | `contract-error` | 재시도 제공·메시지에 필드 |

health 매핑(단일 상수 `HEALTH_BY_REDFISH`): `OK→normal`, `Warning→warning`, `Critical→critical`, **그 외·null → `unknown`(원문 병기)**. 대소문자 정규화는 하지 않는다(실측 값 그대로 키). `powerState` 는 health 에 영향 주지 않고 원문 표시.

### 2.4 미수집 사유 표시 (FR-055 사유 부제)

`unavailableReason` → 문구: `bmc-not-linked` "BMC 미연동" / `fetch-failed` "조회 실패" / `contract-error` "응답 형식 오류" / `not-linked` "대상 연결 정보 미제공"(Tier B 비활성) / `not-provided` "미제공"(Tier C) / `sensor-unsupported`·`not-collected-yet` 는 **센서 API 확정 전 사용하지 않음**(판정 불가 — spec B-4).

---

## 3. Tier B — 조건부 원천

### 3.1 연결 키 (활성화 조건 — R-27-1)

```ts
// model/operationalLink.ts
export type OperationalLinkSource = 'none' | 'layout.nodeId'   // 서버가 키를 주면 'layout.nodeId' 로 전환
export const OPERATIONAL_LINK_SOURCE: OperationalLinkSource = 'none'
export function resolveNodeId(device: RackDevice): string | null   // 'none' → 항상 null
```

- `null` 이면 소비 전력·센서·알람 섹션은 `unavailable('not-linked')`. 호출 자체를 하지 않는다.
- **금지**: `bmcEndpointId`·`hostName`·`assetName` 문자열 정규화로 `nodeId` 추정(FR-060·063). 가설은 research R-22 에만 둔다.
- 백엔드가 layout `units[]` 에 `nodeId`(또는 `resourceId`) 를 추가하면 DTO·mapper 에 optional 필드로 받고 상수만 바꾼다.

### 3.2 노드 최근값 — `GET /api/v1/scheduler/nodes/{nodeId}` (문서)

- 태그 `스케줄러`, 응답 `ApiResponseNodeResponse`. 사용 필드: `powerWatts`·`powerCapacityWatts`·`temperatureCelsius`·`gpuTemperatureCelsius`·`gpuPowerWatts`(number, nullable 선언 없음 → 전부 `number | null` 취급)·`thermalState`·`powerSource`(string, 원문 표시).
- **수집 시각 없음** → `freshness:'unknown'`, "수집 시각 미제공" 라벨(R-24).
- 단위는 필드명 내재: W·°C. 변환 없음.
- 센서 상태: `thermalState` 는 자유 문자열이라 **센서 상태 매핑을 만들지 않는다**(`unknown` + 원문). 임계값 판정 금지(FR-058).
- 404(노드 없음)·403 → 섹션 `fetch-failed`. 재시도 1회(공통 규약).
- 권한: 스케줄러 태그 권한 미확인(R-27-3 과 함께 실측).

### 3.3 활성 알람 — `GET /api/v1/monitoring/alarms/histories` (문서·알람 feature 실측 09-15)

- 파라미터: `resourceType=node`, `resourceId={nodeId}`, `size=100`(최대), `sort=occurredAt,desc`, `from/to` 미지정(전체). `status` **서버 필터 없음** → 클라이언트에서 활성 판정.
- 활성 판정(clarify Q4): `status ∈ {OPEN, ACKNOWLEDGED} && inhibited !== true`. `RESOLVED`·`inhibited===true` 제외. `status` 누락 행은 **활성으로 세지 않고** "상태 미제공" 으로 분리 표시.
- 재사용: `features/alarm/api/alarmApi.fetchHistories` + `features/alarm/api/alarmMapper` 에 `status`·`inhibited` 매핑 추가(가산). 레벨 배지 `AlarmLevelBadge`.
- 랙 단계 = 랙 장비별 결과 합산(연결 키 있는 장비만). 100건 초과 시 `totalElements` 로 "외 n건" + 알람 화면 이동.
- 권한: 09-15 실측 ADMIN 403 → `fetch-failed` 로 표면화(숨기지 않음).

### 3.4 알람 화면 이동 (FR-067, 010 최소 확장)

- 이동 URL: `/observability/alarm?tab=history&resourceType=node&resourceId={nodeId}` (연결 키 있을 때) / `/observability/alarm?tab=history&searchField=RESOURCE_NAME&keyword={장비명}` (없을 때).
- 010 변경: `AlarmPage` 가 `tab` 쿼리로 초기 탭, `AlarmHistoryPanel` 이 `resourceType·resourceId·searchField·keyword` 쿼리를 `initialHistoryQuery` 의 초기값으로만 사용(이후 상태는 기존대로 in-page). 쿼리 없으면 기존 동작 불변.

---

## 4. Tier C — 백엔드 선행 (구현하지 않음)

| 요구 | 부재 사실 | 백엔드 요청 | 현재 표시 |
|---|---|---|---|
| 랙 단위 소비 전력 | `Rack`·layout 에 없음, `/physical/power/trend` 는 MDC 단위 추세 | `Rack.powerUsageKw` + `collectedAt` 또는 랙 전력 최근값 endpoint | "소비 전력: 미제공" |
| 서버 팬 속도·다중 센서 목록 | 없음(GPU fan 만) | 장비 센서 목록 endpoint(`{name, value, unit, status, collectedAt}[]`) | 센서 섹션 "미제공" |
| 랙 집합 운영 요약 | 없음(R-23) | 랙 요약 endpoint(용량·상태 건수·전력) | 선택 없음 단계 = 레이아웃 파생값만 |
| 노드 최근값 수집 시각 | `NodeResponse` 에 없음 | `collectedAt` 추가 | freshness `unknown` |
| `/monitoring/physical/{serverId}` 형태 | summary·응답 무형식 | 스키마 문서화 + `serverId` 의미 | 미사용 |

---

## 5. 조회 규약

- Query key: 장비 상태는 기존 `rackLayoutKeys.hardware(rackId, unitId)` 를 **그대로 재사용**(같은 응답, 새 키 없음 — Modal 과 캐시 공유), 노드 `['rack-layout','ops','node',nodeId]`, 알람 `['rack-layout','ops','alarms',nodeId]`(api-contract §9).
- `staleTime` 60s(자동 갱신 주기와 동일), `refetchOnWindowFocus:false`(FR-027 선례). 자동 갱신은 페이지 `setInterval` 60s + `visibilityState` 게이트 + `activeTab==='3d'` + 선택 대상 키만 `invalidateQueries`(FR-066).
- 랙 단계 상태 집계: 해당 랙 `devices.filter(bmcEndpointId!==null)` 에 대해 `useQueries`, 동시 4건(기존 `CONCURRENCY_LIMIT` 재사용), 진행 "조회 n/N". BMC 미연동 장비는 호출 없이 `unavailable('bmc-not-linked')`.
- 재시도: `shouldRetry`(401/403/404/MappingError 미재시도, 그 외 1회) 재사용. 실패는 섹션 단위 `fetch-failed` 로 격리 — layout query·Canvas 에 전파하지 않는다(FR-061).
- 결과 보존: 2D 전환·패널 접기 시 캐시 유지(`hidden` 패턴), 선택 해제 시 `gcTime` 기본.
