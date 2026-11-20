# API ↔ UI 차이: 랙실장도 (019-rack-layout)

**Date**: 2026-09-17 | **Spec**: [spec.md](./spec.md) | **API 계약**: [contracts/api-contract.md](./contracts/api-contract.md)

Figma 13:128593(전체 화면)·13:148416(개별 랙)과 백엔드 OpenAPI(`http://101.79.72.52:8080/v3/api-docs`, 태그 `랙실장도`) 실측(2026-09-17, ADMIN 토큰) 사이의 차이를 기록한다.

**규칙**

- ID는 `RACK-LAYOUT-API-UI-DIFF-0NN` 형식이며 한 번 부여한 ID·결정은 재사용하지 않는다.
- 구현 시 해당 결정이 반영된 코드(컴포넌트·mapper·api 모듈)에 **동일 ID를 주석으로 남긴다**.
- "API 계약" 열의 **실측**은 이 세션에서 직접 호출해 확인한 응답, **문서**는 Swagger 기재만 확인한 항목이다.

---

## 1. 데이터 원천·식별자

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|----|-----------|----------|------|------|-----------|
| RACK-LAYOUT-API-UI-DIFF-001 | 랙 목록(Figma 7개 가로 배치) | **실측** `GET /api/v1/racks` → `{success, data: Rack[]}`. 현재 서버 데이터는 랙 **1개**(`2F-27-04`) | fixture(`fixtureRackLayoutRepository`)를 API 조회로 교체한다. `RackLayoutRepository`는 제거하고 `features/rack-layout/api/*` + TanStack Query 훅으로 전환(프로젝트 표준 — 024/008 선례) | FR-021의 fixture 전제는 "API 미연동" 단계 제약이었고 이번 단계에서 해소된다 | `repository/*` 삭제, `api/rackLayoutApi.ts`·`rackLayoutMapper.ts`·`rackLayoutQueries.ts` 신설, `RackLayoutPage` 주입 1줄 제거 |
| RACK-LAYOUT-API-UI-DIFF-002 | 랙 헤더 이름 `"[DCOJ]2F-Z1-01-01"` 형식(FR-009) | **실측** `Rack.name = "2F-27-04"` (대괄호 장소 코드 없음) | 서버 `name`을 **그대로** 표시한다. 이름 조합·파싱·접두사 생성 로직을 만들지 않는다 | 이름은 서버 권위값. Figma 문자열은 더미(research R-1c와 동일 판정) | `RackFrame` 헤더, quickstart S4, FR-009 |
| RACK-LAYOUT-API-UI-DIFF-003 | 랙 식별자 `id: string`(fixture 리터럴) | **실측** `Rack.id: number(int64)`, layout·hardware 경로 파라미터도 `int64` | 도메인 타입의 `RackLayout.id`를 `number`로 바꾼다. React `key`는 `String(id)` | 경로 파라미터 타입을 추측하지 않는다 | `types/rackLayout.ts`, query key, 컴포넌트 key |
| RACK-LAYOUT-API-UI-DIFF-004 | `totalUnits` 기본 42 고정(FR-010) | **실측** `Rack.totalUnits: 42`, layout 응답도 `totalUnits`·`units[]` 길이 42 | **서버 값**을 사용한다. 42 하드코딩을 제거하고 `units[]` 길이와 불일치하면 `units[]` 길이를 권위값으로 삼고 계약 오류로 기록 | 랙마다 U 수가 다를 수 있다 | `RackFrame`·`RackUnitGrid`·mapper |

