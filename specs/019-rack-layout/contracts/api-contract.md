# API Contract: 랙실장도 (019-rack-layout)

**Date**: 2026-09-17 | **Base**: `http://101.79.72.52:8080` (개발 Vite proxy / 운영 nginx `/api`)
**Spec**: `http://101.79.72.52:8080/v3/api-docs` · Swagger 태그 **`랙실장도`**
**실측**: 2026-09-17, `POST /api/v1/auth/login` 으로 발급한 ADMIN 토큰 사용. 아래 "실측"은 이 세션에서 직접 호출해 확인한 응답이다.

공통 사항은 `specs/023-common-api-auth/contracts/api-client-contract.md` 를 따른다 — `shared/api` 의 `apiClient` 가 `Authorization: Bearer` 주입, envelope(`{success, data, message}`) 언래핑, 401/403 갱신 1회 재시도를 담당한다. feature 는 `features/rack-layout/api/*` 에서만 `apiClient` 를 호출하고 컴포넌트는 TanStack Query 훅으로 소비한다.

**태그 `랙실장도` 의 전체 endpoint 는 아래 3개(GET 전용)뿐이다.** 쓰기·PDF·옵션 조회·일괄 layout endpoint 는 존재하지 않는다.

---

## 1. `GET /api/v1/racks` — 랙 목록

**Query parameters** (전부 optional, `string`)

| 파라미터 | UI 대응 | 비고 |
|----------|---------|------|
| `mdcId` | 없음 | 사용하지 않음 — RACK-LAYOUT-API-UI-DIFF-007 |
| `category` | 분류 | 정확 일치 |
| `location` | 장소 | 정확 일치 |
| `floorNo` | 층 | 정확 일치 |
| `zoneName` | 구역 | 정확 일치 |
| `rowNo` | 열 | 정확 일치 |
| `positionNo` | 위치 | 정확 일치 |

- **실측 — 일치 규칙**: `zoneName=27` → `data: []`, `zoneName=27구역` → 1건. **부분 일치·대소문자 무시 없음.**
- **실측 — 인코딩**: 한글 값은 percent-encoding 이 필요하다(`category=%EC%84%9C%EB%B2%84%EB%9E%99` → 200). 잘못 인코딩된 non-ASCII 바이트는 **403 빈 body** 로 거부된다. `URLSearchParams` 를 쓰는 공통 `apiClient` 는 자동으로 올바르게 인코딩한다 — 경로·쿼리를 직접 문자열로 조립하지 않는다.
- 6종 필터를 동시에 보내도 200 정상 동작(실측).
- **이번 단계에서는 필터 파라미터를 사용하지 않는다** — 무필터 1회 조회 후 클라이언트 필터(RACK-LAYOUT-API-UI-DIFF-006).

**Response** `ApiResponseListRack`

```jsonc
{ "success": true, "data": [ /* Rack */ ] }
```

`Rack` (Swagger required 표기 없음 → DTO 는 전부 optional 로 정의하고 mapper 에서 검증)

| 필드 | 타입 | 실측값 | UI 사용 |
|------|------|--------|---------|
| `id` | `integer(int64)` | `1` | 랙 식별자 · layout/hardware 경로 파라미터 (DIFF-003) |
| `name` | `string` | `"2F-27-04"` | 랙 헤더 이름 **그대로 표시** (DIFF-002) |
| `mdcId` | `string` | `"sample-mdc"` | 미사용 (DIFF-007) |
| `totalUnits` | `integer(int32)` | `42` | 슬롯 수 (DIFF-004) |
| `powerCapacityKw` | `number(double)` | `0.0` | 미렌더 (DIFF-012) |
| `category` | `string` | `"서버랙"` | 분류 필터·옵션 |
| `location` | `string` | `"연구동 전산실"` | 장소 필터·옵션 |
| `floorNo` | `string` | `"2F"` | 층 |
| `zoneName` | `string` | `"27구역"` | 구역 |
| `rowNo` | `string` | `"27열"` | 열 |
| `positionNo` | `string` | `"04"` | 위치 |
| `createdAt` | `string(date-time)` | `"2026-09-10T08:01:57.24783Z"` | 미렌더 (DIFF-012) |

