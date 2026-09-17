# Feature Specification: 랙실장도 UI

**Feature Branch**: `019-rack-layout`

**Created**: 2026-09-04

**Updated**: 2026-09-17 — API 연동 준비(백엔드 `랙실장도` 태그 실측 반영). UI 구현(T001~T023)은 완료 상태이며, 이 갱신은 **fixture → 실 API 전환**과 그에 따른 요구사항 변경만 다룬다. 기존 FR·SC·Task ID 는 보존하고, 변경된 항목에는 변경 사유와 차이 ID 를 병기한다.

**Status**: UI 구현 완료 / API 연동 준비

**Input**: User description: "자산 관리 > 랙실장도 — 2D 랙 실장도만 구현(3D 탭은 표시하되 비활성). 상단 필터 Select 6종(분류 + 장소>층>구역>열>위치 계층 종속) + 검색(랙 이름·장비명) + 우측 편집/PDF/새로고침 아이콘. 2D 랙 목록 가로 배치(랙 폭 ~220px·간격 ~32px·가로 스크롤·최소 7개 fixture), 42U 슬롯(빈 슬롯 회색·레일·구분선), 장비 startUnit/unitSize 기반 배치(1U~다중 U, colorKey 녹/파/보라 계열, 큰 장비 중앙 장비명). Figma 13:128594. API 미연동 — RackLayoutRepository interface + fixture, 새 UI/랙 시각화/DnD/3D/PDF 라이브러리 금지, 랜덤 생성 금지."

## 개요

자산 관리 > 랙실장도 화면(`/asset/rack-layout`)을 구현한다. 2D/3D 탭 중 2D만 활성(3D는 비활성 표시), 상단에 분류 + 물리 위치 계층(장소>층>구역>열>위치) Select 6종과 검색창, 우측에 편집·PDF·새로고침 아이콘을 배치한다. 필터·검색은 AND로 결합되어 해당 랙만 표시하고, 각 랙은 42U 슬롯 프레임에 장비를 startUnit/unitSize 기반으로 렌더링한다(1U·다중 U, colorKey별 색). 데이터는 RackLayoutRepository 뒤 fixture가 제공하며 API·편집·PDF 생성은 연동 seam으로만 남긴다.

**[2026-09-17 갱신]** 데이터 원천이 백엔드 `랙실장도` API 3종(`GET /api/v1/racks`, `GET /api/v1/racks/{rackId}/layout`, `GET /api/v1/racks/{rackId}/units/{unitId}/hardware`)으로 바뀌고, 점유 슬롯 클릭 시 하드웨어 상세 Modal 이 추가된다. 2D 랙 시각화·공통 레이아웃·좌표계 규칙은 유지하며 3D·편집·PDF 는 제외를 유지한다.

## Clarifications

### Session 2026-09-04

- Q: 범위와 3D 처리 방식은? → A: **2D 랙 실장도만** 구현한다. 3D 탭은 표시하되 **disabled** 처리하고 콘텐츠·임시 그래픽을 만들지 않는다. INNOGRID Tabs가 개별 탭 disabled를 지원하지 않으면 **semantic tablist(role="tablist"/"tab")를 직접 구현**한다.
- Q: 랙·장비 배치 규칙은? → A: 랙은 **42U 기본**, **startUnit 방향은 화면 전체 단일 규칙**으로 통일, 장비 높이는 **unitSize 기반 계산**, 장비 실장 범위에는 **빈 슬롯을 중복 렌더링하지 않는다**. **중첩 장비·범위 초과 장비는 fixture 단계에서 검증**한다.
- Q: 필터·검색 동작은? → A: 분류는 **독립 필터**, 장소>층>구역>열>위치는 **종속 필터**이며 상위 변경 시 **모든 하위를 초기화**한다. 검색 대상은 **랙 이름과 장비명**. 조건은 AND.
- Q: 랙 인터랙션 범위는? → A: 랙은 줄바꿈 없이 **가로 스크롤**, **랙·장비는 클릭/선택 상태를 갖지 않는다**. 편집 버튼은 **UI만**(DnD 편집 미구현), PDF 버튼은 **다운로드 없는 integration seam**, 새로고침은 **필터·검색·스크롤 위치 초기화**.
- Q: 데이터 규칙은? → A: 랙 식별자는 fixture에서 **고유하게 관리**한다. 장비 색상은 **제한된 colorKey 매핑 한 곳에서 관리**하고 raw color를 데이터마다 넣지 않는다. API·실제 편집·PDF 생성·3D 렌더링은 범위 제외.

### Session 2026-09-17 (API 연동)

