# Feature Specification: 자원 최적화 진단 UI

**Feature Branch**: `018-resource-optimization`

**Created**: 2026-09-04

**Status**: Draft

**Input**: User description: "지능형 예측 진단 > 자원 최적화 진단 — 좌측 분류 트리(검색·계층·진단 가능 leaf만 선택) + 우측 진단 결과(헤더 '[자원명] 인프라 증설 예측', 분석시간·예측기간 outline 표기, CPU/메모리/디스크 공간 3개 ResourceForecastCard: 증설 시점 예측·남은 기간·현재 사용률 + 사용률 예측 그래프(실제 회색 실선·예측 파란 점선·예측 범위 반투명 영역·분석 시점 수직 점선·증설 기준 빨간 수평선)), 증설 예측 시점 툴팁(작은 추세 그래프), 그래프 안내 툴팁(결측값 X), 그래프 범위 Slider 팝업(두 thumb, MM.DD, 3개 카드 공통 적용). Figma: 기본 13:121602 · 증설 툴팁 13:121849 · 안내 툴팁 13:122088 · 범위 설정 13:122327. API·AI 예측 미연동 — ResourceOptimizationRepository interface + fixture 구현, 새 차트 라이브러리·직접 SVG·Math.random·현재 시각 기반 값 생성 금지, BaseChart(@innogrid/ui/charts) 우선."

## 개요

지능형 예측 진단 > 자원 최적화 진단 화면(`/diagnostics/resource-optimization`)을 구현한다. 좌측 분류 패널에서 검색 가능한 계층형 자원 트리로 진단 가능한 leaf 자원을 선택하면, 우측에 해당 자원의 인프라 증설 예측 요약(분석시간·예측기간)과 CPU·메모리·디스크 공간 3개 진단 카드(증설 시점 예측·남은 기간·현재 사용률 + 사용률 예측 그래프)가 표시된다. 증설 예측 시점 정보 아이콘 툴팁(작은 추세 그래프 포함), 그래프 안내 툴팁, 그래프 범위 Slider 팝업(3개 그래프 공통 적용)을 제공한다. 모든 자원 계층·사용률·예측 값·예측 범위·증설 예상 시점은 fixture repository가 제공하는 결정적 값이며, 실제 AI 예측·회귀 계산·API 호출은 수행하지 않는다.

## Clarifications

### Session 2026-09-04

- Q: Figma 4개 링크의 관계는? → A: **동일 페이지의 기본/증설 툴팁/그래프 안내/범위 설정 상태**다. 별도 페이지·상세 라우트를 만들지 않는다 — 라우트는 `/diagnostics/resource-optimization` 하나뿐.
- Q: 트리 노드 선택 규칙은? → A: **그룹 노드는 펼치기/접기만** 가능하고 **진단 가능한 leaf만 선택**한다. 초기 선택은 fixture가 지정한 **cm-nfs**.
- Q: Figma 검색 placeholder가 "플레이스 홀더"로 표시되어 있다 — 어떻게 하는가? → A: 디자인 작성 중 남은 문구(오기)로 판정하고 구현에서는 **'검색어를 입력해주세요.'**를 사용한다.
- Q: 예측 값 표시 원칙은? → A: 예측 기간·증설 시점·남은 기간은 프론트엔드에서 계산하지 않고 **fixture display value**를 사용한다. 365일 이상은 숫자로 자르지 않고 별도 **"365+일"** 값을 지원한다. null 과거 데이터는 0으로 변환하지 않고 **화면과 tooltip에서 X로 표시**한다.
- Q: 오버레이 구현 수단은? → A: 증설 예측 시점 안내는 **rich Tooltip content**, 그래프 제목 안내는 **TooltipIcon**, 사용률 그래프는 **BaseChart**(새 라이브러리·직접 SVG 금지). 그래프 범위 팝업은 Figma Popover와 설치된 INNOGRID Popover의 trigger 제약이 맞지 않으면 **기존 ThresholdPopup 패턴의 anchored popup을 허용**한다.
- Q: 그래프 범위의 적용·유지 범위는? → A: 범위는 **전체 metric 그래프(3개)에 공통 적용**, Slider는 **예측기간 안에서만 이동하며 start ≤ end 보장**, 변경은 **현재 페이지 상태에만 유지**(영속화 없음). 실제 예측 모델·AI 계산·API·서버 필터링은 범위에서 제외한다.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 화면 진입 (Priority: P1)

