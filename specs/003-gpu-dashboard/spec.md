# Feature Specification: GPU 대시보드

**Feature Branch**: `003-gpu-dashboard`

**Created**: 2026-08-31

**Status**: Phase 1 mock UI 구현 완료(2026-08-31, T001~T031) · Phase 2 API 연동 조사·명세 갱신(2026-09-15) · **Phase 2 구현 완료(2026-09-15, T035~T066 — 실서버 GET 실측 완료, 서버 데이터 부재로 값 집합·unit 미확인, 단위 테스트 미도입(vitest 미승인), 실서버 PUT 미검증)**

**Input**: User description: "AIMS Cloud의 GPU 대시보드 페이지를 구현한다. 기존 공통 Header와 좌측 Navigation 레이아웃 내부에 GPU 대시보드를 표시하고, Figma 노드에 존재하는 페이지 제목, breadcrumb, 조회 조건, 요약 지표, GPU 현황, 차트, 범례, 테이블 등의 UI와 hover/selected/expanded/tooltip 상태를 구현한다. 백엔드 API는 연동하지 않고 타입 안전한 mock fixture를 사용한다."

**Figma Source of Truth** (파일 `PuiZBVgfA7nUCKunjFessY`):

| 노드 | 내용 |
|------|------|
| `1:14127` | GPU 대시보드 기본 화면 + 유형 다중선택 드롭다운 열림 + 분포 차트 hover 툴팁 상태 |
| `1:19119` | Top5 카드의 차트(시계열) 보기 상태 + 차트 hover 범례형 툴팁 상태 |
| `1:20450` | 요약 지표 카드의 임계값 설정 팝업 열림 상태 (3종) |

## Phase 2 조사 결과 (2026-09-15 — Swagger 재조회 · Figma 488:78069 재확인 · 공통 기반·innogrid 확인)

**Phase 2 Input**: "기존 003-gpu-dashboard feature의 GPU 대시보드 API 연동을 준비한다. 아직 구현하지 않고 기존 코드·명세·Figma·Swagger를 조사한 뒤 명세를 갱신한다. 역할·배포영역·가상서버·GPU 유형·기간 필터, 요약 카드 5종, VM 단위·GPU 할당 단위 산점도, Top5 카드 6종(목록·시계열), 임계값 설정, 수동·자동 새로고침을 API와 매핑한다. 차이는 GPU-DASHBOARD-API-UI-DIFF-001 형식으로 기록한다."

| 항목 | 결과 |
|------|------|
| Figma 488:78069 | Section 8 = Phase 1 프레임 3개(1:14127 · 1:19119 · 1:20450)와 **동일 구조** + 신규 프레임 `386:75572`(임계값 팝업 3종 열림 + Top5 전 카드 차트 보기 상태 조합). 필터 5종·요약 5장·분포 2장·Top5 6장 구성·치수 변경 없음. 숨김 프레임(추가 드롭다운 110 + 검색창 220, 하단 탭·테이블)은 여전히 hidden |
| Swagger | 태그 `GPU 대시보드` **12 endpoint**: 통합 `GET /dashboards/gpu`, 요약, 분포(vms·types), 필터 옵션, 순위(vms·gpus, `metric` 4종·`limit=5`), 추이(vms·gpus, `from/to` 필수), 임계치 GET/PUT. 변경 API는 임계치 PUT 하나 |
| 계약 특징 | 필터 파라미터는 전부 배열(`role[]`·`deploymentId[]`·`vmId[]`·`gpuTypes[]`), 응답 전 필드 optional(required·nullable 표기 없음), 오류 응답 선언 없음(200만) |
| 계약 ↔ Figma 주요 차이 | ① 카드1 "활성 GPU"는 계약상 **할당 GPU 수**이고 활성 임계치 없음 ② 카드2 "GPU 할당 단위 분포"는 계약상 **유형별 집계**(개별 GPU 목록 API 없음) ③ VRAM은 MB, Peak VRAM 대상 VM 없음 ④ 임계값은 서버 저장 ⑤ 배포영역 옵션은 ID만 ⑥ 시계열은 `from/to` 필수 |
| 공통 기반 | `src/shared/api` `apiClient.get/put`(Bearer·envelope·`ApiError`), `QueryParams`는 **배열 미지원**(확장 필요), 025 `mutationToast`(임계치 PUT에만 사용) |
| innogrid | Phase 1 검증 컴포넌트(DropdownMenu·Switch·IconButton·Slider·Button·LineChart) 유지 + 로딩용 `Skeleton`·`Loading` 문서 확인. `DateField`(react-datepicker) 존재하나 Figma가 프리셋 드롭다운이라 미사용 |
| 실측 | **미수행** — 인증 세션 탭 렌더러 무응답, 새 탭은 로그인 화면(자격 증명 입력 불가). 응답 null·`unit`·`dataSource`·옵션 값·배열 직렬화·시간대는 미확인 |

상세: [contracts/api-contract.md](./contracts/api-contract.md) · [api-ui-differences.md](./api-ui-differences.md)(DIFF-001~021, 확인 필요 Q-1~Q-7) · [research.md](./research.md) R-007~R-009.

## Clarifications

### Session 2026-08-31

- Q: 분포 산점도 차트를 어떤 방식으로 구현해야 하나요? (FR-009) → A: ECharts 직접 구현 (설치본 `@innogrid/ui/charts`의 미문서화 ScatterChart는 사용하지 않음)
- Q: 대시보드 최초 진입 시 조회 조건이 미선택인 상태에서는 어떤 데이터를 표시해야 하나요? → A: 전체 범위 표시 (필터 미선택 = 전체 데이터 기준, Figma의 "N 선택됨"은 인터랙션 예시 상태로 해석)