백엔드 `랙실장도` 태그 3종을 ADMIN 토큰으로 직접 호출해 실측한 결과를 기준으로 확정한다(전체 실측 근거: [contracts/api-contract.md](./contracts/api-contract.md), 차이 결정: [api-ui-differences.md](./api-ui-differences.md)).

- Q: 데이터 원천은? → A: fixture 를 **실 API 로 교체**한다. `RackLayoutRepository` 는 제거하고 `features/rack-layout/api/*` + TanStack Query 훅 패턴(024/008 선례)으로 전환한다. Mock 전용 제약(FR-021·FR-022 의 fetch 금지)은 이번 단계에서 **폐기**한다(RACK-LAYOUT-API-UI-DIFF-001).
- Q: 필터·검색은 서버 처리인가? → A: **클라이언트 처리**. 필터 옵션·계층 조회 endpoint 와 검색 파라미터가 모두 없어, 무필터 `GET /api/v1/racks` 1회 결과에서 옵션·필터·검색을 파생한다. 서버 필터 파라미터 6종은 존재하지만 이번 단계에서 사용하지 않는다(DIFF-006·008).
- Q: 장비 배치 데이터는? → A: `GET /racks/{rackId}/layout` 의 **U 단위 점유 배열**. `startUnit`·`unitSize` 필드가 없어 "연속 U + 동일 `unitId`" 병합으로 다중 U 블록을 파생한다. 자산 API 조인은 연결 키가 없어 하지 않는다(DIFF-009·010).
- Q: 장비 색은? → A: `assetType → colorKey` 매핑 한 곳(`rackPresentation`)에서 해석하고, 매핑에 없는 유형은 **gray** 로 처리한다(DIFF-011).
- Q: 장비 상세를 넣는가? → A: **넣는다.** `GET /racks/{rackId}/units/{unitId}/hardware` 가 있으므로 점유 슬롯 클릭 → 하드웨어 상세 Modal 을 추가한다. 기존 FR-015(클릭·상세 금지)를 개정한다(DIFF-013).
- Q: 편집·PDF 는? → A: **이번 연동에서 제외를 유지**한다. 쓰기·PDF endpoint 가 존재하지 않는다. 다만 no-op 활성 버튼 대신 `disabled` 상태로 바꿔 지원 여부를 드러낸다(DIFF-017·018).
- Q: 3D 는? → A: **제외 유지.** layout 의 `placement` 는 위치 문자열일 뿐 3D 좌표가 없다(DIFF-021).

### Session 2026-09-17 (API 연동 — 미확정 사항 확인)

- Q: 랙 슬롯의 U 번호 1번은 랙의 아래쪽인가 위쪽인가? → A: **U1 = 랙 최하단**(화면 상단이 `totalUnits`) — 현행 좌표계 유지. API 는 방향 정보를 주지 않으므로 이 규칙을 전 화면 단일 규칙으로 고정하고 데이터에서 방향을 추론하지 않는다.
- Q: 장비명 검색은 layout 미로딩 랙을 어떻게 다루는가? → A: **로딩 완료 전에는 결과를 확정하지 않는다.** 랙 이름 매칭은 즉시 적용하고, 장비명 검색어가 있는 동안 layout 로딩이 남아 있으면 "장비 정보를 불러오는 중 — 결과가 더 늘어날 수 있습니다" 안내를 함께 표시한다. 일부 랙만 검색한 결과를 전체 검색 결과처럼 보여주지 않는다.
- Q: 다중 U 장비는 어떻게 판정하는가? → A: **연속 U + 동일 `unitId` 병합**만 사용한다(이름·유형 기반 매칭 금지). 실측에 다중 U 장비가 없어 규칙은 **미검증**이므로 명세·코드에 "미확정(백엔드 확인)"으로 남기고, 병합되지 않는 점유 U 는 1U 블록으로 렌더한다. 자산 API 의 `unitSize` 로 높이를 보완하지 않는다.
- Q: 중첩·범위 초과 등 이상 슬롯 데이터는 어떻게 표시하는가? → A: **제외 + 경고 표시.** `sanitizeRackDevices` 로 렌더에서 제외하되 해당 랙에 "표시할 수 없는 슬롯 N개" 경고를 남긴다. 조용한 제외(사용자가 장비 부재로 오인)와 랙 전체 오류 처리(정상 슬롯까지 손실)는 모두 채택하지 않는다.
- Q: 새로고침 시 필터·검색·스크롤을 유지하는가? → A: **유지한다(FR-018 개정).** 새로고침은 재조회만 수행한다. 근거: API 연동 후 이 버튼의 목적이 "보고 있는 화면의 최신 데이터 확인"으로 바뀌었고, 조건 해제 수단은 각 Select 의 선택 해제로 이미 존재한다. 조건이 매번 초기화되면 특정 랙을 추적 관찰하는 흐름이 끊긴다.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 페이지 진입 (Priority: P1)