## 2. 필터·검색

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|----|-----------|----------|------|------|-----------|
| RACK-LAYOUT-API-UI-DIFF-005 | 필터 6종(분류·장소·층·구역·열·위치) | **실측** `GET /api/v1/racks` 쿼리 `category`·`location`·`floorNo`·`zoneName`·`rowNo`·`positionNo` — 6종이 UI와 1:1 대응. 전부 **정확 일치**(`zoneName=27` → 0건, `zoneName=27구역` → 1건), 부분 일치·대소문자 무시 없음 | UI 필터 키를 API 파라미터명에 1:1 매핑한다: 분류=`category`, 장소=`location`, 층=`floorNo`, 구역=`zoneName`, 열=`rowNo`, 위치=`positionNo` | 실측 대응 | `model/rackLayoutFilters.ts` 필드명, mapper |
| RACK-LAYOUT-API-UI-DIFF-006 | 필터 옵션 목록(Select) | **문서·실측** 분류/장소/층/구역/열/위치 **옵션 조회 endpoint 없음**(태그 `랙실장도`는 GET 3종뿐). 계층(장소>층>구역>열>위치) 관계를 주는 API도 없음 | **무필터 `GET /api/v1/racks` 1회** 결과에서 옵션과 종속 계층을 파생한다(기존 `classificationOptions`·`locationOptionsFor` 재사용). 목록 표시와 필터링도 같은 응답에 대해 **클라이언트에서** 수행하고, 서버 필터 파라미터는 **이번 단계에서 사용하지 않는다** | ① 옵션을 만들려면 어차피 무필터 전체 목록이 필요하다 ② 장비명 검색(DIFF-008)이 클라이언트 처리라 필터만 서버로 보내면 두 경로가 갈린다 ③ 옵션 없는 값을 임의 생성하지 않는다. **전환 조건**: 랙 수가 한 화면 조회로 감당되지 않거나 서버가 옵션·keyword API를 제공하면 서버 필터로 전환한다 | `RackLayoutPage` 상태 조합, `rackLayoutQueries` (쿼리 키에 필터 미포함) |
| RACK-LAYOUT-API-UI-DIFF-007 | (해당 화면 요소 없음) | **문서** `GET /api/v1/racks`의 `mdcId` 파라미터, 응답 `Rack.mdcId`(실측 `"sample-mdc"`) | 필터·표시 어디에도 사용하지 않는다. MDC 선택 UI를 새로 만들지 않는다 | Figma에 MDC 요소가 없고 이 태그에 MDC 목록 API도 없다 | 없음(미사용 기록) |
| RACK-LAYOUT-API-UI-DIFF-008 | 검색어로 **랙 이름·장비명** 검색(FR-006) | **문서·실측** `/api/v1/racks`에 `keyword`·`name` 검색 파라미터 **없음**. 장비명은 layout 응답(`units[].assetName`)에만 존재 | 검색은 **클라이언트**에서 수행한다. 랙 이름은 목록 응답으로 즉시 매칭하고, 장비명은 조회된 layout 의 `assetName` 으로 매칭한다. **layout 로딩이 남아 있는 동안 장비명 검색 결과를 확정하지 않고** "장비 정보를 불러오는 중 — 결과가 더 늘어날 수 있습니다" 안내를 함께 표시한다(Clarification 2026-09-17) | 서버에 없는 검색 파라미터를 지어내지 않는다. 일부 랙만 검색한 결과를 전체 검색처럼 보이게 하지 않는다(사용자 지시) | `matchesRackFilter` 시그니처(devices → 로드된 layout), `RackViewport` 안내 줄 |