### Session 2026-09-15 (Phase 2 — Swagger 근거 AI 판단, 사용자 위임)

- Q: 데이터 원천은? → A: **통합 endpoint + 순위 2건 + 지연 시계열**, mock 계층 삭제, fixture fallback 없음(DIFF-001).
- Q: 카드1 "활성 GPU 수"는? → A: 계약상 **할당 GPU 수**(`allocatedGpuCount`), 활성 임계치 없음 → 제목·보조 문구 변경, 설정 아이콘 제거(DIFF-007). 디자인 확인 요청.
- Q: 임계값 저장 방식은? → A: **서버 저장**(`PUT /thresholds`, 3필드 전체) + 요약 재조회 + 공통 토스트(DIFF-008).
- Q: 카드2 GPU 할당 단위 분포는? → A: 계약이 **유형별 집계**만 제공 → 점 = 유형(DIFF-012). 개별 GPU API 계획은 확인 필요 Q-4.
- Q: Peak VRAM 대상 VM은? → A: 계약에 없음 → **미표시**(DIFF-010). 다른 API 1위로 유추하지 않음.
- 확인 필요(질문 유지): Q-4 개별 GPU 분포 API, Q-5 배열 직렬화(실측), Q-6 Peak VRAM 대상 VM 근거, Q-7 디자인 확인 3건.

### Session 2026-09-15 (Phase 2 /speckit-clarify — 사용자 확정 5건)

- Q: 자동 새로고침 주기는? → A: **60초**, 기본 켜짐 유지(Figma). 토글 OFF 시 폴링 중지, 수동 새로고침은 항상 가능. (Q-3 해소, DIFF-018 개정)
- Q: Top5가 5개 미만일 때 남는 자리는? → A: **빈 자리 유지 + "-" 표기**. 항목 수가 적은 것은 대상이 그만큼만 있다는 뜻이며 "미수집"으로 표시하지 않는다. "미수집"은 항목이 있으나 `value`가 null일 때만 쓴다. (FR-013 개정, DIFF-017)
- Q: 서버 공용 정책으로 저장되는 임계값의 적용 처리는? → A: **바로 저장 + 팝업 안에 공용 안내 1줄**("이 설정은 모든 사용자에게 공통 적용됩니다"). 확인 다이얼로그 없음, PUT 성공 시 공통 토스트. (Q-11 해소, DIFF-008 개정)
- Q: 기간 필터 미선택 시 시계열 구간은? → A: **기간 기본값을 "최근 1시간"으로 선택 상태에서 시작**한다. 요약·분포·순위·시계열이 같은 `from/to`를 쓰고, FR-016의 "모두 미선택"은 기간을 제외한 4종에만 적용된다. (Q-2 해소, DIFF-006 개정)
- Q: "유형" 필터는 API의 어떤 값으로 보내는가? → A: **`filter-options.gpuTypes` 옵션 그대로 `gpuTypes[]`로 전송**. 라벨은 서버 값. Badge는 `allocationType`. 두 축의 의미는 실측 후 기록한다. (Q-1 해소, DIFF-005 개정)

**Swagger·코드로 직접 정리(질문 없이 확정)**: utilization·임계치는 **0~100 %**(임계치 description "(%)", Figma 규칙 문구) — mapper가 0~1로 자동 변환하지 않고 실측이 ≤1이면 계약 확인 · VRAM 원본 **MB**, 표시 **GB**(÷1024, 소수 1자리) · 필터 미선택 = 파라미터 생략(서버 전체), 필터 옵션이 flat 목록이라 **필터 간 종속(역할→배포영역→VM) 없음** · 임계값은 사용자 파라미터 없는 GET/PUT이므로 **서버 공용 정책**으로 취급 · 고활용 규칙 문구는 Figma대로 `&`(AND) 표기, 서버 판정식은 확인 목록.

**상태 구분 규칙(사용자 지시)**: ① **유효한 0** — 서버 값 0은 `0`으로 표시 ② **미수집** — 항목은 있으나 값이 `null` → `-`(Top5 행은 "미수집" 라벨) ③ **조회 결과 없음** — 응답 배열이 빈 배열 → 빈 축·빈 행("-")·요약 카드 `-` ④ **API 오류** — 섹션 단위 오류 문구, 이전 값 유지 금지. Top5 항목 수 < 5는 ③에 속하며 미수집이 아니다.

**백엔드 확인 목록(계약·화면 근거 없음, 구현 차단 아님 — 문구·해석에만 영향)**: B-1 GPU 개수가 물리 GPU 기준인지 할당 단위(MIG/vGPU) 기준인지 · B-2 idle/high 판정의 경계 포함 여부(`<` vs `≤`) · B-3 high utilization의 GPU·VRAM 조건이 AND인지 · B-4 VM 평균 사용률의 집계 대상(할당 GPU 전체) 과 결측 GPU 처리 · B-5 Peak VRAM의 대상(GPU 단위 최대)·집계 기간 · B-6 순위 항목과 시계열 항목의 일치 보장 · B-7 `from/to` 시간대·경계 포함·수집 간격 · B-8 임계값이 사용자별인지 전역인지.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - GPU 대시보드 조회 (Priority: P1)

운영자가 좌측 Navigation의 "대시보드 > GPU 대시보드" 메뉴를 클릭하면, 공통 레이아웃(Header + Navigation) 안의 콘텐츠 영역에 GPU 대시보드가 표시된다. 화면에는 breadcrumb(CMP > 대시보드 > GPU 대시보드), 페이지 제목(GPU 대시보드), 요약 지표 카드 5장, VM 기준/GPU 할당 단위 기준 분포 차트 2개, Top5 카드 6장이 mock 데이터로 채워져 나타난다.