**실측 데이터 규모**: 랙 **1건**. Figma 의 7개 가로 배치는 더미다 — 랙 1개만 렌더돼도 정상이며, 가로 스크롤은 랙이 늘어날 때만 생긴다.

**오류**: 미인증·권한 부족 → 403 빈 body(023 공통 계약). 그 외는 공통 처리.

---

## 2. `GET /api/v1/racks/{rackId}/layout` — 랙 레이아웃

**Path**: `rackId: integer(int64)`

**Swagger 응답 스키마는 `ApiResponseMapStringObject`(무형식)** 이므로 아래 **실측 형태를 계약으로 채택**한다(RACK-LAYOUT-API-UI-DIFF-009). mapper 에 런타임 검증을 두고, 어긋나면 `MappingError` 로 오류 상태를 표시한다.

```jsonc
{
  "success": true,
  "data": {
    "rackId": 1,
    "name": "2F-27-04",
    "mdcId": "sample-mdc",
    "totalUnits": 42,
    "usedUnits": 9,
    "freeUnits": 33,
    "powerCapacityKw": 0.0,
    "placement": { "category": "서버랙", "location": "연구동 전산실", "floorNo": "2F", "zoneName": "27구역", "rowNo": "27열", "positionNo": "04" },
    "units": [
      { "unit": 1,  "occupied": false },
      { "unit": 8,  "occupied": true, "unitId": 9, "assetName": "aio-01", "assetType": "SERVER",     "bmcEndpointId": "aio01" },
      { "unit": 20, "occupied": true, "unitId": 6, "assetName": "gpu-01", "assetType": "GPU_SERVER", "bmcEndpointId": "gpu01" },
      { "unit": 36, "occupied": true, "unitId": 3, "assetName": "Storage", "assetType": "STORAGE",   "bmcEndpointId": null },
      { "unit": 40, "occupied": true, "unitId": 1, "assetName": "방화벽",  "assetType": "FIREWALL",  "bmcEndpointId": null }
      /* … unit 1~42 전부, 오름차순 */
    ]
  }
}
```

**`units[]` 계약**

| 필드 | 타입 | nullable | 의미 |
|------|------|----------|------|
| `unit` | `number` | 아니오(필수 검증) | U 번호 **1 ~ totalUnits**, 오름차순. `unit=1` 이 최하단(기존 좌표계 `startUnit=1=최하단`과 일치 — 변경 없음) |
| `occupied` | `boolean` | 아니오(필수 검증) | 점유 여부 |
| `unitId` | `number` | `occupied=false` 면 **없음** | 실장 슬롯 식별자 — **하드웨어 상세 경로 파라미터**. 자산 `id` 가 아니다 |
| `assetName` | `string` | 미점유 시 없음 | 장비명(한글 가능) |
| `assetType` | `string` | 미점유 시 없음 | 자유 문자열. 실측 `SERVER·GPU_SERVER·STORAGE·NAS·FIREWALL` — `Asset.type` enum 을 벗어난다(DIFF-011) |
| `bmcEndpointId` | `string \| null` | **null 실측** | null 이면 BMC 미연동 → 하드웨어 상세가 비어 온다(DIFF-014) |

- **`unitSize`·`startUnit` 필드는 없다**(DIFF-010). 다중 U 블록은 "연속 U + 동일 `unitId`" 병합 규칙으로 파생한다.
- `usedUnits`/`freeUnits`/`powerCapacityKw`/`createdAt`/`placement` 는 렌더하지 않는다(DIFF-012).
- 일괄 조회 endpoint 가 없어 **랙 1개당 1요청**(DIFF-020).

**오류 — 실측**: 없는 rackId(999) → **404** `{"success":false,"message":"랙을 찾을 수 없습니다: 999"}`.

---

## 3. `GET /api/v1/racks/{rackId}/units/{unitId}/hardware` — 실장 장비 하드웨어 상세 (Redfish)