사용자가 자산 관리 > 랙실장도 메뉴로 진입한다 (Figma 13:128594). breadcrumb `CMP > 자산 관리 > 랙실장도`, 제목 "랙실장도".

**Why this priority**: 화면 골격이자 모든 흐름의 진입점.

**Acceptance Scenarios**:

1. **Given** 메뉴 진입, **Then** 2D 탭이 기본 선택되고 3D 탭은 표시되지만 비활성이다.
2. **Given** 3D 탭 클릭, **Then** 콘텐츠가 전환되지 않는다. 비활성 탭에 aria-disabled 등 접근성 상태를 제공한다.
3. "준비 중" 페이지·임시 3D 그래픽을 만들지 않는다.

---

### User Story 2 - 필터 (Priority: P1)

상단 Select 6종으로 랙을 필터링한다.

**Acceptance Scenarios**:

1. **Given** 상단 필터 행, **Then** 분류(~160px) · 장소 · 층 · 구역 · 열 · 위치(각 ~150px) Select가 순서대로 표시되고 미선택 시 "선택해주세요."를 표시한다.
2. **Given** 장소>층>구역>열>위치 계층, **Then** 상위 필터 변경 시 하위 필터가 초기화되고, 하위 옵션은 상위 선택에 종속된다.
3. **Given** 분류 필터, **Then** 물리 위치 계층과 독립적으로 동작한다.
4. **Given** 여러 조건 선택, **Then** 모든 조건이 AND로 적용된다. 옵션·관계는 fixture repository가 제공한다.

---

### User Story 3 - 검색 (Priority: P1)

필터 오른쪽 검색창(~280px, placeholder '검색어를 입력해주세요.')으로 랙을 찾는다.

**Acceptance Scenarios**:

1. **Given** 검색어 입력, **Then** 랙 이름 또는 실장 장비명이 일치하는 랙만 표시된다(Select 필터와 AND).
2. **Given** 결과 0건, **Then** 랙 프레임을 남기지 않고 empty state를 표시한다.

---

### User Story 4 - 랙 목록 (Priority: P1)

필터 아래 2D 랙 목록을 가로로 배치한다.

**Acceptance Scenarios**:

1. **Given** 랙 목록, **Then** 랙 폭 ~220px·간격 ~32px로 가로 배치되고, 화면 너비를 넘으면 줄바꿈 없이 가로 스크롤이 생긴다.
2. **Given** fixture, **Then** 고유 ID를 가진 랙이 최소 7개 제공되고, 랙 헤더에 "[DCOJ]2F-Z1-01-01" 형식 이름이 표시된다.

---

### User Story 5 - 랙 슬롯 (Priority: P1)

각 랙은 42U 슬롯 프레임으로 렌더링된다.

**Acceptance Scenarios**:

1. **Given** 랙, **Then** 42U 기본, U 슬롯은 일정한 높이·간격, 빈 슬롯은 연한 회색 배경·테두리, 좌우 레일·슬롯 구분선이 Figma처럼 표현된다.
2. **Given** 장비, **Then** startUnit·unitSize 기반으로 위치·높이를 계산하고 슬롯 방향·계산 규칙이 모든 랙에 동일하다.
3. **Given** 장비가 차지한 U 범위, **Then** 빈 슬롯을 중복 렌더링하지 않는다.
4. **Given** fixture, **Then** 장비 겹침이 없고, 범위(1~totalUnits)를 벗어나는 장비는 렌더링 전에 검증해 제외한다.

---

### User Story 6 - 장비 (Priority: P1)

랙 안의 장비 블록을 표시한다.

**Acceptance Scenarios**:

1. **Given** 장비, **Then** 1U 장비와 다중 U 장비가 표시되고, colorKey에 따라 녹색/파란색/보라색 계열 색을 사용한다(프로젝트 토큰·CHART_COLORS 매핑 우선 조사 — 계획 단계).
2. **Given** 다중 U(큰) 장비, **Then** 중앙에 장비명을 표시한다. 공간이 부족한 1U 장비는 텍스트를 숨길 수 있다.
3. 장비명은 fixture 제공(innogrid, host_001, host_002 등). 장비 이미지를 임의 생성하지 않는다.
4. 장비 hover tooltip·선택·상세 이동은 Figma에 없으므로 추가하지 않는다.

---

### User Story 7 - 우측 액션 (Priority: P2)

우측 상단에 편집·PDF·새로고침 아이콘을 표시한다.

**Acceptance Scenarios**:

1. **Given** 액션 영역, **Then** 편집 → PDF → 새로고침 순서로 아이콘이 표시되고 각각 tooltip 또는 aria-label을 가진다.
2. **Given** 편집·PDF 클릭, **Then** 동작하지 않는 integration seam이다(별도 Figma 화면 없음·PDF 라이브러리 금지). drag-and-drop·장비 추가/이동/크기 변경은 구현하지 않는다.
3. ~~**Given** 새로고침, **Then** 필터·검색어·스크롤 위치를 초기 상태로 복원하고 fixture 데이터를 다시 표시한다.~~ **[2026-09-17 개정]** **Given** 새로고침, **Then** 필터·검색어·가로 스크롤을 유지한 채 서버에서 데이터를 다시 조회해 표시한다.

---

---

### User Story 8 - 장비 하드웨어 상세 (Priority: P2, 2026-09-17 추가)

사용자가 랙 안의 실장 장비를 클릭해 하드웨어 정보를 확인한다. Figma 에 대응 화면이 없으나 조회 API 가 존재하므로 기존 읽기 전용 상세 Modal 디자인(alarm `MessageDetailModal` + Key-Value 표)을 참고해 구성한다(RACK-LAYOUT-API-UI-DIFF-013).

**Why this priority**: 랙실장도의 탐색 흐름(랙 → 슬롯 → 장비)을 완결시키는 조회 기능. 화면 골격(P1) 이후.

**Acceptance Scenarios**:

1. **Given** 점유 슬롯(`unitId` 있음), **When** 클릭, **Then** 하드웨어 상세 Modal 이 열리고 랙 이름·`U{unit} · {장비명}` 헤더와 Key-Value 표(장비명·유형·BMC 엔드포인트·모델·제조사·시리얼·호스트명·전원 상태·health·CPU 모델·소켓/코어/스레드 수·메모리)를 표시한다.
2. **Given** BMC 미연동 장비, **Then** 오류가 아니라 "BMC 미연동 장비로 하드웨어 정보를 제공하지 않습니다." 안내를 표시한다.
3. **Given** 스냅샷 응답(`live=false`), **Then** "마지막 수집: {collectedAt}" 을 함께 표시한다.
4. **Given** 조회 실패(404·403·네트워크), **Then** 오류 문구와 재시도를 제공하고 빈 표를 렌더하지 않는다.
5. **Given** 미점유 슬롯·레일·헤더, **Then** 클릭해도 아무 일도 일어나지 않는다(포커스 대상도 아니다).
6. 수정·전원 제어 등 쓰기 동작은 없다(해당 API 부재).

---

### Edge Cases

- 상위 필터(예: 장소) 변경 시 이미 선택된 하위(층~위치)가 모두 초기화되는가?
- 필터+검색 조합이 0건이면 랙 프레임 없이 empty state만 표시되는가?
- 42U를 가득 채우지 않은 랙에서 빈 슬롯과 장비 블록의 합이 정확히 totalUnits인가?
- 범위를 벗어난 장비 fixture(방어 케이스)가 조용히 제외되고 화면이 깨지지 않는가?
- ~~가로 스크롤 후 새로고침 시 스크롤이 처음으로 복원되는가?~~ **[2026-09-17 개정]** 새로고침 후 필터·검색어·가로 스크롤이 **그대로 유지**되고 데이터만 갱신되는가?
- 장비명 검색 중 일부 랙의 layout 이 아직 로딩 중일 때, 결과가 확정되지 않았음이 사용자에게 드러나는가?
- 이상 슬롯 데이터가 제외될 때 "표시할 수 없는 슬롯 N개" 경고가 해당 랙에 표시되는가?

## Requirements *(mandatory)*

### Functional Requirements

#### 진입·탭 (US1)

- **FR-001**: `/asset/rack-layout` 페이지를 제공해야 한다 — breadcrumb `CMP > 자산 관리 > 랙실장도`, 제목 "랙실장도", 기존 AppLayout·breadcrumb·title 구조 재사용 (Figma 13:128594).
- **FR-002**: 2D 탭 기본 선택, 3D 탭은 표시하되 비활성이어야 한다 — 클릭해도 콘텐츠 전환 없음, aria-disabled 등 접근성 상태 제공, "준비 중" 콘텐츠·임시 3D 그래픽 금지. INNOGRID Tabs가 개별 탭 disabled를 지원하지 않으면 semantic tablist를 직접 구현한다(Clarifications).

#### 필터 (US2)

- **FR-003**: 분류(~160px)·장소·층·구역·열·위치(각 ~150px) Select를 순서대로 표시하고 미선택 placeholder는 '선택해주세요.'여야 한다.
- **FR-004**: 장소>층>구역>열>위치는 계층 종속 — 하위 옵션은 상위 선택에 따라 결정되고, 상위 변경 시 하위 선택이 초기화된다. 분류는 독립.
- **FR-005**: 선택된 모든 필터 조건과 검색어는 AND로 적용해야 한다. 옵션·계층 관계는 fixture repository가 제공한다.