**Why this priority**: 페이지 진입과 정보 표시가 이 기능의 존재 이유이며, 나머지 모든 스토리의 전제다.

**Independent Test**: Navigation에서 GPU 대시보드 메뉴를 클릭해 화면의 모든 영역(breadcrumb, 제목, 요약 카드 5장, 분포 차트 2개, Top5 카드 6장)이 mock 데이터로 렌더링되는지 확인한다. **[Phase 2 개정]** "mock 데이터" → 서버 데이터(로그인 세션 필요). 로딩 중에는 위젯별 Skeleton, 실패 시 위젯별 오류가 표시된다(FR-019).

**Acceptance Scenarios**:

1. **Given** 애플리케이션이 실행 중일 때, **When** 사용자가 Navigation에서 "GPU 대시보드" 메뉴를 클릭하면, **Then** `/dashboard/gpu` 경로로 이동하고 GPU 대시보드 페이지가 공통 레이아웃 내부에 표시된다.
2. **Given** GPU 대시보드에 진입했을 때, **When** 화면이 로드되면, **Then** breadcrumb "CMP > 대시보드 > GPU 대시보드"와 페이지 제목 "GPU 대시보드"가 표시된다.
3. **Given** GPU 대시보드에 진입했을 때, **When** 화면이 로드되면, **Then** 요약 지표 카드 5장(활성 GPU 수, 유휴 GPU 수, 고활용 GPU 수, VRAM Utilization, Peak VRAM)이 각각 값과 보조 설명(예: "GPU Util > 10%")과 함께 표시된다. **[Phase 2 개정]** 카드1은 **할당 GPU 수**(`summary.allocatedGpuCount`)이며 임계값 파생 보조 문구("GPU Util > N%")를 갖지 않는다. 유휴·고활용 카드의 보조 문구는 서버 임계값(`GET /thresholds`) 기준으로 표시한다(FR-006·FR-007, DIFF-007).
4. **Given** GPU 대시보드에 진입했을 때, **When** 화면이 로드되면, **Then** "VM 기준 분포 (Avg of GPUs)" 차트와 GPU 할당 단위 기준 분포 차트가 각각 X축 GPU Utilization, Y축 VRAM Utilization의 산점도 형태로 표시되고, 하단에 범례(VM / PassThrough·MIG·vGPU)가 표시된다.
5. **Given** GPU 대시보드에 진입했을 때, **When** 화면이 로드되면, **Then** Top5 카드 6장(vm Top5 - GPU Utilization, vm Top5 - VRAM Utilization, GPU 할당 단위 Top5 - GPU Utilization, GPU 할당 단위 Top5 - VRAM Utilization, GPU 할당 단위 Top5 - VRAM Used, GPU 할당 단위 Top5 - Peak VRAM)이 2열 그리드로 표시된다.

---

### User Story 2 - Top5 카드 리스트/차트 보기 전환 (Priority: P2)

운영자가 Top5 카드 우측 상단의 보기 전환 아이콘(리스트/그래프)을 클릭해 순위 리스트 보기와 시계열 차트 보기를 전환한다. 리스트 보기에서는 항목별 이름, 메타 정보(역할·배포영역·가상머신), 측정값이 순위대로 표시되고, 차트 보기에서는 시간축 기반 라인 차트와 항목별 범례가 표시된다.

**Why this priority**: Figma에 명시된 카드의 핵심 인터랙션이며, 두 노드(1:14127 리스트 상태, 1:19119 차트 상태)가 각각 이 상태를 정의한다.

**Independent Test**: 임의 Top5 카드에서 그래프 아이콘 클릭 → 라인 차트 표시, 리스트 아이콘 클릭 → 순위 리스트 복귀를 확인한다.

**Acceptance Scenarios**:

1. **Given** Top5 카드가 리스트 보기일 때, **When** 그래프 아이콘을 클릭하면, **Then** 해당 카드가 시간축 라인 차트 보기로 전환되고 하단에 항목별 색상 범례가 표시된다.
2. **Given** Top5 카드가 차트 보기일 때, **When** 리스트 아이콘을 클릭하면, **Then** 순위 리스트 보기로 복귀한다.
3. **Given** 리스트 보기일 때, **When** GPU 할당 단위 기준 카드가 표시되면, **Then** 각 항목 이름 옆에 GPU 유형 Badge(PassThrough / MIG / vGPU)가 표시된다.
4. **Given** 리스트 보기에서 수집된 항목이 5개 미만일 때, **When** 카드가 표시되면, **Then** 부족한 순위 자리는 "미수집" 상태의 빈 행으로 표시된다. **[Phase 2 개정]** 서버가 5개 미만을 반환하면 남는 자리는 **"-" 표기의 빈 행**으로 유지하고 "미수집"으로 표시하지 않는다. "미수집"은 항목이 있으나 `value`가 `null`인 행에만 표시한다(FR-013·FR-023, DIFF-017).
5. **Given** 차트 보기일 때, **When** 차트 위에 마우스를 올리면, **Then** 해당 시점의 제목과 항목별 색상·이름·값 목록을 담은 툴팁이 표시된다.

---

### User Story 3 - 조회 조건(필터)으로 데이터 범위 지정 (Priority: P3)

운영자가 상단 조회 조건 영역에서 역할, 배포영역, 가상머신, 유형, 기간을 선택해 대시보드에 표시되는 데이터 범위를 지정한다. 가상머신과 유형은 다중 선택이 가능하며 선택 수("N 선택됨")가 표시된다. 유형 드롭다운에는 "전체 유형" 전체 선택 행과 개별 항목(PassThrough, MIG, vGPU)의 체크박스 목록이 열린다. 우측에는 자동 갱신 토글과 새로고침 버튼이 있다.

**Why this priority**: 대시보드가 표시된 후 데이터 범위를 좁히는 보조 기능으로, P1·P2 없이 단독으로는 가치가 없다.