사용자가 지능형 예측 진단 > 자원 최적화 진단 메뉴로 진입한다 (Figma 13:121602). breadcrumb `CMP > 지능형 예측 진단 > 자원 최적화 진단`, 제목 "자원 최적화 진단".

**Why this priority**: 화면 골격이자 모든 흐름의 진입점.

**Independent Test**: 진입 시 좌측 분류 트리 + 우측 진단 결과 2단 레이아웃, 초기 선택 자원 cm-nfs의 진단 데이터 표시.

**Acceptance Scenarios**:

1. **Given** 메뉴 진입, **Then** 좌측에 분류 트리, 우측에 선택된 자원의 진단 결과가 표시된다.
2. **Given** 초기 진입, **Then** fixture가 지정한 첫 진단 가능 leaf인 **cm-nfs**가 선택되어 있고 해당 진단 결과가 표시된다.
3. **Given** 자원 선택 변경, **Then** URL은 변경되지 않고 페이지 내부 선택 상태만 변경된다.

---

### User Story 2 - 자원 분류 탐색 (Priority: P1)

좌측 "분류" 패널의 검색 가능한 계층형 자원 트리로 진단 대상 자원을 탐색·선택한다.

**Acceptance Scenarios**:

1. **Given** 분류 패널, **Then** 검색창과 계층형 트리가 표시되고 그룹 노드는 펼치기/접기를 지원한다.
2. **Given** 트리, **Then** 진단 결과가 있는 leaf 노드만 선택할 수 있고 선택된 자원은 파란색으로 강조된다.
3. **Given** 검색어 입력, **Then** 일치 노드와 그 조상 노드가 표시되고, 결과가 없으면 empty UX가 표시된다.
4. **Given** 트리 데이터, **Then** fixture repository가 제공한다(컴포넌트 직접 import 금지).

---

### User Story 3 - 선택된 자원의 진단 요약 (Priority: P1)

우측 헤더에 선택 자원의 예측 요약을 표시한다.

**Acceptance Scenarios**:

1. **Given** 자원 선택, **Then** 헤더가 "[자원명] 인프라 증설 예측" 형식으로 표시된다.
2. **Given** 헤더 우측/하단 정보, **Then** 분석시간 label + fixture 분석 시각(녹색 outline 계열), 예측기간 label + 시작일~종료일(파란색 outline 계열)이 표시된다.
3. **Given** 날짜 값, **Then** 계산 없이 fixture 값을 그대로 표시한다.
4. **Given** 다른 자원 선택, **Then** 헤더와 모든 진단 카드가 같은 자원의 데이터로 갱신된다.

---

### User Story 4 - 자원별 진단 카드 (Priority: P1)

CPU·메모리·디스크 공간 3개 카드를 세로로 표시한다. 각 카드는 공통 ResourceForecastCard 구성 요소를 사용한다.

**Acceptance Scenarios**:

1. **Given** 진단 결과, **Then** CPU → 메모리 → 디스크 공간 순으로 3개 카드가 세로 배치되고 카드 상단에 자원 유형 제목이 표시된다.
2. **Given** 카드 왼쪽 영역, **Then** ① 인프라 증설 시점 예측(예측 날짜) ② 증설까지 남은 기간 ③ 현재 사용률이 표시된다.
3. **Given** 기본 fixture(cm-nfs), **Then** CPU 279일·36.92%, 메모리 14일·97.43%, 디스크 공간 **365+일**·28.73%가 표시된다.
4. **Given** 남은 기간이 365일 이상, **Then** "365+일"처럼 fixture의 display value를 그대로 표시한다(숫자 계산 금지).

---

### User Story 5 - 사용률 예측 그래프 (Priority: P1)

각 카드 오른쪽에 인프라 자원 사용률 예측 그래프를 표시한다.

**Acceptance Scenarios**:

1. **Given** 그래프, **Then** Y축은 사용률 0~100, X축은 fixture의 날짜/시간 범주다.
2. **Given** 시리즈 표현, **Then** 실제 사용률=회색 실선, 예측 사용률=파란색 점선, 예측 하한~상한=반투명 파란색 영역, 분석 시점=회색 수직 점선, 증설 기준=빨간색 수평선으로 표시되고 실제/예측 경계가 명확하다.
3. **Given** 데이터에 null 포함, **Then** 0으로 임의 변환하지 않고 결측값으로 처리한다.
4. 새 차트 라이브러리를 설치하지 않고 직접 SVG path를 작성하지 않는다 — 기존 차트 구성 요소(BaseChart 우선)로 구현한다.

---