#### 검색 (US3)

- **FR-006**: 필터 우측 ~280px 검색창(placeholder '검색어를 입력해주세요.')은 랙 이름과 실장 장비명을 대상으로 하며, 일치하는 랙만 표시한다. **[2026-09-17 개정]** 서버에 검색 파라미터가 없어 클라이언트에서 매칭한다 — 랙 이름은 목록 응답, 장비명은 조회된 layout 의 `assetName` 기준(DIFF-008). **장비명 검색은 모든 랙의 layout 로딩이 끝나기 전에는 결과를 확정하지 않으며**, 로딩이 남아 있는 동안 "장비 정보를 불러오는 중 — 결과가 더 늘어날 수 있습니다" 안내를 함께 표시해야 한다. 일부 랙만 검색한 결과를 전체 검색 결과처럼 보여주지 않는다(Clarification 2026-09-17).
- **FR-007**: 결과 0건이면 랙 프레임 없이 empty state를 표시해야 한다. **[2026-09-17 개정]** 상태를 4분기한다 — 로딩 / 조회 실패(오류 문구 + 재시도) / 서버 랙 0건("등록된 랙이 없습니다.") / 필터·검색 결과 0건("조건에 맞는 랙이 없습니다."). 오류를 빈 목록으로 위장하지 않는다(DIFF-022).

#### 랙 목록·슬롯 (US4/US5)

- **FR-008**: 랙을 폭 ~220px·간격 ~32px로 가로 배치하고, 넘치면 줄바꿈 없이 가로 스크롤을 제공해야 한다(랙 임의 축소 금지).
- **FR-009**: ~~fixture는 고유 ID의 랙 최소 7개를 제공하고 헤더 이름은 "[DCOJ]2F-Z1-01-01" 형식이어야 한다.~~ **[2026-09-17 개정 — Mock 전용 조건 폐기]** 랙 목록·이름·개수는 `GET /api/v1/racks` 의 서버 값을 그대로 사용한다. 랙 식별자는 서버 `id`(number), 헤더 이름은 서버 `name`(실측 `"2F-27-04"`)이며 이름 조합·파싱 로직을 만들지 않는다. **최소 개수 요구를 폐기**한다 — 실측 랙은 1건이고 1건만 렌더돼도 정상이다(DIFF-002·003).
- **FR-010**: 랙은 42U 기본(totalUnits), U 슬롯 높이·간격 일정, 빈 슬롯 연한 회색 배경·테두리, 좌우 레일·슬롯 구분선을 Figma처럼 표현해야 한다. **[2026-09-17 개정]** `totalUnits` 는 **서버 값**을 사용한다(42 하드코딩 제거). layout `units[]` 길이와 불일치하면 `units[]` 길이를 권위값으로 삼고 계약 오류로 기록한다(DIFF-004).
- **FR-011**: 장비 위치·높이는 startUnit·unitSize로 계산하고 계산 규칙·슬롯 방향은 전 랙 동일해야 한다. 장비가 차지한 U 범위에는 빈 슬롯을 렌더링하지 않는다. **[2026-09-17 보강]** 서버는 U 단위 점유(`units[]`)만 제공하므로 mapper 가 **연속 U + 동일 `unitId`** 를 병합해 `startUnit`(구간 최소 U)·`unitSize`(구간 길이)를 파생한다. 병합되지 않는 점유 U 는 1U 블록이다. 좌표계는 **U1 = 랙 최하단, 화면 상단 = `totalUnits`** 로 고정한다 — API 가 방향 정보를 주지 않으므로 데이터에서 방향을 추론하지 않는다(Clarification 2026-09-17). 병합 규칙은 실측에 다중 U 장비가 없어 **미검증**이며 명세·코드에 "미확정(백엔드 확인)"으로 남긴다. `assetName`·`assetType` 기반 매칭은 사용하지 않는다(DIFF-010).
- **FR-012**: ~~장비 겹침 fixture는 허용하지 않으며,~~ **[2026-09-17 개정]** 서버 응답의 범위 이탈(`unit < 1` 또는 `unit > totalUnits`)·중복 점유는 `sanitizeRackDevices` 방어 계층으로 렌더 전에 제외한다. fixture 전제는 폐기하고, 검증 대상은 **API 응답**이다. 제외가 발생하면 화면을 깨뜨리지 않되 해당 랙에 **"표시할 수 없는 슬롯 N개" 경고를 표시**해야 한다 — 조용한 제외(장비 부재 오인)와 랙 전체 오류 처리는 채택하지 않는다(Clarification 2026-09-17).

#### 장비 (US6)