**Path**: `rackId: integer(int64)`, `unitId: integer(int64)` — `unitId` 는 layout `units[].unitId`.

**Response** `ApiResponseUnitHardware`

```jsonc
{
  "success": true,
  "data": {
    "live": false,
    "collectedAt": "2026-09-10T23:55:00.983878Z",
    "hardware": {
      "endpointId": "aio01",
      "manufacturer": "OEM",
      "model": "OPTIMUSiT L650",
      "serialNumber": "J90205WB",
      "hostName": "XCC-7D76-J90205WB",
      "powerState": "On",
      "health": "OK",
      "cpuModel": "Intel(R) Xeon(R) Gold 5416S",
      "cpuCount": 2,
      "coreCount": null,
      "threadCount": 64,
      "memoryGiB": 192
    }
  }
}
```

**3분기 계약 — 실측**

| 상황 | 응답 | UI |
|------|------|-----|
| BMC 연동 장비(unitId 9) | 200, `data` 있음. `live` 는 BMC 도달 시 `true`, 미도달 시 `false` + `collectedAt` 스냅샷(실측은 `false`) | 표 렌더. `live=false` 면 "마지막 수집: …" 표기(DIFF-015) |
| BMC 미연동 장비(unitId 1·3 — `bmcEndpointId: null`) | **200 `{"success":true}` — `data` 키 자체가 없음** → `apiClient.get` 은 `undefined` 반환 | 오류가 아님. "BMC 미연동 장비로 하드웨어 정보를 제공하지 않습니다." 안내(DIFF-014) |
| 없는 unitId(999) | **404** `{"success":false,"message":"실장 장비를 찾을 수 없습니다: 999"}` | 오류 문구 + 재시도 |

**`RedfishSystem` 필드**: 전부 optional/nullable 취급(`coreCount: null` 실측 — DIFF-016). 값이 없으면 `'-'`.

---

## 4. 사용하지 않는 인접 API (조사 결과)

| API | 판정 |
|-----|------|
| `GET /api/v1/assets`, `GET /api/v1/assets/{assetId}` (태그 `자산 관리`) | layout `unitId` ↔ 자산 `id` 연결 키가 없고, **실측 `GET /api/v1/assets` = `{"success":true,"data":[]}`**. `Asset.unitSize`·`rackLocation`·`mountPoint` 로 다중 U 를 보완하지 않는다(DIFF-010) |
| `POST /api/v1/assets`, `PUT/DELETE /api/v1/assets/{assetId}`, `POST /api/v1/assets/ingest` | 자산 관리(020)·외부 수집용 쓰기 API. 랙 배치 편집용이 아니다(DIFF-017) |
| `GET /api/v1/monitoring/physical/*` (태그 `물리 자산 모니터링`) | 물리 자산 모니터링 화면 소관. 랙실장도 상세는 Redfish hardware 로 충분하다 |
| `GET /api/v1/scheduler/mdc-*`, `/monitoring/resource-explorer/mdc/*` | MDC 전력·노드 조회. 랙실장도에 MDC UI 가 없다(DIFF-007) |

---

## 5. Query Key · 재시도 규약

```ts
export const rackLayoutKeys = {
  all: ['rack-layout'] as const,
  racks: ['rack-layout', 'racks'] as const,                                  // 무필터 목록(DIFF-006)
  layout: (rackId: number) => ['rack-layout', 'layout', rackId] as const,
  hardware: (rackId: number, unitId: number) => ['rack-layout', 'hardware', rackId, unitId] as const,
}
```

- 필터·검색어는 **쿼리 키에 넣지 않는다**(클라이언트 파생 — DIFF-006/008).
- 재시도: `401·403·404` 와 `MappingError` 는 재시도하지 않고 그 외 1회(024 `shouldRetry` 선례).
- polling·`refetchOnWindowFocus`·`refetchOnReconnect` 는 끈다. 갱신은 새로고침 버튼(DIFF-019)만.
- mutation 이 없으므로 공통 토스트(025 `meta.toast`)는 사용하지 않는다.


---

# Phase 3 보강 (2026-11-19) — 운영 정보 패널