### User Story 6 - 증설 예측 시점 툴팁 (Priority: P2)

"인프라 증설 시점 예측" 제목 옆 정보 아이콘에 상세 툴팁을 제공한다 (Figma 13:121849).

**Acceptance Scenarios**:

1. **Given** 정보 아이콘 hover 또는 키보드 focus, **Then** 제목 "증설 예측 시점", 예측 날짜와 남은 기간, 작은 추세 그래프가 표시된다.
2. **Given** 추세 그래프, **Then** 추세선·증설 임계선·예상 교차 지점·분석일·예측일이 표현된다(직접 SVG 금지 — BaseChart 사용).
3. **Given** 툴팁 내용, **Then** 선택한 자원과 metric(CPU/메모리/디스크)별 fixture 값을 사용한다.

---

### User Story 7 - 그래프 안내 (Priority: P2)

그래프 제목 옆 안내 아이콘에 안내 툴팁을 제공한다 (Figma 13:122088).

**Acceptance Scenarios**:

1. **Given** 안내 아이콘, **Then** "과거 값이 존재하지 않을 경우 X로 표시됩니다." 문구가 툴팁으로 표시된다.
2. **Given** 과거 값이 null인 지점, **Then** 0이 아닌 결측값으로 처리되고 차트 tooltip/formatter에서 X로 표현된다.

---

### User Story 8 - 그래프 범위 변경 (Priority: P2)

우측 상단 설정 아이콘으로 그래프 범위 팝업을 열어 3개 그래프의 표시 범위를 공통 변경한다 (Figma 13:122327).

**Acceptance Scenarios**:

1. **Given** 설정 아이콘 클릭, **Then** 제목 "그래프 범위" + 닫기 아이콘 팝업이 표시되고 예측기간의 최소일·최대일이 표시된다.
2. **Given** 두 개의 thumb를 가진 Slider, **Then** 시작일·종료일을 변경할 수 있고 현재 선택 날짜가 각 thumb 위에 MM.DD 형식으로 표시된다. start는 end보다 뒤로 갈 수 없다.
3. **Given** 범위 변경, **Then** CPU·메모리·디스크 공간 3개 그래프에 공통 적용된다.
4. **Given** 팝업 재오픈, **Then** 마지막 선택 범위가 유지된다. 페이지 재진입 시 fixture 기본 범위로 복원된다(영속화 없음).

---

### Edge Cases

- 트리 검색 결과가 0건이면 empty UX가 표시되고, 검색을 지우면 전체 트리가 복원되는가?
- 그룹 노드나 진단 결과 없는 leaf를 클릭해도 선택·우측 갱신이 일어나지 않는가?
- 선택된 자원이 검색 결과에서 제외되어도 우측 진단 결과는 유지되는가?
- 그래프 범위를 최소(시작일=종료일 인접)로 좁혀도 차트가 깨지지 않는가?
- 과거 값 null 구간이 그래프에서 0으로 그려지지 않는가?
- 자원 변경 후에도 그래프 범위 선택이 유지된 채 새 자원 데이터에 적용되는가?

## Requirements *(mandatory)*

### Functional Requirements

#### 진입·레이아웃 (US1)

- **FR-001**: `/diagnostics/resource-optimization` 단일 페이지를 제공해야 한다 — breadcrumb `CMP > 지능형 예측 진단 > 자원 최적화 진단`, 제목 "자원 최적화 진단", 좌측 분류 트리 + 우측 진단 결과 2단 레이아웃 (Figma 13:121602). 기존 AppLayout·breadcrumb·title 구조를 재사용한다. Figma 4개 노드는 동일 페이지의 기본/증설 툴팁/그래프 안내/범위 설정 상태이며 별도 상세 라우트를 만들지 않는다(Clarifications).
- **FR-002**: 초기 선택 자원은 fixture가 지정한 첫 진단 가능 leaf **cm-nfs**여야 하며, 자원 선택은 URL 변경 없이 페이지 내부 상태로만 관리한다.

#### 분류 트리 (US2)

- **FR-003**: 좌측 패널 제목은 "분류"이고, 검색 가능한 계층형 자원 트리를 표시해야 한다. 그룹 노드는 펼치기/접기를 지원한다.
- **FR-004**: 진단 결과가 있는 leaf 노드만 선택 가능해야 하며 선택 자원은 파란색으로 강조된다. 그룹 노드·진단 없는 leaf 클릭은 선택을 변경하지 않는다.
- **FR-005**: 검색 결과에는 일치 노드와 필요한 조상 노드를 표시하고, 0건이면 empty UX를 표시해야 한다. 검색 placeholder는 '검색어를 입력해주세요.'로 표기한다(Figma의 "플레이스 홀더"는 디자인 잔여 문구 — Clarifications).
- **FR-006**: 트리 데이터는 fixture repository에서 제공해야 한다.