## 3. 랙 레이아웃(슬롯·장비)

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|----|-----------|----------|------|------|-----------|
| RACK-LAYOUT-API-UI-DIFF-009 | 랙별 슬롯·장비 배치 | Swagger 응답이 `ApiResponseMapStringObject`(**무형식**)라 문서만으로 계약 확정 불가. **실측** `GET /api/v1/racks/1/layout` → `{rackId, name, mdcId, totalUnits, usedUnits, freeUnits, powerCapacityKw, placement{category,location,floorNo,zoneName,rowNo,positionNo}, units[{unit, occupied, unitId?, assetName?, assetType?, bmcEndpointId?}]}` | **실측 형태를 계약으로 채택**하고 mapper에 런타임 검증을 둔다(필수: `units[]` 배열, 각 원소 `unit:number`·`occupied:boolean`). 불일치는 빈 데이터로 위장하지 않고 `MappingError`로 오류 상태를 표시한다(024 선례) | Swagger 무형식 + 실측 1건이라 형태가 바뀔 수 있다 | `api/rackLayoutApi.ts` DTO, `rackLayoutMapper.ts` |
| RACK-LAYOUT-API-UI-DIFF-010 | 장비는 `startUnit`+`unitSize`로 배치, 다중 U 블록 존재(FR-011/014) | **실측** layout은 **U 단위 점유만** 제공한다. `unitSize`·`startUnit` 필드 없음. 실측 데이터의 점유 U 9개는 모두 서로 떨어진 단일 U(`unitId` 1~9 각각 1U) — 즉 **병합 규칙은 미검증 가설**이다(Clarification 2026-09-17: 규칙 유지 + "미확정(백엔드 확인)" 표기). `Asset.unitSize`는 자산 API에 있으나 layout `unitId`와 자산 `id`를 잇는 키가 없고 **실측 `GET /api/v1/assets` = 빈 배열** | 연속된 U가 **같은 `unitId`** 를 가지면 하나의 장비 블록으로 병합하고(`startUnit` = 병합 구간 최소 U, `unitSize` = 구간 길이), 그렇지 않으면 1U 블록으로 렌더한다. **자산 API로 `unitSize`를 보완하지 않는다** | 병합 규칙은 응답만으로 판정 가능하고, 서버가 다중 U 장비를 같은 `unitId`로 표현하면 자동으로 다중 U 블록이 된다. 연결 키 없는 자산 조인은 추측 | `rackLayoutMapper.ts`(병합), `geometry.buildRackSegments`·`deviceBlockHeight`는 그대로 재사용 |
| RACK-LAYOUT-API-UI-DIFF-011 | 장비 색 3종(green/blue/purple), 색은 `colorKey` 매핑 1곳(FR-013) | **실측** 색·`colorKey` 필드 없음. `assetType` 문자열 제공 — 실측값 `SERVER`·`GPU_SERVER`·`STORAGE`·`NAS`·`FIREWALL`. `Asset.type` enum은 `SERVER·GPU_SERVER·SWITCH·SAN_SWITCH·STORAGE·UPS·PDU·OTHER`로 **layout의 값과 집합이 다르다**(`NAS`·`FIREWALL`은 enum 밖) | `assetType → colorKey`를 `rackPresentation`의 **매핑 1곳**에서 해석한다: green = `SERVER`·`GPU_SERVER`, blue = `SWITCH`·`SAN_SWITCH`·`FIREWALL`, purple = `STORAGE`·`NAS`. 그 외·누락·미지 문자열은 **gray fallback**(`colorKey: 'gray'` 추가). 색만으로 의미를 전달하지 않도록 장비 유형을 상세(DIFF-013)에 표기한다 | `assetType`은 enum이 아닌 자유 문자열로 취급해야 한다(실측이 enum을 벗어남). Figma 3색 밖 값을 초록으로 뭉뚱그리면 오해를 만든다 | `types/rackLayout.ts`(`RackDeviceColorKey`에 `'gray'` 추가), `rackPresentation.ts`, `RackDeviceBlock` |
| RACK-LAYOUT-API-UI-DIFF-012 | (해당 화면 요소 없음) | **실측** `usedUnits`·`freeUnits`·`powerCapacityKw`(0.0)·`createdAt`·`placement` | 화면에 렌더하지 않는다. `placement`는 목록 응답의 위치 필드와 중복이라 사용하지 않는다 | Figma에 대응 영역이 없고, 임의 KPI 영역을 만들지 않는다 | 없음(미사용 기록) |
| RACK-LAYOUT-API-UI-DIFF-013 | 장비 hover tooltip·선택·상세 **없음**(FR-015) | **실측** `GET /api/v1/racks/{rackId}/units/{unitId}/hardware` 존재 — BMC 연동 장비의 모델·시리얼·CPU·메모리·전원 상태 제공 | **FR-015를 개정하고 장비 상세를 포함한다.** 점유 슬롯 클릭 → `unitId`로 하드웨어 상세 **Modal** 조회. 미점유 슬롯·`unitId` 없는 슬롯은 클릭 대상이 아니다 | 사용자 지시("API가 지원하면 기존 유사 상세 디자인을 참고해 구성"). 조회 endpoint가 있는데 진입점을 만들지 않으면 기능이 사장된다 | 신규 `RackUnitHardwareModal`, `RackUnitGrid`/`RackDeviceBlock` 클릭 핸들러, FR-015 개정 |

**RACK-LAYOUT-API-UI-DIFF-013 — 새 화면 근거·수락 조건**

- **참고한 기존 디자인**: `src/features/alarm/components/MessageDetailModal.tsx`(innogrid `Modal` + 로컬 `KeyValueTable`, 읽기 전용 상세) — 같은 구조를 랙실장도 feature 안에 재구성한다. `KeyValueTable`은 alarm 전용 컴포넌트라 **cross-feature import 대신 feature 내부에 동일 패턴으로 구성**한다(008 PolicyTargetModal·009 InfoGrid 선례와 동일한 판단).
- **수락 조건**
  1. 점유 슬롯(`unitId` 있음) 클릭 시 Modal이 열리고, 헤더에 랙 이름과 `U{unit} · {assetName}` 을 표시한다.
  2. 본문은 Key-Value 표 1개 — 장비명·유형(`assetType` 원문)·BMC 엔드포인트·모델·제조사·시리얼·호스트명·전원 상태·상태(health)·CPU 모델·소켓 수·코어 수·스레드 수·메모리(GiB).
  3. 조회 중에는 로딩 문구, 실패 시 `role="alert"` 오류 문구 + 재시도(024/010 오류 문구 패턴 재사용).
  4. `success:true`인데 `data`가 없으면 오류가 아니라 **"BMC 미연동 장비로 하드웨어 정보를 제공하지 않습니다."** 안내(DIFF-014).
  5. `live=false`면 값 위에 **"마지막 수집: {collectedAt}"** 을 표기한다(DIFF-015).
  6. 닫기: X 버튼·Esc. 수정·전원 제어 등 **쓰기 동작 없음**(해당 API 없음).
  7. 미점유 슬롯·레일·헤더는 클릭해도 아무 일도 일어나지 않는다(포커스 가능한 요소로도 만들지 않는다).