**Independent Test**: 각 드롭다운을 열어 선택하고, 다중 선택 시 "N 선택됨" 표기와 체크박스 상태를 확인하며, 새로고침 클릭 시 데이터가 다시 로드되는지 확인한다.

**Acceptance Scenarios**:

1. **Given** 대시보드가 표시된 상태에서, **When** 조회 조건 드롭다운을 열면, **Then** 선택 가능한 항목 목록이 표시되고 선택 결과가 드롭다운에 반영된다.
2. **Given** 유형 드롭다운을 열었을 때, **When** "전체 유형"을 체크하면, **Then** 모든 유형 항목이 선택되고 드롭다운에 선택 수가 표시된다.
3. **Given** 다중 선택 드롭다운(가상머신, 유형)에서 N개를 선택했을 때, **When** 드롭다운이 닫히면, **Then** "N 선택됨" 형태로 선택 수가 강조 표시된다.
4. **Given** 조회 조건이 변경되었을 때, **When** 선택이 확정되면, **Then** 요약 지표·분포 차트·Top5 카드가 변경된 조건 기준의 mock 데이터로 갱신된다. **[Phase 2 개정]** "mock 데이터" → **서버 데이터**(통합 조회 + 순위 2건 재요청, FR-015·FR-017). 런타임 mock은 존재하지 않는다(DIFF-001).
5. **Given** 대시보드가 표시된 상태에서, **When** 새로고침 버튼을 클릭하면, **Then** 현재 조회 조건으로 데이터가 다시 로드된다.
6. **Given** 자동 갱신 토글이 켜져 있을 때(기본값: 켜짐), **When** 토글을 끄면, **Then** 자동 갱신이 중지되고 토글 상태가 시각적으로 반영된다.

---

### User Story 4 - 요약 지표 임계값 설정 (Priority: P4)

운영자가 활성 GPU·유휴 GPU·고활용 GPU 요약 카드의 설정 아이콘을 클릭해 임계값 설정 팝업을 연다. 팝업에서 슬라이더로 임계값을 조정하고 "적용"을 누르면 해당 지표의 집계 기준과 카드의 보조 설명 문구가 갱신된다. "취소" 또는 닫기 아이콘으로 변경 없이 팝업을 닫을 수 있다.

> **[Phase 2 개정]** 임계값 API(`GET/PUT /dashboards/gpu/thresholds`)에 활성 기준이 없으므로 이 스토리의 대상은 **유휴 GPU·고활용 GPU 2종**이다. 카드1(할당 GPU 수)의 설정 아이콘과 "활성 GPU 기준" 팝업은 제거한다. 적용 = `PUT /thresholds` 서버 저장(공용 정책) 후 요약 재조회이며, 집계는 서버가 수행한다(FR-007·FR-008·FR-021, DIFF-007·008).

**Why this priority**: 지표 해석을 조정하는 고급 기능으로, 기본 조회 흐름(P1~P3)이 갖춰진 뒤에 의미가 있다.

**Independent Test**: 각 카드의 설정 아이콘 클릭 → 팝업 표시, 슬라이더 조정 → 값 표시 변경, 적용 → 카드 보조 설명과 mock 집계값 갱신, 취소 → 변경 없음 확인. **[Phase 2 개정]** 대상은 유휴·고활용 카드 2장. 적용 → `PUT /thresholds` 성공 토스트 1회 + 요약 재조회로 **서버 집계값** 갱신, 실패 → 팝업·draft 유지 + 실패 토스트.

**Acceptance Scenarios**:

1. **Given** 요약 카드가 표시된 상태에서, **When** 활성 GPU 카드의 설정 아이콘을 클릭하면, **Then** "활성 GPU 기준" 팝업이 열리고 GPU Utilization 임계값 슬라이더와 현재 규칙 문구(예: "규칙: GPU Utilization > 10%")가 표시된다. **[Phase 2 개정 — 시나리오 대체]** 카드1에는 설정 아이콘이 없다. 대신 **유휴 GPU 카드**의 설정 아이콘을 클릭하면 "유휴 GPU 기준" 팝업이 열리고 GPU Utilization 임계값 슬라이더(초기값 = 서버 `idleGpuUtilization`)와 현재 규칙 문구, 공용 정책 안내 1줄이 표시된다(DIFF-007·008).
2. **Given** 고활용 GPU 기준 팝업이 열렸을 때, **When** 팝업이 표시되면, **Then** GPU Utilization 임계값과 VRAM Utilization 임계값 슬라이더 2개가 함께 표시된다.
3. **Given** 팝업에서 슬라이더를 조정했을 때, **When** "적용"을 클릭하면, **Then** 팝업이 닫히고 해당 카드의 보조 설명 문구와 집계값이 새 임계값 기준으로 갱신된다.
4. **Given** 팝업에서 슬라이더를 조정했을 때, **When** "취소" 또는 닫기 아이콘을 클릭하면, **Then** 팝업이 닫히고 임계값은 변경되지 않는다.

---

### User Story 5 - 분포 차트 데이터 탐색 (Priority: P5)

운영자가 분포 차트의 데이터 포인트에 마우스를 올려 상세 정보를 확인한다. VM 기준 차트에서는 VM 이름, 보유 GPU 구성(예: "GPU: 4개 (PassThrough 3 / MIG 1)"), GPU/VRAM Utilization이, GPU 할당 단위 기준 차트에서는 GPU 이름과 유형, 소속 가상머신, GPU/VRAM Utilization이 툴팁으로 표시된다.

**Why this priority**: 차트가 표시된 후의 탐색 보조 기능이다.