- **FR-013**: 1U·다중 U 장비를 표시하고 colorKey에 따라 녹색/파란색/보라색 계열을 사용해야 한다(기존 토큰·CHART_COLORS 매핑 우선 — 계획 단계 확정). colorKey→색 매핑은 한 곳에서 관리하고 데이터에 raw color를 넣지 않는다(Clarifications). 데이터 모델에 type을 유지해 색상만으로 의미를 전달하지 않는다. **[2026-09-17 개정]** 서버는 색을 주지 않고 `assetType` 문자열만 준다 — `assetType → colorKey` 매핑을 `rackPresentation` 한 곳에 두고(green: SERVER·GPU_SERVER / blue: SWITCH·SAN_SWITCH·FIREWALL / purple: STORAGE·NAS), **매핑에 없는 값·누락은 gray** 로 처리한다. `assetType` 은 enum 이 아닌 자유 문자열로 다룬다(실측값이 `Asset.type` enum 을 벗어남 — DIFF-011).
- **FR-014**: 다중 U 장비는 중앙에 장비명을 표시하고, 공간이 부족한 1U 장비는 텍스트를 숨길 수 있다. 장비 이미지 임의 생성 금지. **[2026-09-17 보강]** 장비명은 서버 `assetName` 이며 한글 값이 올 수 있다(실측 "방화벽").
- **FR-015**: ~~장비 hover tooltip·선택·상세 이동을 추가하지 않는다(Figma 미정의).~~ **[2026-09-17 개정 — DIFF-013]** 점유 슬롯은 클릭 가능해야 하며, 클릭 시 `GET /racks/{rackId}/units/{unitId}/hardware` 를 조회해 하드웨어 상세 Modal 을 표시해야 한다(US8). 미점유 슬롯·레일·헤더는 클릭·포커스 대상이 아니다. hover tooltip 과 다른 화면으로의 이동은 여전히 추가하지 않는다.

#### 우측 액션 (US7)

- **FR-016**: 편집·PDF·새로고침 아이콘을 순서대로 표시하고 각각 tooltip 또는 aria-label을 제공해야 한다.
- **FR-017**: ~~편집·PDF는 동작 없는 integration seam이다~~ **[2026-09-17 개정 — DIFF-017·018]** 편집·PDF 는 **이번 연동에서도 제외**한다(쓰기·PDF endpoint 부재). no-op 활성 버튼 대신 `disabled` + `aria-disabled` + tooltip("편집은 아직 지원하지 않습니다." / "PDF 내보내기는 아직 지원하지 않습니다.")로 지원 여부를 드러낸다. drag-and-drop·장비 추가/이동/크기 변경·실제 PDF 생성·PDF 라이브러리 설치 금지는 유지한다. `POST /api/v1/assets/ingest` 를 편집 용도로 전용하지 않는다.
- **FR-018**: ~~새로고침은 필터·검색어·랙 영역 스크롤 위치를 초기 상태로 복원해야 한다.~~ **[2026-09-17 개정 — Clarification 2026-09-17, DIFF-019]** 새로고침은 **필터·검색어·가로 스크롤 위치를 유지한 채** 랙 목록·레이아웃 쿼리를 무효화해 서버에서 다시 조회해야 한다. 조건 초기화는 각 Select 의 선택 해제로 수행한다. 재마운트 기반 초기화 로직은 제거한다.

#### 접근성·반응형

- **FR-019**: 탭·필터·검색·아이콘 버튼은 키보드로 조작 가능해야 한다.
- **FR-020**: 1920×1080 Figma 레이아웃 기준으로 구현하되 작은 화면에서는 랙 영역 가로 스크롤을 제공한다.

#### 데이터·연동 제약 (2026-09-17 전면 개정)