## 4. 장비 하드웨어 상세 응답

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|----|-----------|----------|------|------|-----------|
| RACK-LAYOUT-API-UI-DIFF-014 | 상세 조회 성공/실패 2분기 | **실측** BMC 미연동 슬롯(`bmcEndpointId: null`, unitId 1·3) → **HTTP 200 + `{"success":true}`(data 키 없음)**. 없는 unitId(999) → **404 `{"success":false,"message":"실장 장비를 찾을 수 없습니다: 999"}`**. 없는 rackId → 404 `{"success":false,"message":"랙을 찾을 수 없습니다: 999"}` | 200 + data 없음 = **정상 상태(미연동 안내)**, 404 = 오류 상태로 분기한다. `apiClient.get`이 `undefined`를 돌려주므로 `undefined` 판정으로 처리하고, 빈 표를 렌더하지 않는다 | 실측. 200을 오류로 다루면 미연동 장비가 전부 오류로 보인다 | `rackLayoutQueries`(오류 분류), `RackUnitHardwareModal` |
| RACK-LAYOUT-API-UI-DIFF-015 | (화면 정의 없음) | **실측** `UnitHardware{ live: boolean, collectedAt: date-time, hardware: RedfishSystem }` — unit 9는 `live:false`, `collectedAt:"2026-09-10T23:55:00.983878Z"` | `live=true`면 실시간 값, `live=false`면 **"마지막 수집: {collectedAt}"** 을 Modal 상단에 표기한다. 값 자체는 동일하게 표시한다 | Swagger 설명("미도달 시 마지막 저장 스냅샷")과 실측 일치. 스냅샷을 실시간으로 오인시키지 않는다 | `RackUnitHardwareModal`, 날짜 포맷은 기존 공통 포맷 유틸 사용 |
| RACK-LAYOUT-API-UI-DIFF-016 | (화면 정의 없음) | **실측** `RedfishSystem`의 수치 필드는 null 가능 — unit 9에서 `coreCount: null`(`cpuCount:2`, `threadCount:64`, `memoryGiB:192`는 값 있음). Swagger에 required 표기 없음 | 모든 필드를 optional로 타입 정의하고, 값이 없으면 `'-'` 로 표시한다(0으로 대체하지 않는다) | 실측 null. 미수집과 0을 구분해야 한다 | DTO 타입, Modal 표시 |