**실측 없음**(이 세션 계정 부재). 아래는 `/v3/api-docs` 2026-11-19 문서 기준이며, 상세 해석·Tier·미제공 처리는 **`operational-data-contract.md`** 가 기준이다. 이 절은 기존 §1~5 와의 차이만 적는다.

## 6. 기존 3종의 추가 사용 필드

| endpoint | 추가로 읽는 필드 | 해석 |
|---|---|---|
| `GET /racks` | `powerCapacityKw` | 정격 **용량**(kW). `0.0` 그대로 표시. 소비 전력 아님(DIFF-032) |
| `GET /racks/{id}/layout` | `usedUnits`·`freeUnits`·`powerCapacityKw`(실측 09-17 형태) | mapper 가 `RackLayout` 에 보존. 권위값은 `units[].occupied` 집계(DIFF-031) |
| `GET /racks/{id}/units/{unitId}/hardware` | `live`·`collectedAt`·`hardware.health`·`hardware.powerState` | 상태 4단계·신선도 원천(DIFF-037). 3분기 계약(§3) 불변 |

## 7. 조건부 사용(Tier B — 연결 키 확정 전 호출하지 않음)

| endpoint | 태그 | 파라미터 | 응답 | 사용 조건 |
|---|---|---|---|---|
| `GET /api/v1/scheduler/nodes/{nodeId}` | 스케줄러 | `nodeId: string` | `ApiResponseNodeResponse` — `powerWatts`·`powerCapacityWatts`·`temperatureCelsius`·`gpuTemperatureCelsius`·`gpuPowerWatts`(double)·`thermalState`·`powerSource`(string) 외 20필드. **수집 시각 없음** | layout → `nodeId` 연결 키(DIFF-033) + 권한 실측 |
| `GET /api/v1/monitoring/alarms/histories` | 관측 > 알람 (발생 이력) | `resourceType=node`·`resourceId`·`size≤100`·`sort=occurredAt,desc` | `PageResponse<AlarmHistoryListItemResponse>` — `status OPEN\|ACKNOWLEDGED\|RESOLVED`, `inhibited`, `level`, `occurredAt`, `policyName`, `criterion`, `observedValue` | 동일 연결 키 + 알람 권한(09-15 ADMIN 403) |

## 8. 조사했으나 사용하지 않는 API

| API | 판정 |
|---|---|
| `GET /monitoring/physical/{serverId}` | summary·description 공백, `ApiResponseObject` 무형식, `serverId` 의미 미기재 → 실측 후 재판정(R-27-2) |
| `GET /monitoring/physical/temperature/trend`, `/power/trend` | `mdcId?`·`from*`·`to*` MDC 단위 추세, 무형식 → 최근값·랙 단위 아님 |
| `GET /monitoring/resource-explorer/node/{nodeId}/gpu/devices/{gpuId}/summary` | GPU 장치 fan/온도/전력 — 서버 센서 아님 |
| `GET /monitoring/resource-explorer/node/{nodeId}/system/info` | `hostname`·`lastCollectedAt` — 연결 키 **가설** 대조용(research R-22). 프론트 매칭에 쓰지 않음 |
| `GET /monitoring/resource-explorer/role/{roleName}/physical-root/summary`, `/mdc/summary` | 역할·MDC 노드 수·RUNNING/ERROR 카운트 — 랙·health 와 무관(R-23) |
| `GET /assets*` | 조인 키 없음(DIFF-010·028 유지) |

## 9. Query Key 추가

```ts
export const rackOperationsKeys = {
  all: ['rack-layout', 'ops'] as const,
  node: (nodeId: string) => ['rack-layout', 'ops', 'node', nodeId] as const,
  alarms: (nodeId: string) => ['rack-layout', 'ops', 'alarms', nodeId] as const,
}
// 장비 상태는 기존 rackLayoutKeys.hardware(rackId, unitId) 재사용(동일 응답)
```

- 재시도 규약 §5 동일. 자동 갱신(60s)은 선택 대상의 `hardware`·`node`·`alarms` 키만 invalidate(DIFF-040).
