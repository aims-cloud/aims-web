# Feature Specification: 랙실장도 UI

**Feature Branch**: `019-rack-layout`

**Created**: 2026-09-04

**Status**: Draft

**Input**: User description: "자산 관리 > 랙실장도 — 2D 랙 실장도만 구현(3D 탭은 표시하되 비활성). 상단 필터 Select 6종(분류 + 장소>층>구역>열>위치 계층 종속) + 검색(랙 이름·장비명) + 우측 편집/PDF/새로고침 아이콘. 2D 랙 목록 가로 배치(랙 폭 ~220px·간격 ~32px·가로 스크롤·최소 7개 fixture), 42U 슬롯(빈 슬롯 회색·레일·구분선), 장비 startUnit/unitSize 기반 배치(1U~다중 U, colorKey 녹/파/보라 계열, 큰 장비 중앙 장비명). Figma 13:128594. API 미연동 — RackLayoutRepository interface + fixture, 새 UI/랙 시각화/DnD/3D/PDF 라이브러리 금지, 랜덤 생성 금지."

## 개요

자산 관리 > 랙실장도 화면(`/asset/rack-layout`)을 구현한다. 2D/3D 탭 중 2D만 활성(3D는 비활성 표시), 상단에 분류 + 물리 위치 계층(장소>층>구역>열>위치) Select 6종과 검색창, 우측에 편집·PDF·새로고침 아이콘을 배치한다. 필터·검색은 AND로 결합되어 해당 랙만 표시하고, 각 랙은 42U 슬롯 프레임에 장비를 startUnit/unitSize 기반으로 렌더링한다(1U·다중 U, colorKey별 색). 데이터는 RackLayoutRepository 뒤 fixture가 제공하며 API·편집·PDF 생성은 연동 seam으로만 남긴다.

## Clarifications

### Session 2026-09-04

- Q: 범위와 3D 처리 방식은? → A: **2D 랙 실장도만** 구현한다. 3D 탭은 표시하되 **disabled** 처리하고 콘텐츠·임시 그래픽을 만들지 않는다. INNOGRID Tabs가 개별 탭 disabled를 지원하지 않으면 **semantic tablist(role="tablist"/"tab")를 직접 구현**한다.
- Q: 랙·장비 배치 규칙은? → A: 랙은 **42U 기본**, **startUnit 방향은 화면 전체 단일 규칙**으로 통일, 장비 높이는 **unitSize 기반 계산**, 장비 실장 범위에는 **빈 슬롯을 중복 렌더링하지 않는다**. **중첩 장비·범위 초과 장비는 fixture 단계에서 검증**한다.
- Q: 필터·검색 동작은? → A: 분류는 **독립 필터**, 장소>층>구역>열>위치는 **종속 필터**이며 상위 변경 시 **모든 하위를 초기화**한다. 검색 대상은 **랙 이름과 장비명**. 조건은 AND.
- Q: 랙 인터랙션 범위는? → A: 랙은 줄바꿈 없이 **가로 스크롤**, **랙·장비는 클릭/선택 상태를 갖지 않는다**. 편집 버튼은 **UI만**(DnD 편집 미구현), PDF 버튼은 **다운로드 없는 integration seam**, 새로고침은 **필터·검색·스크롤 위치 초기화**.
- Q: 데이터 규칙은? → A: 랙 식별자는 fixture에서 **고유하게 관리**한다. 장비 색상은 **제한된 colorKey 매핑 한 곳에서 관리**하고 raw color를 데이터마다 넣지 않는다. API·실제 편집·PDF 생성·3D 렌더링은 범위 제외.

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
3. **Given** 새로고침, **Then** 필터·검색어·스크롤 위치를 초기 상태로 복원하고 fixture 데이터를 다시 표시한다.

---

### Edge Cases

- 상위 필터(예: 장소) 변경 시 이미 선택된 하위(층~위치)가 모두 초기화되는가?
- 필터+검색 조합이 0건이면 랙 프레임 없이 empty state만 표시되는가?
- 42U를 가득 채우지 않은 랙에서 빈 슬롯과 장비 블록의 합이 정확히 totalUnits인가?
- 범위를 벗어난 장비 fixture(방어 케이스)가 조용히 제외되고 화면이 깨지지 않는가?
- 가로 스크롤 후 새로고침 시 스크롤이 처음으로 복원되는가?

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

- **FR-006**: 필터 우측 ~280px 검색창(placeholder '검색어를 입력해주세요.')은 랙 이름과 실장 장비명을 대상으로 하며, 일치하는 랙만 표시한다.
- **FR-007**: 결과 0건이면 랙 프레임 없이 empty state를 표시해야 한다.

#### 랙 목록·슬롯 (US4/US5)

- **FR-008**: 랙을 폭 ~220px·간격 ~32px로 가로 배치하고, 넘치면 줄바꿈 없이 가로 스크롤을 제공해야 한다(랙 임의 축소 금지).
- **FR-009**: fixture는 고유 ID의 랙 최소 7개를 제공하고 헤더 이름은 "[DCOJ]2F-Z1-01-01" 형식이어야 한다.
- **FR-010**: 랙은 42U 기본(totalUnits), U 슬롯 높이·간격 일정, 빈 슬롯 연한 회색 배경·테두리, 좌우 레일·슬롯 구분선을 Figma처럼 표현해야 한다.
- **FR-011**: 장비 위치·높이는 startUnit·unitSize로 계산하고 계산 규칙·슬롯 방향은 전 랙 동일해야 한다. 장비가 차지한 U 범위에는 빈 슬롯을 렌더링하지 않는다.
- **FR-012**: 장비 겹침 fixture는 허용하지 않으며, totalUnits 범위를 벗어나는 장비는 렌더링 전 검증으로 제외해야 한다.