## 5. 액션·상태·제외 범위

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|----|-----------|----------|------|------|-----------|
| RACK-LAYOUT-API-UI-DIFF-017 | 편집 아이콘(FR-016/017 — no-op seam) | **문서** 태그 `랙실장도`에 **쓰기 endpoint 없음**(GET 3종뿐). 랙 실장 위치는 `POST /api/v1/assets/ingest`(1세부 자산 수신, `rackLocation` 동기화)로만 변경된다 — 화면 편집용 API가 아니다 | **이번 연동에 포함하지 않는다.** 편집 버튼은 `disabled` + `aria-disabled` + tooltip "편집은 아직 지원하지 않습니다."로 바꾼다(클릭해도 아무 일 없는 활성 버튼보다 상태가 명확) | 배치 편집 API 부재. `assets/ingest`는 외부 수집용 upsert라 UI 편집에 전용하면 데이터 손상 위험 | `RackLayoutToolbar`, FR-017, Out of Scope 유지 |
| RACK-LAYOUT-API-UI-DIFF-018 | PDF 아이콘(FR-016/017 — no-op seam) | **문서** PDF 생성·내보내기 endpoint 없음(랙실장도·자산 관리 태그 모두) | **이번 연동에 포함하지 않는다.** PDF 버튼도 `disabled` 처리한다. PDF 라이브러리 추가 금지 유지 | API·라이브러리 모두 없음. 대규모 편집기·클라이언트 렌더러를 임의로 만들지 않는다 | `RackLayoutToolbar`, FR-017, Out of Scope 유지 |
| RACK-LAYOUT-API-UI-DIFF-019 | 새로고침 = 필터·검색·스크롤 초기화(FR-018 원안) | 서버 데이터가 원천이 되면 재조회가 필요 | 새로고침은 **필터·검색어·가로 스크롤을 유지한 채 랙 목록/레이아웃 쿼리를 무효화(재조회)** 한다. 재마운트 기반 초기화 로직은 제거한다 | 사용자 결정(Clarification 2026-09-17): API 연동 후 이 버튼의 목적이 "보고 있는 화면의 최신 데이터 확인"이며, 조건 해제 수단은 Select 선택 해제로 이미 있다 | `RackLayoutPage`, FR-018·SC-005, quickstart S7·S12 |
| RACK-LAYOUT-API-UI-DIFF-020 | 랙 목록 1회 조회 | layout은 **랙 1개당 1요청**(`/racks/{rackId}/layout`) — 일괄 조회 endpoint 없음 | 목록 조회 성공 후 `useQueries`로 랙별 layout을 병렬 조회한다(랙 목록 쿼리에 `enabled` 종속). 랙별로 로딩·오류를 독립 표시하고, 한 랙의 실패가 다른 랙을 가리지 않게 한다 | 일괄 endpoint 부재. 현재 랙 1개지만 N+1 구조임을 명시해 둔다 | `hooks/useRackLayoutQueries.ts`, `RackFrame` 랙별 상태 |
| RACK-LAYOUT-API-UI-DIFF-021 | 3D 탭 비활성(FR-002) | **실측** layout의 3D 관련 정보는 `placement`(분류·장소·층·구역·열·위치 문자열)뿐 — 좌표·치수·방향 없음. Swagger summary의 "3D 배치용 위치 정보"는 이 문자열 묶음이다 | **3D 제외 범위를 그대로 유지**한다. `placement`로 3D 화면을 만들지 않는다 | 3D 렌더에 필요한 기하 정보가 없다 | 변경 없음(제외 유지 근거 기록) |
| RACK-LAYOUT-API-UI-DIFF-022 | 결과 0건 empty state(FR-007) | 서버 데이터 0건(`data: []`)과 필터 결과 0건이 구분된다. 권한 부족은 **403 빈 body**(023 실측 계약) | 상태를 4분기한다: 로딩 / 조회 실패(오류 문구 + 재시도) / 서버 랙 0건("등록된 랙이 없습니다.") / 필터·검색 결과 0건(기존 "조건에 맞는 랙이 없습니다."). 오류를 빈 목록으로 위장하지 않는다 | 010/024 오류 표시 선례, 공통 apiClient 403 계약 | `RackViewport`·`RackLayoutEmptyState`, FR-007 |

---

| RACK-LAYOUT-API-UI-DIFF-023 | 이상 슬롯 데이터(중첩·범위 초과) 처리 — 원안은 조용한 제외(FR-012 fixture 전제) | API 는 항상 `unit` 1~totalUnits 전체 슬롯을 주므로 "위치 누락" 개념이 없다. 중첩·범위 초과는 계약 위반 시에만 발생 | 렌더에서 제외하되 해당 랙에 **"표시할 수 없는 슬롯 N개"** 경고(`role="status"`)를 표시한다. 랙 전체를 오류로 막지 않는다 | 사용자 결정(Clarification 2026-09-17): 조용한 제외는 장비 부재로 오인되고, 랙 전체 오류는 정상 슬롯까지 잃는다 | `rackLayoutMapper`(제외 수 반환), `RackFrame` 경고 줄, FR-012 |
| RACK-LAYOUT-API-UI-DIFF-024 | U 번호 방향(화면 위아래) | **실측** layout 은 `unit: 1~42` 오름차순만 제공하고 **방향·면(front/rear) 필드가 없다** | **U1 = 랙 최하단, 화면 상단 = totalUnits** 로 고정한다(기존 좌표계 유지). 면 구분은 데이터가 없으므로 단일 면으로만 렌더하고 앞/뒤 모델을 만들지 않는다 | 사용자 결정(Clarification 2026-09-17). 데이터에 없는 위치 의미를 추측하지 않는다 | `geometry` 주석, `RackUnitGrid`, FR-011 |