- **FR-021**: ~~RackLayoutRepository interface 뒤에 fixture 구현(fixtureRackLayoutRepository)을 두어야 한다~~ **[폐기 — Mock 전용 조건]** 데이터 원천은 실 API 다. `RackLayoutRepository`·`fixtureRackLayoutRepository` 를 제거하고 `features/rack-layout/api/`(DTO·fetch·mapper·query 규약) + `hooks/`(TanStack Query) 구조로 전환해야 한다. UI 컴포넌트는 API 를 직접 호출하지 않고 훅으로만 소비한다(CLAUDE.md §9, DIFF-001).
- **FR-022**: ~~fetch/axios/서버 URL/인증 헤더를 추가하지 않고~~ **[폐기 — Mock 전용 조건]** API 호출은 **공통 `shared/api` 의 `apiClient`** 로만 수행한다 — feature 가 `fetch`/`axios`/base URL/`Authorization` 헤더를 직접 다루지 않는다(023 계약). 경로·쿼리를 문자열로 조립하지 않고 `params` 로 전달한다(한글 값 인코딩 — api-contract §1). 다음 금지는 **유지**한다: 랜덤 데이터 생성, 새 UI·랙 시각화·DnD·3D·PDF 라이브러리 설치.
- **FR-023**: 랙 목록(`GET /api/v1/racks`)은 **무필터로 1회** 조회하고, 필터 옵션(분류 + 장소>층>구역>열>위치 계층)·필터링·검색을 그 응답에서 파생해야 한다. 서버 필터 파라미터 6종과 `mdcId` 는 이번 단계에서 사용하지 않으며, 그 이유와 전환 조건을 DIFF-006·007 에 기록한다.
- **FR-024**: 랙별 슬롯·장비는 `GET /api/v1/racks/{rackId}/layout` 으로 조회해야 한다. 일괄 조회 endpoint 가 없으므로 목록 조회 성공 후 랙별 병렬 조회(`useQueries`)하고, 랙마다 로딩·오류를 독립적으로 표시해 한 랙의 실패가 다른 랙을 가리지 않게 한다(DIFF-020).
- **FR-025**: layout 응답은 Swagger 상 무형식(`Map<String,Object>`)이므로 mapper 에 **런타임 검증**을 두어야 한다 — `units[]` 배열과 각 원소의 `unit:number`·`occupied:boolean` 을 필수로 검증하고, 불일치는 빈 데이터로 위장하지 않고 오류 상태로 노출한다(DIFF-009).
- **FR-026**: 하드웨어 상세 응답은 3분기로 처리해야 한다 — `data` 있음(표 렌더, `live=false` 면 수집 시각 표기) / 200 + `data` 없음(BMC 미연동 안내, 오류 아님) / 404·403·네트워크(오류 문구 + 재시도). `RedfishSystem` 의 모든 필드는 nullable 로 다루고 값이 없으면 `'-'` 로 표시한다(DIFF-014·015·016).
- **FR-027**: 조회 관련 재시도·갱신 정책은 `401·403·404`·계약 오류는 재시도하지 않고 그 외 1회로 하며, polling·windowFocus·reconnect 재조회는 끈다. 갱신은 새로고침 버튼으로만 한다(contracts/api-contract.md §5).
- **FR-028**: API 계약에 근거해 화면 요구를 변경한 항목은 `RACK-LAYOUT-API-UI-DIFF-0NN` 형식으로 `api-ui-differences.md` 에 **화면 요구 / API 계약 / 결정 / 근거 / 영향 범위**를 기록하고, 구현 코드에 **동일 ID 를 주석으로** 남겨야 한다.

### Key Entities *(2026-09-17 API 기준으로 갱신 — 상세 매핑은 data-model.md)*

- **RackSummary**(구 RackLayout 의 메타): id(number, 서버), name(서버 문자열), category(분류), location·floorNo·zoneName·rowNo·positionNo(물리 위치 계층), totalUnits(서버). 미사용 필드: mdcId·powerCapacityKw·createdAt.
- **RackLayout**: rack(RackSummary) + devices(RackDevice[]) + emptyUnits — layout 응답 `units[]` 에서 파생.
- **RackDevice**: unitId(number, 하드웨어 상세 키), name(assetName), type(assetType 원문 — 색상 비의존), startUnit(1~totalUnits), unitSize(≥1, 병합 파생), colorKey(green/blue/purple/gray), bmcEndpointId(nullable).
- **RackUnitHardware**: live(boolean), collectedAt(date-time), hardware(RedfishSystem — endpointId·manufacturer·model·serialNumber·hostName·powerState·health·cpuModel·cpuCount·coreCount·threadCount·memoryGiB, 전부 nullable).
- **필터 옵션(RackFilterOptions)**: 분류 목록 + 물리 위치 계층(장소>층>구역>열>위치) — **무필터 랙 목록 응답에서 파생**(권위값은 서버 응답).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자는 추가 안내 없이 필터·검색으로 원하는 랙을 찾고 장비 배치를 확인할 수 있다.
- **SC-002**: 화면이 Figma 13:128594와 구조·랙 프레임·장비 색·간격에서 일치한다.
- **SC-003**: 모든 랙에서 빈 슬롯 + 장비 U 합계가 totalUnits와 일치하고 장비 겹침·범위 이탈이 화면에 나타나지 않는다.
- **SC-004**: 상위 필터 변경 시 하위 필터 초기화, 필터+검색 AND 결합, 0건 empty state가 항상 성립한다.
- **SC-005**: ~~새로고침 후 필터·검색·스크롤이 초기 상태로 복원된다.~~ **[2026-09-17 개정]** 새로고침 후에도 필터·검색어·가로 스크롤이 유지되고 데이터만 갱신된다.
- **SC-006**: 7개 User Story의 Acceptance Scenario가 브라우저에서 통과한다.
- **SC-007** *(2026-09-17)*: 화면에 표시되는 모든 랙·슬롯·장비·하드웨어 값이 실 API 응답에서 오며, fixture·임의 생성 데이터가 코드에 남아 있지 않다.
- **SC-008** *(2026-09-17)*: 로딩 / 조회 실패 / 랙 0건 / 필터 결과 0건 / BMC 미연동 5가지 상태가 각각 구분되어 표시되고, 어떤 오류도 빈 목록·빈 표로 위장되지 않는다.
- **SC-009** *(2026-09-17)*: 점유 슬롯 클릭 → 하드웨어 상세 Modal 이 열리고 US8 수락 조건 6개가 모두 성립한다.
- **SC-010** *(2026-09-17)*: 새로고침 시 서버 재조회가 실제로 발생한다(네트워크 탭에서 `/api/v1/racks` 재요청 확인).
- **SC-011** *(2026-09-17)*: 계약에 근거해 변경한 모든 항목이 `api-ui-differences.md` 의 ID 를 코드 주석에 갖는다.