**Independent Test**: 각 분포 차트의 포인트에 hover하여 툴팁의 제목·항목 구성이 카드 기준(VM/GPU 할당 단위)에 맞게 표시되는지 확인한다.

**Acceptance Scenarios**:

1. **Given** VM 기준 분포 차트가 표시된 상태에서, **When** 데이터 포인트에 마우스를 올리면, **Then** VM 이름, GPU 구성, GPU Utilization, VRAM Utilization을 담은 툴팁이 표시된다. **[Phase 2 개정]** GPU 구성은 계약(`GpuDistributionResponse.gpuCount`)상 **GPU 개수만** 표시한다(예: "GPU: 4개"). 유형별 개수(PassThrough 3 / MIG 1)는 계약에 없어 표시하지 않는다(DIFF-011).
2. **Given** GPU 할당 단위 기준 분포 차트가 표시된 상태에서, **When** 데이터 포인트에 마우스를 올리면, **Then** GPU 이름(유형), 가상머신, GPU Utilization, VRAM Utilization을 담은 툴팁이 표시된다. **[Phase 2 개정]** 카드2는 `distributions/types`의 **유형별 집계 점**이므로 툴팁은 유형 이름, GPU 개수, 평균 GPU/VRAM Utilization을 표시한다. 개별 GPU 이름·소속 가상머신은 계약에 없어 표시하지 않는다(DIFF-012, Q-4 미해소 시 유지).

---

### Edge Cases