| RACK-LAYOUT-API-UI-DIFF-025 | 랙별 layout 조회(일괄 endpoint 없음 — DIFF-020) | 랙 1개당 1요청. 랙 수 증가 시 동시 요청이 랙 수만큼 늘어난다 | **가시 영역 기반 지연 조회 + 동시 4건 제한**(입장 큐). 장비명 검색 중에는 필터 통과 랙 전체를 같은 제한으로 보강 조회하고, 완료 전까지 "결과 미확정" 안내를 유지한다 | 사용자 지시(무제한 병렬 금지) ↔ Clarification(검색 완전성) 충돌을 조회 모드 2종으로 해소. 새 동시성 라이브러리 없이 브라우저 `IntersectionObserver` + 상태 큐로 구현 | `hooks/useRackLayoutQueries.ts`, `RackViewport`(관찰 대상 등록), `RackLayoutPage` |

## 미확정 / 백엔드 확인 필요

1. **layout 응답 형태**(DIFF-009) — Swagger 무형식 + 실측 1건. 서버가 형태를 바꾸면 mapper 런타임 검증이 오류로 드러낸다.
2. **다중 U 장비 표현**(DIFF-010) — 다중 U 자산이 같은 `unitId` 로 연속 슬롯에 반복되는지 확인 필요. 실측 데이터에 다중 U 장비가 없어 병합 규칙은 **미검증**이며, 코드 주석에도 "미확정(백엔드 확인)" 으로 남긴다.
6. **U 방향·배치 면**(DIFF-024) — API 가 방향·front/rear 를 제공하지 않는다. 서버가 면 정보를 추가하면 좌표계·렌더를 재검토한다.
3. **`assetType` 값 집합**(DIFF-011) — layout의 `assetType`이 `Asset.type` enum을 벗어난다. 확정 목록을 받으면 매핑 표를 갱신한다.
4. **랙 편집 API**(DIFF-017) — 제공 계획 확인 시 별도 단계로 다룬다.
5. **랙 수 증가 시 필터·검색**(DIFF-006/008/020) — 서버 `keyword`·옵션·일괄 layout API가 생기면 서버 처리로 전환한다.


---

## 3D 확장 (2026-09-22) — API 부재 항목의 표현 대체

`/v3/api-docs` 재확인(2026-09-22): `Rack`·layout·`UnitHardware`·`Asset` 스키마는 2026-09-17 계약과 동일하며 3D 기하 필드가 없다. DIFF-021 의 "제외" 결론을 아래로 대체한다.

| ID | 화면 요구 | API 계약(실측) | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RACK-LAYOUT-API-UI-DIFF-026 | 랙 물리 치수(폭·깊이·U 높이)로 3D 랙 프레임 렌더(FR-030·033) | `Rack` 에 치수 필드 **없음**(`totalUnits`·`powerCapacityKw`·위치 문자열만) | **EIA-310 표현용 기본값**(1U 44.45mm·외폭 600·깊이 1000mm)을 `rack3dDefaults` 상수로 두고 범례에 "표현용 기본값" 표기. 데이터로 오해되지 않게 툴팁에 치수를 데이터처럼 표시하지 않는다 | 데이터에 없는 값을 사실처럼 꾸미지 않음(사용자 지시) | `model/rack3dDefaults.ts`, 범례 |
| RACK-LAYOUT-API-UI-DIFF-027 | 랙 3D 위치·방향(FR-033) | layout `placement` 는 `category/location/floorNo/zoneName/rowNo/positionNo` **문자열**. 좌표·방향·면 없음(DIFF-021·024 동일) | 필터 결과 **목록 순서대로 X축 일렬** 배치, 앞면 단일. 열·통로·층 평면을 만들지 않는다. 범례 "배치는 목록 순서(실제 위치 아님)" | 문자열을 좌표로 해석하는 것은 추측 | `placeRacks`, 범례 |
| RACK-LAYOUT-API-UI-DIFF-028 | 장비 외형(제조사·모델별 전면 디자인, FR-032) | layout `units[]` 는 `assetName`·`assetType` 만. `RedfishSystem.manufacturer/model` 은 클릭 후·BMC 연동 시만. `Asset.manufacturer/model/unitSize` 는 layout 과 **조인 키 없음**(`/api/v1/assets` 는 2026-09-17 실측 빈 배열) | **유형별 범용 모델**(`assetType`+`unitSize` → `DeviceModelKey`). 매핑 밖·로딩 실패 → `blank` + "대체 표현" 표기. 이름·제조사 문자열로 외형 추론 금지. "실제 장비 재현" 표기 금지(FR-034) | 검증되지 않은 외형은 사실 왜곡 | `rackPresentation.modelKeyForDevice`, 툴팁·범례 |
| RACK-LAYOUT-API-UI-DIFF-029 | 장비 깊이·앞/뒤 실장·케이블·후면 구성(FR-030·044) | 없음 | 장비 깊이는 범용 모델 고정값(표현용), 모든 장비 앞면 실장, **카메라 360° 허용 + 범용 모델 후면 형상 표시**(clarify 2026-09-22 Q3), 케이블·커넥터·PDU 배선·후면 실장 장비 없음, 범례에 후면 문구 | 후면 형상은 범용 모델의 일부이며 데이터 주장이 아님을 표기 | 범례·`Device3d` 후면 |
| RACK-LAYOUT-API-UI-DIFF-030 | 3D 탭 활성(FR-002 개정) — DIFF-021 결론 갱신 | (동일) | DIFF-021 의 "3D 제외 유지" 를 **폐기**하고 DIFF-026~029 의 대체 규칙으로 3D 를 구현한다. 기하 정보 부재 사실 기록은 유지 | 사용자 범위 변경(2026-09-22) | `RackLayoutTabs`(disabled 제거), 3D 패널 신설 |