#### 진단 요약 헤더 (US3)

- **FR-007**: 우측 헤더는 "[자원명] 인프라 증설 예측" 형식이어야 한다.
- **FR-008**: 분석시간(녹색 outline 계열)과 예측기간 시작일~종료일(파란색 outline 계열)을 label과 함께 표시해야 한다. 날짜는 계산 없이 fixture 값을 표시한다.
- **FR-009**: 자원 선택 변경 시 헤더와 모든 진단 카드가 동일 자원의 데이터로 갱신되어야 한다.

#### 진단 카드 (US4)

- **FR-010**: CPU·메모리·디스크 공간 3개 카드를 세로로 표시하고, 각 카드는 공통 ResourceForecastCard 구성 요소를 사용해야 한다. 카드 상단에 자원 유형 제목을 표시한다.
- **FR-011**: 카드 왼쪽에 인프라 증설 시점 예측(날짜)·증설까지 남은 기간·현재 사용률을 표시해야 한다. 값은 예측 계산이 아닌 fixture의 표시값이며, 365일 이상은 "365+일" 같은 별도 display value를 지원한다.

#### 예측 그래프 (US5)

- **FR-012**: 각 카드 오른쪽에 사용률 예측 그래프를 표시해야 한다 — Y축 0~100(사용률), X축 fixture 날짜/시간 범주.
- **FR-013**: 실제 사용률=회색 실선, 예측 사용률=파란색 점선, 예측 하한~상한=반투명 파란색 영역, 분석 시점=회색 수직 점선, 증설 기준=빨간색 수평선으로 표시하고 실제/예측 데이터 경계가 명확해야 한다.
- **FR-014**: chart data의 null은 0으로 변환하지 않고 결측값으로 유지해야 한다.
- **FR-015**: 새 차트/UI 라이브러리를 설치하지 않고 직접 SVG path를 작성하지 않아야 한다. `@innogrid/ui/charts`의 BaseChart를 우선 사용해 차트 option을 구성한다(설치본 검증은 계획 단계).

#### 증설 예측 시점 툴팁 (US6)

- **FR-016**: "인프라 증설 시점 예측" 제목 옆 정보 아이콘에 툴팁을 제공해야 한다 — 제목 "증설 예측 시점", 예측 날짜·남은 기간, 작은 추세 그래프(추세선·증설 임계선·예상 교차 지점·분석일·예측일).
- **FR-017**: 툴팁 내용은 선택 자원·metric별 fixture를 사용하고, hover와 키보드 focus 모두로 열 수 있어야 한다. Tooltip의 사용자 정의 content를 우선 사용하고 작은 그래프도 BaseChart로 구현한다.

#### 그래프 안내 (US7)

- **FR-018**: 그래프 제목 옆 안내 아이콘(TooltipIcon 우선)에 "과거 값이 존재하지 않을 경우 X로 표시됩니다." 안내를 제공해야 한다. 결측값은 차트 tooltip/formatter에서도 X로 표현한다.

#### 그래프 범위 (US8)

- **FR-019**: 우측 상단 설정 아이콘으로 "그래프 범위" 팝업(닫기 아이콘 포함)을 열 수 있어야 하며, 예측기간의 최소일·최대일을 표시한다. 설치된 INNOGRID Popover의 trigger 제약이 Figma와 맞지 않으면 기존 ThresholdPopup 패턴의 anchored popup을 허용한다(Clarifications).
- **FR-020**: 두 thumb Slider로 시작일·종료일을 변경한다 — thumb 위 MM.DD 표시, start ≤ end 제약.
- **FR-021**: 선택 범위는 3개 그래프에 공통 적용되고, 팝업 재오픈 시 마지막 범위가 유지되며, 페이지 재진입 시 fixture 기본 범위로 복원된다(API 저장·영속화 없음).

#### 접근성

- **FR-022**: 트리 키보드 탐색, 정보 아이콘 접근 가능한 label, 팝업 닫기 버튼 aria-label, Slider 시작일/종료일 구분 설명을 제공해야 한다. 실제값·예측값·임계선은 색상만으로 구분하지 않는다(실선/점선/영역 등 형태 병용).

#### 데이터·비연동 제약