## Assumptions

- 라우트는 기존 menuTree의 자산 관리 하위 랙실장도 리프를 사용한다(정확한 path·label은 계획 단계 menuTree 대조 — 사용자 지정 `/asset/rack-layout`). 상세/하위 라우트 없음.
- 랙 이름은 물리 위치 필드 조합으로 fixture가 일관 구성한다(예: place 코드 DCOJ + 2F + Z1 + 01 + 01) — 이름 파싱·생성 로직은 만들지 않고 fixture 리터럴을 권위값으로 한다.
- 필터 옵션 계층은 화면 검증에 필요한 최소 fixture로 구성한다(장소 2곳 내외, 각 하위 1~2개) — 전체 자산 체계 임의 생성 금지.
- 2D/3D 탭은 innogrid Tabs의 개별 disabled 지원 여부를 계획 단계에서 설치 타입으로 확인하고, 미지원이면 semantic tablist 직접 구현으로 확정한다(Clarifications). 편집/PDF/새로고침 아이콘 매핑도 설치 타입으로 확정한다.
- 랙 슬롯·레일·장비 블록은 innogrid에 대응 컴포넌트가 없을 것으로 예상되어 Tailwind 직접 구현이 필요할 수 있다 — 계획 단계에서 부재 확인 후 확정(새 시각화 라이브러리 금지).
- 슬롯 U 번호 표기 여부·슬롯 방향(상단이 42U인지 1U인지)은 Figma 판독으로 계획 단계에서 확정하고 전 랙 동일 적용한다.
- 새로고침의 스크롤 복원은 랙 영역 재마운트로 처리한다(011~017 재마운트 선례).

**2026-09-17 추가 (API 연동)**

- 실측은 랙 1건·자산 0건인 개발 서버 기준이다. 다중 U 장비·다중 랙·`assetType` 전체 집합은 실데이터로 재확인이 필요하다(api-ui-differences.md "미확정" 참조).
- fixture 기반 문구(랙 최소 7개, "[DCOJ]…" 이름, 장소 2곳 등)는 Mock 전용 조건으로 폐기한다 — 갱신 후 남은 fixture 서술은 **이력**이며 구현 기준이 아니다.
- 인증·프록시는 023 구성(개발 Vite proxy `VITE_DEV_PROXY_TARGET`, 운영 nginx `/api`)을 그대로 쓴다. 이 화면 전용 인증 처리를 만들지 않는다.

## Out of Scope *(2026-09-17 갱신)*

**여전히 제외**

- 3D 콘텐츠·임시 3D 그래픽·"준비 중" 화면 — layout `placement` 에 3D 좌표가 없다(DIFF-021)
- 편집 동작(DnD·장비 추가/이동/크기 변경) — 쓰기 endpoint 부재(DIFF-017). `POST /api/v1/assets/ingest` 전용 금지
- 실제 PDF 생성·PDF 라이브러리 — 관련 API·허용 라이브러리 없음(DIFF-018)
- 장비 hover tooltip, 다른 화면으로의 이동, 랙 임의 축소(fit-to-screen)
- 새 UI·랙 시각화·drag-and-drop·3D 라이브러리 설치
- 자산 관리(020) API 조인·MDC 선택 UI·랙 KPI(사용/여유 U, 전력) 영역 — 화면 정의 부재(DIFF-007·012)

**제외에서 제거된 항목**

- ~~백엔드 API·네트워크 요청~~ → 이번 단계의 본 작업(FR-021·022 폐기)
- ~~장비 상세~~ → 하드웨어 상세 Modal 로 포함(US8, DIFF-013)