**백엔드 요청 후보(구현 비차단)**: layout `units[]` 에 `assetId`(→ `Asset.unitSize/manufacturer/model` 조인), `Rack` 에 `widthMm/depthMm/heightMm`·`orientation`, 랙 좌표(`x/y/rotation`). 추가되면 DIFF-026~028 의 기본값·범용 모델을 데이터 값으로 교체한다.


---

# Phase 3 (2026-11-19) — 3D 운영 정보 패널

`/v3/api-docs` 전문 재조회(2026-11-19). **실측 없음**(계정 부재) — "문서" 는 OpenAPI 기재, "실측(09-17)" 은 기존 실측 인용. 상세 원천·Tier 는 `contracts/operational-data-contract.md`.

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RACK-LAYOUT-API-UI-DIFF-031 | 랙 총/사용/가용 U·점유율(FR-053) | layout `usedUnits`·`freeUnits`(실측 09-17 존재, 무형식 응답) + `units[].occupied` | **슬롯 집계를 권위값**으로 표시, 서버 `usedUnits/freeUnits` 는 보존해 대조·불일치 표기. DIFF-012 의 "미사용" 중 이 두 필드는 **개정** | 2D 슬롯과 1:1 일치가 SC-029. 서버 값을 조용히 신뢰하지 않음 | `RackLayout` 타입·mapper(보존), `summarizeRackCapacity` |
| RACK-LAYOUT-API-UI-DIFF-032 | 전력 용량·소비 전력 분리 표시(FR-056) | `Rack.powerCapacityKw`(double, 실측 0.0) 만 존재. 소비 전력 필드 없음(`Rack`·layout·물리 모니터링 전부). `/physical/power/trend` 는 MDC 단위 추세 | 전력 용량 = "전력 용량(서버 값)" 라벨, 0 그대로. **소비 전력(랙) = Tier C 미제공**. 장비 소비 전력은 DIFF-034 | spec B-2. 용량→소비 추정 금지 | `RackCapacitySummary.powerCapacityKw`, 전력 섹션 |
| RACK-LAYOUT-API-UI-DIFF-033 | 센서·알람을 장비에 연결(FR-057·060, spec B-1) | layout `unitId`·`bmcEndpointId`, Redfish `endpointId`·`hostName`, 스케줄러/탐색기/알람 `nodeId`·`resourceId` — **대응 관계 어떤 문서에도 없음**. 자산 `assetId` 는 조인 키 없음(DIFF-010·028) | 연결 키 원천 상수 `OPERATIONAL_LINK_SOURCE='none'`. **서버가 layout 에 `nodeId`/`resourceId` 를 주기 전까지 센서·소비 전력·알람 섹션은 `unavailable('not-linked')`**. 문자열 유사 매칭 금지 | FR-060·063, 사용자 지시 "확정 안 된 서버 데이터를 프론트가 추정하지 않음" | `model/operationalLink.ts`, 백엔드 요청 R-27-1 |
| RACK-LAYOUT-API-UI-DIFF-034 | 장비 온도·소비 전력 최근값(FR-057) | `GET /scheduler/nodes/{nodeId}` `NodeResponse.temperatureCelsius/powerWatts/powerCapacityWatts/gpu*`(문서). **수집 시각 없음**, `thermalState` 자유 문자열 | Tier B: 어댑터·섹션 구현, DIFF-033 연결 시 활성. freshness `unknown`("수집 시각 미제공"), 센서 상태 `unknown`+원문. 임계 판정 없음 | FR-058·059, R-24 | `api/rackOperationsApi.fetchNodeSnapshot`, `SensorReading` |
| RACK-LAYOUT-API-UI-DIFF-035 | 팬 속도 등 센서 목록(FR-057) | 서버 팬 속도 endpoint 없음. `fanSpeedPercent` 는 GPU 장치(`node/{id}/gpu/devices/{gpuId}/summary`) 전용. `/monitoring/physical/{serverId}` 는 설명·형태 공백 | Tier C **미제공**. 고정 센서 목록을 만들어 빈 항목을 채우지 않음(FR-057). `/physical/{serverId}` 는 실측 후 재판정(R-27-2) | FR-063 | 센서 섹션 "미제공" 상태 |
| RACK-LAYOUT-API-UI-DIFF-036 | 선택 없음 단계 상태 집계(US10-1·FR-055·062) | 랙 집합 요약 API 없음(R-23). 상태는 장비별 hardware 조회뿐 | **spec 개정**: 선택 없음 = 레이아웃 파생값(랙 수·U·장비 수·유형)만 즉시 표시, 상태 건수는 **캐시된 랙의 결과만 합산 + "n/N 랙 조회됨"**. 상태 집계 조회는 **랙 선택 단계에서만** 수행. 모든 랙 상세를 선제 호출하지 않음 | 사용자 설계 원칙(요약 API 없으면 전체 상세 호출 금지) > spec FR-062 | spec US10-1·FR-062 주석 개정, `useRackHealthAggregate(rackId)` |
| RACK-LAYOUT-API-UI-DIFF-037 | 상태 4단계·미수집 사유(FR-055, B-4) | hardware 3분기(실측 09-17): 200+data 없음 / 200+live / 404. `health`·`powerState` 자유 string(실측 `OK`·`On` 1건) | `HEALTH_BY_REDFISH {OK,Warning,Critical}` 단일 상수, 그 외 `unknown`+원문. `bmcEndpointId===null` 장비는 **호출 없이** `bmc-not-linked`. "센서 미지원"·"수집 전" 사유는 사용하지 않음 | 정상 간주 금지. 호출 절감 | `toDeviceHealthReading`, 배지 맵 |
| RACK-LAYOUT-API-UI-DIFF-038 | 활성 알람(FR-060) | `alarms/histories` `resourceType node\|vm\|gpu`·`resourceId`, 응답 `status OPEN\|ACKNOWLEDGED\|RESOLVED`·`inhibited`. 서버 `status` 필터 없음. 알람 feature 실측(09-15) ADMIN 403 | Tier B: `fetchHistories` 재사용, 클라이언트 활성 판정 `OPEN\|ACKNOWLEDGED && !inhibited`. 알람 mapper 에 `status`·`inhibited` 가산. 403 은 `fetch-failed` 로 표면화 | clarify Q4, R-25 | `features/alarm/api/alarmMapper.ts`(+2필드), `isActiveAlarm` |
| RACK-LAYOUT-API-UI-DIFF-039 | 알람 화면 이동 필터(FR-067) | 알람 화면은 URL 쿼리 미수용(010 in-page state) | 010 최소 확장: `?tab=history&resourceType&resourceId` 또는 `&searchField=RESOURCE_NAME&keyword` 를 **초기값으로만** 읽음. 쿼리 없으면 불변 | clarify Q9 | `AlarmPage`·`AlarmHistoryPanel` 초기화 1곳, 010 spec 영향 기록 |
| RACK-LAYOUT-API-UI-DIFF-040 | 자동 갱신 60초(FR-066) | 서버 수집 주기 미기재. hardware 는 호출 시 BMC 실시간 시도(문서) | 페이지 `setInterval` 60s + `visibilityState` 게이트 + 3D 탭 + 선택 대상 키만 invalidate(ResourceExplorerPage 선례). 집계·layout 은 제외. 도움말에 "화면 조회 주기" 명시 | spec B-5 | `RackLayoutPage` 갱신 effect, 도움말 섹션 추가 |

**백엔드 요청(구현 비차단 — Tier C/B 활성 조건)**: ① layout `units[]` 에 `nodeId`(또는 알람 `resourceId`) ② `Rack` 또는 랙 요약 endpoint 에 소비 전력 + `collectedAt` ③ 장비 센서 목록 endpoint(`{name,value,unit,status,collectedAt}[]`) ④ `NodeResponse` 에 `collectedAt` ⑤ `/monitoring/physical/{serverId}` 스키마 문서화 ⑥ 알람·스케줄러 태그 권한 확인.