#### 장비 (US6)

- **FR-013**: 1U·다중 U 장비를 표시하고 colorKey에 따라 녹색/파란색/보라색 계열을 사용해야 한다(기존 토큰·CHART_COLORS 매핑 우선 — 계획 단계 확정). colorKey→색 매핑은 한 곳에서 관리하고 데이터에 raw color를 넣지 않는다(Clarifications). 데이터 모델에 type을 유지해 색상만으로 의미를 전달하지 않는다.
- **FR-014**: 다중 U 장비는 중앙에 장비명을 표시하고, 공간이 부족한 1U 장비는 텍스트를 숨길 수 있다. 장비 이미지 임의 생성 금지.
- **FR-015**: 장비 hover tooltip·선택·상세 이동을 추가하지 않는다(Figma 미정의).

#### 우측 액션 (US7)

- **FR-016**: 편집·PDF·새로고침 아이콘을 순서대로 표시하고 각각 tooltip 또는 aria-label을 제공해야 한다.
- **FR-017**: 편집·PDF는 동작 없는 integration seam이다 — drag-and-drop·장비 추가/이동/크기 변경·실제 PDF 생성·PDF 라이브러리 설치 금지.
- **FR-018**: 새로고침은 필터·검색어·랙 영역 스크롤 위치를 초기 상태로 복원하고 fixture 데이터를 다시 표시해야 한다.

#### 접근성·반응형

- **FR-019**: 탭·필터·검색·아이콘 버튼은 키보드로 조작 가능해야 한다.
- **FR-020**: 1920×1080 Figma 레이아웃 기준으로 구현하되 작은 화면에서는 랙 영역 가로 스크롤을 제공한다.

#### 데이터·비연동 제약

- **FR-021**: RackLayoutRepository interface 뒤에 fixture 구현(fixtureRackLayoutRepository)을 두어야 한다 — 랙 목록·필터 옵션(계층 관계 포함) 제공. UI 컴포넌트가 fixture 배열을 직접 import하지 않는다.
- **FR-022**: fetch/axios/서버 URL/인증 헤더를 추가하지 않고, 랜덤 랙·랜덤 장비 위치를 생성하지 않는다(결정적 fixture). 새 UI/랙 시각화/DnD/3D 라이브러리 설치 금지.

### Key Entities

- **RackLayout**: id(고유), name("[DCOJ]2F-Z1-01-01" 형식), classification(분류), place·floor·zone·row·position(물리 위치 계층), totalUnits(기본 42), devices(RackDevice[]).
- **RackDevice**: id, name(innogrid·host_001 등), type(의미 전달용 — 색상 비의존), startUnit(1~totalUnits), unitSize(≥1), colorKey(green/blue/purple 계열 매핑 키).
- **필터 옵션(RackFilterOptions)**: 분류 목록 + 물리 위치 계층 트리(장소>층>구역>열>위치) — fixture 권위값.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자는 추가 안내 없이 필터·검색으로 원하는 랙을 찾고 장비 배치를 확인할 수 있다.
- **SC-002**: 화면이 Figma 13:128594와 구조·랙 프레임·장비 색·간격에서 일치한다.
- **SC-003**: 모든 랙에서 빈 슬롯 + 장비 U 합계가 totalUnits와 일치하고 장비 겹침·범위 이탈이 화면에 나타나지 않는다.
- **SC-004**: 상위 필터 변경 시 하위 필터 초기화, 필터+검색 AND 결합, 0건 empty state가 항상 성립한다.
- **SC-005**: 새로고침 후 필터·검색·스크롤이 초기 상태로 복원된다.
- **SC-006**: 7개 User Story의 Acceptance Scenario가 브라우저에서 통과한다.

## Assumptions

- 라우트는 기존 menuTree의 자산 관리 하위 랙실장도 리프를 사용한다(정확한 path·label은 계획 단계 menuTree 대조 — 사용자 지정 `/asset/rack-layout`). 상세/하위 라우트 없음.
- 랙 이름은 물리 위치 필드 조합으로 fixture가 일관 구성한다(예: place 코드 DCOJ + 2F + Z1 + 01 + 01) — 이름 파싱·생성 로직은 만들지 않고 fixture 리터럴을 권위값으로 한다.
- 필터 옵션 계층은 화면 검증에 필요한 최소 fixture로 구성한다(장소 2곳 내외, 각 하위 1~2개) — 전체 자산 체계 임의 생성 금지.
- 2D/3D 탭은 innogrid Tabs의 개별 disabled 지원 여부를 계획 단계에서 설치 타입으로 확인하고, 미지원이면 semantic tablist 직접 구현으로 확정한다(Clarifications). 편집/PDF/새로고침 아이콘 매핑도 설치 타입으로 확정한다.
- 랙 슬롯·레일·장비 블록은 innogrid에 대응 컴포넌트가 없을 것으로 예상되어 Tailwind 직접 구현이 필요할 수 있다 — 계획 단계에서 부재 확인 후 확정(새 시각화 라이브러리 금지).
- 슬롯 U 번호 표기 여부·슬롯 방향(상단이 42U인지 1U인지)은 Figma 판독으로 계획 단계에서 확정하고 전 랙 동일 적용한다.
- 새로고침의 스크롤 복원은 랙 영역 재마운트로 처리한다(011~017 재마운트 선례).

## Out of Scope

- 3D 콘텐츠·임시 3D 그래픽·"준비 중" 화면, 백엔드 API·네트워크 요청
- 편집 동작(DnD·장비 추가/이동/크기 변경), 실제 PDF 생성·PDF 라이브러리
- 장비 tooltip·선택·상세 페이지, 랙 임의 축소(fit-to-screen)
- 새 UI·랙 시각화·drag-and-drop·3D 라이브러리 설치