- 조회 조건에 해당하는 데이터가 전혀 없으면: 분포 차트는 축·범례만 있는 빈 차트로, Top5 카드는 전 행 "미수집" 상태로 표시된다 (Figma 1:19119의 빈 차트 표현 준용). **[Phase 2 개정]** 빈 배열(조회 결과 없음)은 "미수집"이 아니다 — Top5 카드는 5행 전부 **"-" 빈 행**, 분포 차트는 빈 차트, 요약 카드는 서버 값(0 포함)을 그대로 표시한다(FR-023, DIFF-017·022).
- Top5 항목이 1~4개만 수집되면: 수집된 항목을 순위대로 표시하고 나머지 자리는 "미수집" 행으로 채운다 (Figma 1:14127 정의). **[Phase 2 개정]** 나머지 자리는 **"-" 빈 행**으로 채운다. "미수집" 표시는 `value: null` 행에만 사용한다(FR-013·FR-023, DIFF-017).
- 다중 선택 드롭다운에서 전체 해제하면: 선택 수 표기가 placeholder("선택해주세요.")로 되돌아간다.
- 임계값 팝업이 여러 카드에서 호출되면: 카드별 팝업은 동시에 하나만 열린다 (마지막으로 연 팝업 유지).
- 로딩·오류 상태: Figma에 정의된 표현이 없으므로 mock 단계에서는 별도 로딩/오류 UI를 만들지 않는다. "미수집"과 빈 차트가 유일한 빈 상태 표현이다. **[Phase 2 개정]** 위젯별로 로딩(Skeleton) / 조회 결과 없음 / 미수집 / 오류(다시 시도) / 갱신 실패(이전 데이터 유지 + 오래됨 배지)를 구분해 표시한다. 시각 표현은 Figma에 없어 디자인 시스템(innogrid-ui Skeleton·Badge·Button)으로 구성한다(FR-019·FR-023, DIFF-019·020·022).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 시스템은 `/dashboard/gpu` 경로에서 GPU 대시보드 페이지를 공통 레이아웃(Header + 좌측 Navigation) 내부 콘텐츠 영역에 표시해야 한다. 기존 Navigation 메뉴의 "GPU 대시보드" 항목에서 진입할 수 있어야 한다.
- **FR-002**: 페이지 상단에 breadcrumb(CMP > 대시보드 > GPU 대시보드)과 페이지 제목(GPU 대시보드)을 표시해야 한다.
- **FR-003**: 조회 조건 영역에 5개 드롭다운(역할, 배포영역, 가상머신, 유형, 기간)을 표시해야 하며, 각 드롭다운은 라벨을 입력창 내부 좌측에 표시하고 미선택 시 "선택해주세요." placeholder를 표시해야 한다. **[Phase 2 개정]** 옵션은 `GET /dashboards/gpu/filter-options`에서 온다(역할 `roles`, 배포영역 `deploymentIds` — 표시명 없이 ID, 가상머신 `vms{id,name}`, 유형 `gpuTypes`). 기간은 프리셋을 `from`/`to`로 변환해 전송한다(DIFF-003·004·005·006·021).
- **FR-004**: 가상머신·유형 드롭다운은 체크박스 기반 다중 선택을 지원해야 하며, 선택 시 "N 선택됨"(N은 강조색)으로 표시해야 한다. 유형 드롭다운 메뉴 상단에는 "전체 유형" 전체 선택 행이 구분선과 함께 표시되어야 한다. **[Phase 2 개정]** 다중 값은 배열 파라미터(`vmId[]`·`gpuTypes[]`)로 전달한다. 유형 필터는 `filter-options.gpuTypes`를 옵션으로 쓰고 `gpuTypes[]`로 전송한다(Clarify 2026-09-15). 두 축의 의미는 실측 후 기록(DIFF-002·005).
- **FR-005**: 조회 조건 우측에 "자동 갱신" 라벨의 토글(기본 켜짐)과 세로 구분선, 새로고침 아이콘 버튼을 표시해야 한다. 새로고침 클릭 시 현재 조건으로 데이터를 다시 로드해야 한다. **[Phase 2 개정]** 새로고침 = 활성 조회 전체 재요청. 자동 갱신은 **60초 주기**로 활성 조회를 재요청하고 기본 켜짐이다(Clarify 2026-09-15). 토글 OFF 시 폴링 중지, 탭 비활성(hidden) 중에는 재요청하지 않는다(DIFF-018).
- **FR-006**: 요약 지표 카드 5장을 표시해야 한다: 활성 GPU 수, 유휴 GPU 수, 고활용 GPU 수, VRAM Utilization(% 및 "사용량/전체" 보조 표기), Peak VRAM(GB 및 대상 VM 보조 표기). 각 카드는 아이콘·제목 헤더와 우측 정렬 대형 값, 하단 보조 설명으로 구성된다. **[Phase 2 개정]** 값은 `summary`(`allocatedGpuCount`·`idleGpuCount`·`highUtilizationGpuCount`·`vramUtilization`·`vramUsedMb`·`vramTotalMb`·`peakVramMb`)에서 온다. 카드1은 계약상 **할당 GPU 수**(임계값 없음)로 제목·보조 문구를 바꾸고, VRAM 값은 MB→GB로 변환 표시하며, Peak VRAM의 대상 VM은 계약에 없어 **표시하지 않는다**(DIFF-007·009·010).
- **FR-007**: 활성·유휴·고활용 GPU 카드 헤더 우측에 임계값 설정 아이콘을 표시해야 하며, 클릭 시 해당 기준의 임계값 설정 팝업이 열려야 한다. **[Phase 2 개정]** 임계치 API에 활성 기준이 없어 **카드1의 설정 아이콘과 "활성 GPU 기준" 팝업은 제거**한다. 유휴·고활용 2종만 유지(DIFF-007·008).
- **FR-008**: 임계값 설정 팝업은 제목("활성 GPU 기준" 등), 닫기 아이콘, 값 표시가 있는 슬라이더(고활용 기준은 2개), 현재 규칙 문구, 취소/적용 버튼으로 구성되어야 한다. 적용 시 카드 집계와 규칙 문구가 갱신되고, 취소/닫기 시 변경이 폐기되어야 한다. **[Phase 2 개정]** 초기값은 `GET /thresholds` 서버 값이고 적용은 `PUT /thresholds`(3필드 전체 전송) 후 요약을 재조회해 서버 집계로 갱신한다. 적용 결과는 공통 Mutation 토스트 1회로 알린다. 실패 시 팝업·draft를 유지한다. 임계값은 서버 공용 정책이므로 팝업 안에 "이 설정은 모든 사용자에게 공통 적용됩니다" 안내 1줄을 둔다(Clarify 2026-09-15, DIFF-008).
- **FR-009**: 분포 차트 카드 2장을 표시해야 한다: "VM 기준 분포 (Avg of GPUs)"(단일 계열 VM)와 GPU 할당 단위 기준 분포(PassThrough·MIG·vGPU 3계열). 두 차트 모두 X축 GPU Utilization, Y축 VRAM Utilization의 산점도이며 카드 하단에 색상 범례를 표시해야 한다. 산점도는 디자인 시스템(innogrid-ui MCP 문서)에 대응 컴포넌트가 없어 직접 구현한다 (Clarifications 2026-08-31 결정). **[Phase 2 개정]** 카드1은 `GET /distributions/vms`(VM별 점, `gpuCount` 포함), 카드2는 `GET /distributions/types`의 **유형별 집계 점**(유형 1개 = 점 1개)으로 그린다. 개별 GPU 단위 3계열 산점도는 계약에 없어 구현하지 않으며, 범례는 서버가 반환한 유형만 표시한다. 물리 GPU와 MIG/vGPU를 화면에서 합산하지 않는다(DIFF-011·012, Q-4·B-1 미해소).
- **FR-010**: 분포 차트의 데이터 포인트 hover 시 대상(VM 또는 GPU 할당 단위)에 맞는 상세 툴팁을 표시해야 한다 (US5 시나리오 참조).
- **FR-011**: Top5 카드 6장을 2열 그리드로 표시해야 한다 (vm 기준 2장: GPU Utilization·VRAM Utilization / GPU 할당 단위 기준 4장: GPU Utilization·VRAM Utilization·VRAM Used·Peak VRAM).
- **FR-012**: 각 Top5 카드는 헤더에 제목과 리스트/그래프 보기 전환 아이콘 쌍을 갖고, 리스트 보기(항목명, GPU 할당 단위 기준일 때 유형 Badge, 역할·배포영역·가상머신 메타, 우측 대형 측정값)와 차트 보기(시간축 라인 차트 + 색상 범례)를 전환할 수 있어야 한다.
- **FR-013**: Top5 리스트에서 수집 항목이 5개 미만이면 부족한 자리를 "미수집" 표시의 비활성 행으로 채워야 한다. **[Phase 2 개정]** 서버가 5개 미만을 반환하면 남는 자리는 **"-" 표기의 빈 행**으로 유지한다(대상이 그만큼만 존재 — 미수집이 아님). "미수집"은 항목이 있으나 `value`가 `null`인 행에만 표시한다(Clarify 2026-09-15, DIFF-017).
- **FR-014**: 화면의 모든 데이터는 명시적으로 타입이 정의된 mock fixture에서 공급되어야 하며, mock 공급 계층은 조회 조건을 입력으로 받아 데이터를 반환하는 형태로 UI 컴포넌트와 분리되어, 이후 실제 API adapter로 교체 가능해야 한다. API endpoint·request·response 구조를 추측해 만들지 않는다. **[Phase 2 개정]** mock 공급 계층(`fixtures`·`getGpuDashboardData`·`getFilterOptions`)을 삭제하고 `features/gpu-dashboard/api/*`(DTO·mapper·query key) + TanStack Query 훅으로 대체한다. 공통 API Client·인증만 사용하며 **API 실패 시 fixture fallback을 두지 않는다**(DIFF-001).
- **FR-015**: 조회 조건 변경 시 요약 지표·분포 차트·Top5 카드가 변경된 조건 기준의 mock 데이터로 갱신되어야 한다. **[Phase 2 개정]** 조건 변경 = 통합 조회(`GET /dashboards/gpu`) + 순위 2건(VRAM_USED·PEAK_VRAM) 재요청. 차트 보기 중인 카드는 해당 시계열도 재요청한다(DIFF-001·013·016).
- **FR-016**: 최초 진입 시 조회 조건은 모두 미선택 상태이며, 이때 전체 데이터 범위 기준의 mock 데이터로 모든 영역을 채워 표시해야 한다. Figma에 표기된 "가상머신 4 선택됨"·"유형 2 선택됨"은 초기값이 아니라 인터랙션 예시 상태다. **[Phase 2 개정]** 미선택 필터는 파라미터를 생략한다(서버 전체 범위). 기간은 예외로 **"최근 1시간" 프리셋이 선택된 상태로 시작**해 요약·분포·순위·시계열이 같은 `from/to`를 쓴다(Clarify 2026-09-15, DIFF-006).