- **FR-023**: ResourceOptimizationRepository interface 뒤에 fixture 구현(fixtureResourceOptimizationRepository)을 두어야 한다 — 자원 트리 조회·자원별 진단 결과 조회 제공. 컴포넌트가 fixture를 직접 import하지 않는다.
- **FR-024**: 실제 AI 예측·증설일 계산·회귀 계산·API 호출을 구현하지 않고, Math.random·현재 시각으로 값을 생성하지 않는다. 화면의 모든 예측 결과는 결정적 fixture 값이다.

### Key Entities

- **자원 트리 노드(ResourceTreeNode)**: id, 이름, 자식 노드, 진단 가능 여부(진단 결과 보유 leaf만 선택 가능).
- **자원 진단 결과(ResourceDiagnosis)**: 자원 id·자원명, 분석 시각, 예측기간(시작일~종료일·기본 그래프 범위), metric별 예측(MetricForecast) 3종(CPU/메모리/디스크 공간).
- **Metric 예측(MetricForecast)**: 증설 예측 날짜, 남은 기간 display value(예: "279일", "365+일"), 현재 사용률(%), 증설 기준(임계값 %), 사용률 시계열(실제·예측·예측 상한/하한 — null 결측 허용), 분석 시점 index, 툴팁용 추세 그래프 데이터.
- **그래프 범위(GraphRange)**: 예측기간 내 시작일·종료일 선택(페이지 상태 — 3개 그래프 공통, start ≤ end).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자는 추가 안내 없이 트리 탐색·검색·자원 선택·진단 카드 확인·툴팁 확인·그래프 범위 변경을 수행할 수 있다.
- **SC-002**: 네 화면(기본·증설 툴팁·안내 툴팁·범위 팝업)이 각 Figma 노드와 구조·시각 표현에서 일치한다.
- **SC-003**: 자원 선택 변경 시 헤더·3개 카드·그래프가 모두 해당 자원의 fixture 값으로 즉시 갱신된다.
- **SC-004**: 같은 자원을 다시 선택하거나 새로고침해도 표시 값이 항상 동일하다(결정적 fixture).
- **SC-005**: 그래프 범위 변경이 3개 그래프에 동시에 반영되고 start ≤ end 제약이 항상 지켜진다.
- **SC-006**: 8개 User Story의 Acceptance Scenario가 브라우저에서 통과한다.

## Assumptions

- 라우트는 기존 menuTree의 `/diagnostics/resource-optimization` 리프를 사용하고 PlaceholderPage 매핑을 실제 페이지로 교체한다(017과 동일 패턴). 상세/하위 라우트는 없다.
- 트리 구성 요소는 기존 Tree + createTreeAdapter를 우선 사용한다(011~016 검증 — 검색 내장). Slider·Tooltip(TooltipIcon)·BaseChart·Popover의 정확한 API는 계획 단계에서 MCP + 설치 타입으로 확정한다. Popover trigger 제약이 맞지 않으면 ThresholdPopup 패턴 anchored popup 폴백(Clarifications).
- 그룹 노드·진단 없는 leaf는 선택 불가(클릭해도 선택 유지)로 처리한다. 진단 없는 leaf가 fixture에 존재하는 경우 비활성 시각으로 구분한다.
- 그래프 범위 Slider의 단위는 예측기간 내 날짜(일 단위)이며, 최소·최대는 fixture 예측기간에서 온다. 범위 상태는 자원과 무관한 페이지 상태로 유지된다(자원 변경 시에도 유지 — Edge Case). fixture는 모든 자원의 예측기간 길이를 동일하게 구성해 단순화한다.
- loading 상태는 fixture 동기 제공 특성상 즉시 해소되는 seam 수준으로 정의한다(스피너 강제 없음).
- not-found/no-diagnosis: 초기 선택(cm-nfs)이 항상 존재하므로 정상 흐름에서는 도달하지 않지만, 방어적으로 진단 결과가 없으면 안내 문구를 표시한다.
- "분석시간 녹색 outline·예측기간 파란색 outline"의 정확한 시각(Badge/Chip/커스텀)은 계획 단계 Figma 대조로 확정한다.

## Out of Scope

- 실제 AI 예측·회귀·증설일 계산, 백엔드 API·네트워크 요청·polling
- 그래프 범위·선택 상태의 영속화(URL·localStorage·서버 저장)
- Figma에 없는 통계·필터·액션 버튼·상세 페이지
- 새 차트/UI 라이브러리 설치, 직접 SVG path 작성