#### API 연동 (Phase 2 신규)

- **FR-017**: 최초 진입·조건 변경 시 `GET /api/v1/dashboards/gpu`(통합) 1회와 `GET /rankings/gpus`(`VRAM_USED`·`PEAK_VRAM`) 2회로 요약·분포·Top5 리스트를 채워야 한다. 시계열은 카드가 차트 보기로 전환될 때 해당 카드만 `GET /trends/{vms|gpus}`를 조회한다.
- **FR-018**: 서버 DTO를 화면 ViewModel로 변환하는 mapper를 두고, 값이 없는 필드(`null`)는 `-`로 표시하며 기본값·추정값을 채우지 않는다. 단위 변환(MB→GB, Unix 초→HH:mm)은 표시 계층에서만 수행한다.
- **FR-019**: 조회 상태는 로딩 / 데이터 없음 / 오류를 구분해 표시해야 한다. 오류 시 이전 데이터를 정상처럼 유지하지 않고 섹션 단위로 오류를 표시한다. 조회 성공·실패에 토스트를 쓰지 않는다.
- **FR-020**: 계약이 지원하지 않는 항목(활성 GPU 임계값, 개별 GPU 단위 산점도, Peak VRAM 대상 VM, 확정되지 않은 자동 갱신 주기)은 **동작하는 것처럼 보이는 Mock으로 남기지 않는다** — 제거·미표시·비활성 중 하나로 처리하고 차이 대응표에 근거를 남긴다.
- **FR-021**: 임계값 변경은 `PUT /thresholds`로 서버에 저장하고 성공 시에만 팝업을 닫는다. 실패 시 draft를 유지하고 공통 토스트로 알린다. 변경 API는 이것 하나뿐이다.
- **FR-022**: 잔여 확인 항목(Q-4 개별 GPU 분포 API, Q-5 배열 직렬화, Q-6 Peak VRAM 대상 VM, Q-7 디자인 확인)과 백엔드 확인 목록 B-1~B-8(및 B-9: 요청 검증 실패 403 빈 body)이 해소되기 전에는 관련 문구·해석을 확정하지 않는다. Q-1·Q-2·Q-3·Q-11은 Clarify 2026-09-15로 해소되었다.
- **FR-023**: 화면은 유효한 0 / 미수집(값 null) / 조회 결과 없음(빈 배열) / API 오류를 서로 다르게 표시해야 한다. 0을 `-`로 바꾸지 않고, null을 0으로 바꾸지 않으며, Top5 항목 수가 5 미만이라는 이유로 미수집을 표시하지 않는다.

### Key Entities

- **조회 조건 (DashboardFilter)**: 역할, 배포영역, 가상머신(다중), 유형(다중: PassThrough/MIG/vGPU), 기간. 대시보드 전 영역의 데이터 조회 입력. **[Phase 2]** API 파라미터 `role[]`·`deploymentId[]`·`vmId[]`·`gpuTypes[]`·`from`·`to`에 대응.
- **요약 지표 (SummaryMetric)**: 지표명, 값, 단위(개/%/GB), 보조 설명, 보조 표기(사용량/전체, 대상 VM). 활성·유휴·고활용 지표는 임계값 규칙과 연결.
- **임계값 규칙 (ThresholdRule)**: 대상 지표, GPU Utilization 임계값, (고활용의 경우) VRAM Utilization 임계값, 규칙 문구. **[Phase 2]** 서버 영속(`idleGpuUtilization`·`highGpuUtilization`·`highVramUtilization`). 활성 기준 없음.
- **분포 데이터 포인트 (DistributionPoint)**: 대상 식별자(VM 또는 GPU 할당 단위), GPU Utilization(X), VRAM Utilization(Y), 계열(VM / PassThrough / MIG / vGPU), 툴팁 상세(GPU 구성 또는 소속 VM). **[Phase 2 개정]** 서버 `GpuDistributionResponse{id,name,gpuUtilization,vramUtilization,gpuCount}` — 카드2는 **유형별 집계 점**, 툴팁 상세는 GPU 수까지(DIFF-011·012).
- **Top5 항목 (TopRankItem)**: 순위, 이름, 유형(GPU 할당 단위 기준일 때), 역할·배포영역·가상머신 메타, 측정값(%/GB), 수집 여부. **[Phase 2 개정]** 서버 `GpuRankingResponse{id,name,value,unit,projectName,credentialName,vmId,gpuType,allocationType}` — 단위는 서버 `unit`, 가상머신 이름은 `vmId`→옵션 조회(DIFF-013~015).
- **Top5 시계열 (TopRankSeries)**: 항목별 시각-값 쌍의 목록. 차트 보기의 데이터. **[Phase 2 개정]** 서버 `GpuTrendResponse{id,name,dataPoints[{timestamp(초),value}]}` — 차트 전환 시 지연 조회, `from/to` 필수(DIFF-016).
- **GPU 유형 (GpuAllocationType)**: PassThrough, MIG, vGPU 열거형. Badge와 필터, 분포 계열에 공통 사용.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자가 Navigation 메뉴에서 2번 이하의 클릭으로 GPU 대시보드에 진입할 수 있다.
- **SC-002**: 대시보드 진입 시 요약 카드 5장, 분포 차트 2개, Top5 카드 6장, 조회 조건 5종이 모두 mock 데이터로 채워져 표시된다 (누락 영역 0개). **[Phase 2 개정]** "mock 데이터" → **서버 데이터**. 진입 시 요청은 `filter-options` 1회 + 통합 조회 1회 + 순위 2회(총 4회)이며, 조회 성공 시 누락 영역 0개·런타임 mock 참조 0건이다(DIFF-001).
- **SC-003**: Top5 카드 6장 전부에서 리스트↔차트 보기 전환이 동작하고, 전환 시 데이터 정합성이 유지된다.
- **SC-004**: 임계값 3종(활성/유휴/고활용) 각각에 대해 팝업 열기→조정→적용→카드 갱신의 전 과정이 완료된다. **[Phase 2 개정]** 대상은 **2종(유휴/고활용)**. 적용 → `PUT /thresholds` 1회 → 성공 토스트 1회 → 요약 재조회로 카드 갱신, 실패 → 팝업 유지·실패 토스트 1회(FR-021, DIFF-007·008).
- **SC-005**: 구현된 화면의 구조·배치·상태가 Figma 3개 노드와 목시 검수 기준으로 일치한다 (구성요소 단위 불일치 0건).
- **SC-006**: mock 공급 계층 교체만으로 실제 API 연동이 가능하도록 UI 컴포넌트에 데이터 출처 의존이 없다 (UI 코드에서 mock 직접 참조 0건). **[Phase 2 개정]** mock 공급 계층은 삭제되고 `features/gpu-dashboard/api/*` + Query 훅으로 대체된다. 달성 기준: `src/` 런타임 코드에서 `fixtures`·`getGpuDashboardData`·`getFilterOptions` 참조 0건, UI 컴포넌트에서 `apiClient` 직접 호출 0건(FR-014, DIFF-001).

## Assumptions

- **라우트·메뉴**: `/dashboard/gpu` 라우트와 Navigation "GPU 대시보드" 메뉴 항목은 이미 존재하며(002-layout-redesign), 이 기능은 해당 경로에 실제 페이지를 연결한다. 메뉴 데이터 신규 추가는 불필요할 것으로 예상되나, 연결 방식(라우터의 경로별 페이지 매핑)은 새로 마련해야 한다.
- **고활용 GPU 카드 명칭**: 세 번째 요약 카드와 팝업의 정확한 문구는 Figma 텍스트 노드를 구현 시점에 재확인해 그대로 사용한다 (본 spec에서는 "고활용 GPU"로 지칭).
- **자동 갱신**: Figma 기본 상태는 켜짐. mock 단계에서는 실제 주기 폴링을 구현하지 않고 토글 상태 관리와 수동 새로고침 동작까지만 구현한다. 갱신 주기는 API 연동 시점에 정의한다. **[Phase 2 개정]** 주기 60초·기본 켜짐(Clarify 2026-09-15).
- **임계값 지속성**: 임계값 변경은 세션 내(화면 상태)에서만 유지되며 서버 저장은 범위 밖이다. **[Phase 2 개정]** `GET/PUT /dashboards/gpu/thresholds`로 **서버에 저장**된다(전 사용자 공유 여부는 계약에 서술 없음 — 실측·백엔드 확인).
- **필터 동작 범위**: 조회 조건은 mock 공급 계층의 입력으로 전달되어 반환 데이터가 조건에 따라 달라지는 수준으로 구현한다. 실제 서버 필터링 정책은 추측하지 않는다. **[Phase 2 개정]** 필터는 전부 서버 파라미터로 전달하고 클라이언트 필터링을 하지 않는다.
- **숨김 처리된 탭·테이블 영역**: Figma 3개 노드 모두에 존재하는 하단 탭+테이블 프레임(예: 1:18102)은 hidden 상태이므로 이번 구현 범위에서 제외한다.
- **로딩/오류 상태**: Figma에 정의가 없으므로 구현하지 않는다. 빈 상태는 "미수집" 행과 빈 차트로만 표현한다. **[Phase 2 개정]** 실서버 조회에는 로딩·실패가 있으므로 innogrid `Skeleton`과 섹션 오류 문구로 표현한다(디자인 확인 요청, DIFF-019). 실패를 빈 데이터로 위장하지 않는다.
- **반응형**: Figma는 1920px 데스크톱 화면만 정의한다. 데스크톱 기준으로 구현하며 별도 브레이크포인트 대응은 범위 밖이다.
- **공통 레이아웃**: Header·Navigation 재설계는 범위 밖이며 기존 AppLayout을 그대로 사용한다. breadcrumb·페이지 제목의 표시 위치는 기존 레이아웃 계약(MainContent) 범위에서 결정한다.
- **디자인 시스템**: UI 구성요소는 innogrid-ui(@innogrid/ui@0.0.54)를 우선 사용하고, 대응 컴포넌트가 없는 경우(예: 요약 카드·Top5 카드 골격, 분포 산점도)에만 조사 근거를 남기고 직접 구현한다. 이는 constitution Principle I을 따른다. 분포 산점도는 MCP 문서에 컴포넌트가 없음을 확인했고, 설치본의 미문서화 ScatterChart 대신 ECharts 직접 구현으로 결정했다 (Clarifications 2026-08-31).
