# Feature Specification: 자원 탐색기 UI

**Feature Branch**: `008-resource-explorer`

**Created**: 2026-09-01

**Status**: Phase 1 mock UI 구현 완료(2026-09-01, T001~T043) · Phase 2 API 연동 구현 완료(2026-09-15, T044~T088; T054·T058·T085 단위 테스트 미수행) · **Phase 3 API 지원 화면 확장 구현 완료(2026-09-15, T089~T121)** — 가상머신 계열은 실서버 트리에 식별자 필드가 없어 대체 트리로 검증(B-1 필드 제공 대기), 변경 API는 대체 응답으로만 검증(FR-052). quickstart §B·§C 실행 기록 참조.

**Input**: User description: "AIMS Cloud의 자원 탐색기 페이지 UI를 구현한다. Figma Source of Truth: node-id 10-44081. 기존 공통 Header/Navigation 재사용, 사전 디자인 분석(화면 상태 인벤토리·사용자 시나리오 후보)을 명세 근거로 사용. 백엔드 API 미연동 — 표시용 ViewModel mock fixture. 검색·필터·선택·펼침/접힘 등 클라이언트 완결 동작만 구현, 서버 변경이 필요한 동작은 Figma UI 표시 범위까지만. Figma에 없는 동작 추가 금지."

> Figma 루트 노드 `10:44081`은 화면 13개 + 모달 1개로 구성된다. 화면별 node ID·구성 요소·근거는 사전 디자인 분석(2026-09-01, 대화 기록)과 아래 각 User Story에 명시한다.

## 화면 인벤토리 (Figma 근거 요약)

| 화면 | Node ID | 상태 |
|---|---|---|
| 노드 그룹 > 개요 (기본) | 10:44082 | Top 5 전체 수집 |
| 노드 그룹 > 개요 (Top 5 미수집) | 10:44565 | 수집 2건 + "미수집" 행 3개 |
| 노드 그룹 > 알람 > 발생 이력 | 10:46097 | 필터 + 8컬럼 테이블 |
| 노드 그룹 > 알람 > 정책 | 10:46335 | 작업 버튼 + 체크박스 테이블 |
| 모달: 알람 정책 대상 자원 | 10:46564 (모달 10:46565) | 검색 + 3컬럼 테이블 |
| 역할(관리자) 선택 | 10:44313 | 카드 8 + 배포영역 목록 |
| 개별 노드(node 01) > 개요 | 10:44796 | 지표 카드 6 + 그래프 6 + 노드 정보 |
| CPU 카테고리 > 개요 | 10:44963 | 카드 4 + CPU 목록 |
| CPU > 모니터링 | 10:45975 | 차트 9 + 카드 메뉴 열림 상태 |
| File system 카테고리 > 개요 | 10:45214 | 카드 8 + FS 목록 |
| 개별 File system(/data) > 개요 | 10:45849 | 카드 6 + FS 정보 |
| GPU 카테고리 > 개요 | 10:45444 | 카드 4 + 상태 요약(일부 이상) + GPU 목록 |
| 개별 GPU(GPU 01) > 개요 | 10:45695 | 카드 6 + 상태 요약(이상) + GPU 정보 |

공통 골격(전 화면): 좌측 자원 트리 패널(타이틀 "자원" + 검색창 + 계층 트리, `10:44119`) + 우측 컨텍스트 콘텐츠(헤더 `{선택 대상} · {상위 경로}` + 탭 + 콘텐츠). 트리 계층: 전체 자원 > 역할 > 자원 유형 그룹(노드/가상머신, "배포영역: {이름}" 병기) > 개별 자원 > 메트릭 카테고리 > 개별 항목.

## 화면 인벤토리 — Phase 3 구분 (2026-09-15, 사용자 지시로 "Figma 미정의 → 준비 중·보류" 조건 폐기)

> 설계 근거·상태별 동작·수락 조건은 [ui-design-decisions.md](./ui-design-decisions.md)(`RESOURCE-EXPLORER-UI-DESIGN-0NN`). Figma/API 차이는 [api-ui-differences.md](./api-ui-differences.md).

| 구분 | 화면 | 근거 | 상태 |
|---|---|---|---|
| **A. Figma 정의 화면** | 트리·전체 자원(역할 레이아웃 재사용)·역할·노드 그룹(MDC)·개별 노드 개요·CPU/FS//data/GPU/GPU 01 개요·CPU 모니터링·알람(010)·로그/트레이스 수집 서비스 목록 | 10:44081 계열 · 10:47347 | Phase 2 연동 완료 |
| A | 가상머신 그룹(NodeGroup)·VM 개요·VM CPU/Memory/Network | 009 10:46611 계열 | **Phase 3 연동**(DESIGN-004·005) — 표시용 fixture 삭제 |
| A | 수집 서비스 추가 위저드 3단계(10:51885~52243)·목록의 추가/편집/삭제 버튼(10:47480) | 10:47347 | **Phase 3 구현**(DESIGN-013; 편집·삭제 확인 UI만 미정의 → 설계) |
| **B. 기존 디자인을 참고해 새로 설계** | Namespace 개요(카드 6 + Infra 목록) | C4·C5 | DESIGN-002 |
| B | Infra 개요(카드 7 + NodeGroup 목록·미분류 행) | C6·C7 | DESIGN-003 |
| B | 노드 "가상머신" 탭(서버 목록) | D4 | DESIGN-006 |
| B | 노드 "자원 사용 현황" 탭(기간 Select + 일자별 최대 사용률 표) | D5 | DESIGN-007 |
| B | Memory·Network 카테고리(모니터링 탭만) | E4·E5 | DESIGN-008 |
| B | FS 그룹·마운트, GPU 그룹·장치의 모니터링 탭 | E8·E11·E15·E19 | DESIGN-009 |
| B | 전체 자원·역할 "자원 상태(노드+가상머신 합산)" 도넛 카드 | root/role summary 4상태 | DESIGN-010 |
| B | 트리 monitoringStatus 표식 | 트리 enum 4종 | DESIGN-011 |
| B | PHYSICAL_ROOT·VM_ROOT 선택 화면(자원 영역 목록 재표시) | role/areas | DESIGN-012 |
| **C. API 미지원·미제공** | VM GPU **8종** 화면(009 골격) — 2026-09-16 재확인(DIFF-044) | 501 구현 전(문서 명시) | "구현 전 API" 안내(DESIGN-014) |
| C | VM 하위 Disk·Disk I/O·Process·Process status·Swap·System, HW_* | API 없음 | "지원하는 조회 API가 없습니다" |
| C | 가상머신 계열 전체(식별자 필드 부재 시) | 트리 응답에 nsId/infraId/nodeGroupId 없음(B-1) | "식별자 미제공" 안내(DESIGN-001) — 필드 제공 시 자동 동작 |
| C(범위 외) | 로그/트레이스 서브탭·로그 상세·트레이스 상세(Figma 정의, API **12종** — 2026-09-16 재확인) | Clarify Q-6 사용자 결정 B. **"API 없음"이 아니라 범위 결정** — 재편입 여부는 Q-7 | 별도 feature 유지(DESIGN-014·DIFF-043) |

## Phase 2 조사 결과 (2026-09-15 — Figma 495:78070 Section 9 · OpenAPI `/v3/api-docs` · 공통 기반 · 010/009 재사용 확인)

**Phase 2 Input**: "기존 008-resource-explorer의 API 연동을 준비한다. 구현하지 않고 기존 명세·코드·최신 Figma·OpenAPI를 비교하여 기존 명세를 갱신한다. 새 feature는 생성하지 않는다. 자원 트리 / 그룹 개요 / 노드·VM 목록·상세 / CPU·Memory·Network·File system·GPU / 모니터링·기간·새로고침 / 알람·로그·모달·변경 작업 단위로 매핑하고, 이번 연동 · 재사용 · API 미지원 · 화면 미정의를 구분한다. 차이는 RESOURCE-EXPLORER-API-UI-DIFF-001 형식으로 기록한다."

| 항목 | 결과 |
|---|---|
| Figma 495:78070 | Section 9 = 008 루트 `10:44081`(13화면+모달, 신규 변형 `386:76789` = 10:44082와 동일 구성) + 009 루트 `10:46611`(vm 계열)·`10:77078`(GPU 사이드패널) + **신규 루트 `10:47347`**: 노드 5탭의 마지막이 "로그"→**"로그/트레이스"**, 수집 서비스 목록(서비스 추가·편집·삭제)·서비스 추가 위저드 3단계(10:51885~52243)·로그 서브탭(KPI 4·발생 추이·최근 에러)·트레이스 서브탭(KPI 4·요청량 추이·메서드 분포 도넛·엔드포인트·최근 트레이스)·로그/트레이스 상세 페이지·트레이스 상세 패널(스팬 워터폴·관련 로그). `10:47781`은 hidden |
| OpenAPI | 태그 `관측 > 자원 탐색기 (…)` **82 endpoint**: 트리 4 · 전체 자원 4 · 역할 4 · MDC 3 · Namespace/Infra/NodeGroup 7 · 노드 공통 5 · 노드 CPU 3·Memory 1·Network 1·File system 6·GPU 12(사이드패널 5 포함) · 노드 서비스(로그/트레이스) 16 · VM 8 · VM GPU 6(**501 구현 전**). 변경 API는 서비스 4종(POST·POST validate·PUT·DELETE)만 — 알람 변경은 010 API |
| 계약 특징 | 응답 전 필드 optional(required·nullable·오류 응답 선언 없음). 상태 enum `RUNNING\|PENDING\|STOP\|ERROR`. 기간은 `from/to/step`(하위 자원 차트, 기본 오늘 00시~현재)과 `interval` 6종(요약·Top·VM)이 혼재. 목록은 전부 서버 `page(1부터)/size/sort`, 노드·VM 목록은 서버 `status`·`searchField`·`keyword` |
| 계약 ↔ Figma 주요 차이 | ① 트리 계층이 다름(API: 역할>물리 루트>MDC>호스트 / 역할>VM 루트>Namespace>Infra>NodeGroup>VM; "배포영역" 필드 없음) ② 노드 그룹 상태 카드에 Pending 추가 ③ Top 5는 미수집 제외·3지표 동시 반환·기간 interval ④ 노드 목록 사용률은 %만(사용/전체 없음), IP 배열 ⑤ CPU 모니터링 metric 7종(Figma 9종과 불일치) ⑥ 알람은 010 API에 자원 탐색기 스코프 파라미터(`areaId`·`resourceType`·`resourceId`) 존재 ⑦ 전체 자원·Namespace/Infra·노드 가상머신/자원 사용 현황 탭·FS/GPU 모니터링은 API 있음·Figma 없음 |
| 공통 기반 | `apiClient`(envelope·403 처리)·`PageResponse`·`mutationToast` 재사용. TanStack Query 도입(Phase 1 R-07 지역 상태만 → 서버 상태는 Query 캐시) |
| 재사용 | **010 alarm**: `AlarmHistoryPanel`·`AlarmPolicyPanel`·`AlarmAckModal`·`PolicyTargetTable`(스코프 prop 추가 필요, 010의 `roleId·deploymentId` 파라미터는 현 계약과 불일치 → 선행 갱신) · **009**: vm 계열 화면·GPU 사이드패널(008은 트리 진입만) |
| 실측 | 로그인 세션 GET: `root/summary`·`root/roles`·`tree/roots`·`tree` 200. **물리 노드(MDC/PHYSICAL_HOST) 0건, VM 1건(Tumblebug openstack)** → 노드 계열 화면은 실데이터 검증 불가. 알람 스코프 값 형식(A-1)·nodeId 대응(A-2) 미확인 |

상세: [contracts/api-contract.md](./contracts/api-contract.md) · [api-ui-differences.md](./api-ui-differences.md)(DIFF-001~030, 확인 필요 Q-1~Q-11) · [research.md](./research.md) R-13~R-15.

### 범위 구분 (조사 목록 ≠ 구현 범위) — Phase 3 개정 (2026-09-15)

- **Phase 2 연동 완료**: 트리(전체 조회+내장 검색), 전체 자원·역할 화면, 노드 그룹(MDC) 개요, 개별 노드 개요, CPU/File system/GPU 카테고리·항목 개요 5화면, CPU 모니터링, 알람 탭(010 재사용), 수집 서비스 목록.
- **Phase 3 연동·설계(이번 갱신)**: 위 "화면 인벤토리 — Phase 3 구분" 표의 A(009 계열·서비스 위저드)·B 전부. 종전 "화면 정의 없어 확인 필요(Q-1~5·8·9)"는 **전부 해소** — Q-1·2는 Phase 2 결정 유지, Q-3→DESIGN-010, Q-4→DESIGN-011, Q-5→DESIGN-006·007, Q-8→DESIGN-008·009, Q-9→DESIGN-002·003·004·012.
- **API 미지원·구현 전·미제공**(2026-09-16 재검증 반영): vm GPU 8종(501), VM 하위 Disk 등(API 없음), 가상머신 계열 식별자 필드 부재(B-1 — 필드 제공 전제, DESIGN-001), ~~노드/VM 분리 상태 카운트(합산만 — DIFF-038)~~ **정정: 분리 endpoint 존재(DIFF-040·DESIGN-016)**, Infra·NodeGroup 알람 스코프(미정의 — DIFF-036).
- **범위 외(확대 금지)**: 로그/트레이스 서브탭·상세(Clarify Q-6 B, 별도 feature), 수집 서비스 로그/트레이스 조회 11종, GPU 사이드패널 5종 API(009 화면 골격만 유지, 501 아님이나 탐색 흐름 필수 아님 — 후속 검토).

### Mock 전용 요구사항 재검토 (실제 API 기준)

| Mock 요구 | 재검토 결과 |
|---|---|
| 클라이언트 검색·정렬·페이지네이션(노드 목록·CPU/FS/GPU 목록·알람) | 서버 `page/size/sort`(+노드 `status/searchField/keyword`)로 전환(DIFF-012·023). 트리 검색만 클라이언트 유지(DIFF-003) |
| 표시만 하는 기간 필터(모니터링 탭·Top5 드롭다운·모니터링 요약 드롭다운) | 전부 기능화 — `from/to/step`(DIFF-019) 또는 `interval`(DIFF-011·014) |
| 동작하지 않는 자동 갱신 | 주기 근거 없음 → 확정 전 `disabled`(DIFF-020, Q-7) |
| 준비 중 탭(가상머신·자원 사용 현황·로그) | API는 있으나 Figma 미정의(가상머신·자원 사용 현황) → 확인 필요 유지 / 로그 → "로그/트레이스" 별도 feature 권고(DIFF-016·018) |
| 변경 버튼(정책 생성·편집·복제·삭제, 알람 확인) | 010 재사용으로 실동작(DIFF-025·026) — FR-023·027 개정 |
| "미수집" 행 패딩(Top 5 5건 미만) | 서버가 미수집을 제외 → 부족분은 "-" 빈 행, "미수집"은 지표 null에만(DIFF-011) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 자원 트리 탐색과 컨텍스트 전환 (Priority: P1)

사용자는 좌측 트리에서 자원 계층을 펼치고 접으며 원하는 자원을 선택하고, 우측 영역에서 그 자원의 정보를 확인한다. 이것이 자원 탐색기의 뼈대이며 다른 모든 스토리의 진입점이다.

**Why this priority**: 트리 탐색 없이는 어떤 화면에도 도달할 수 없다 — 페이지의 핵심 골격.

**Independent Test**: mock 트리 fixture만으로 트리 렌더·펼침/접힘·선택 강조·우측 헤더 전환을 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** 자원 탐색기 페이지 진입, **When** 페이지가 로드되면, **Then** 좌측에 "자원" 트리 패널(검색창 포함)과 우측에 노드 그룹 개요 화면이 표시된다 (10:44119, 10:44082 — 초기 선택은 Assumptions 참조).
2. **Given** 트리, **When** 자식이 있는 노드의 화살표를 클릭하면, **Then** 하위 노드가 펼쳐지거나 접힌다 (10:44125 open / 10:44133 single 아이콘 상태).
3. **Given** 트리, **When** "노드 (배포영역: Openstack-GPU)" 그룹을 클릭하면, **Then** 해당 항목이 강조(파란색)되고 우측 헤더가 "노드 · 역할 A > Openstack-GPU"로, 탭이 [개요·알람]으로 바뀐다 (10:44082). **[Phase 2 개정]** 그룹 = 트리 `MDC` 노드, 라벨은 서버 `name`("(배포영역: …)" 병기 없음), 헤더 경로 = 조상 `name` 체인(예 "ADMIN > mdc-01"), 탭 [개요·알람](DIFF-002).
4. **Given** 트리, **When** 개별 노드(node 01)를 클릭하면, **Then** 우측이 개별 노드 개요 화면으로 바뀌고 탭이 [개요·가상머신·자원 사용 현황·알람·로그]로 바뀐다 (10:44796).
5. **Given** 트리, **When** node 01 하위의 CPU / File system / GPU 또는 그 하위 개별 항목(/data, GPU 01)을 클릭하면, **Then** 각 카테고리·항목 화면으로 전환되고 헤더에 "{대상} · 역할 A > Openstack-GPU > node 01 (노드)" 경로가 표시된다 (10:44963, 10:45214, 10:45849, 10:45444, 10:45695).
6. **Given** 트리 검색창, **When** 검색어를 입력하면, **Then** 이름에 검색어가 포함된 트리 항목만 남도록 트리가 필터링된다 (10:44122 — 결과 표현은 Figma 미정의, Assumptions 참조).

---

### User Story 2 - 노드 그룹 개요 조회 (Priority: P1)

사용자는 노드 그룹을 선택해 전체 노드의 상태 분포(카드), 사용률 상위 노드(Top 5), 노드 목록을 한 화면에서 파악하고 목록을 필터·검색·정렬한다.

**Why this priority**: Figma 기본 화면이자 가장 정보 밀도가 높은 핵심 화면.

**Independent Test**: 노드 fixture로 카드 집계·Top 5·목록 필터/검색/정렬/페이지네이션을 독립 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** 노드 그룹 개요 탭, **Then** 상태 카드 4종(노드 수 48 / Running 28 초록 / Stop 16 회색 / Error 4 빨강)이 표시된다 (10:44171).
2. **Given** "노드 Top 5" 섹션, **Then** 지표 탭 3종(CPU utilization 활성 / Memory utilization / File system utilization)과 리스트형 항목(이름 + 상태 칩 + 대표 지표 92% + 보조 지표 "Memory: 88% | File system: 75%")이 표시된다 (10:44176~44189).
3. **Given** Top 5, **When** 지표 탭을 전환하면, **Then** 선택 지표 기준으로 Top 5 목록이 갱신된다.
4. **Given** 특정 지표 탭에서 수집된 노드가 5개 미만인 fixture(예: File system utilization 탭은 2개만 수집), **When** 그 지표 탭으로 전환하면, **Then** 부족한 행은 "미수집" 상태 행으로 표시된다 (10:44565 — 지표별 수집 차등으로 두 상태 모두 재현). **[Phase 2 개정]** 지표 탭 전환 = `metric` 재조회. 서버가 5건 미만을 반환하면 부족한 행은 **"-" 빈 행**(미수집 아님), "미수집"은 개별 지표 `null`에만(DIFF-011).
5. **Given** "노드 목록" 섹션, **Then** 상태 필터 Select(라벨 "상태") + 검색 컬럼 Select + 검색창과 7컬럼 테이블(이름=파란 링크, 별칭, 상태=칩, IP 주소, CPU/Memory/File system utilization=게이지+백분율)이 표시된다 (10:44193, 10:44201, 10:44212).
6. **Given** 노드 목록, **When** 상태 필터·컬럼 검색을 적용하면, **Then** 두 조건의 AND로 행이 필터링되고, 결과가 없으면 빈 상태 문구가 표시된다.
7. **Given** 노드 목록, **When** 이름 링크를 클릭하면, **Then** 해당 노드가 트리에서 선택되고 개별 노드 개요 화면(US3)으로 전환된다 (10:44213 링크 시각 + 10:44796 정합).
8. **Given** 노드 목록 하단, **Then** 페이지 크기 선택·전체 건수·페이지 이동이 표시된다 (10:44312).

---

### User Story 3 - 개별 노드 개요 조회 (Priority: P2)

사용자는 특정 노드를 선택해 주요 지표 카드, 모니터링 요약 그래프, 노드 기본 정보를 확인한다. (10:44796)

**Why this priority**: 목록 다음의 자연스러운 드릴다운이지만 US1·US2 없이 진입할 수 없다.

**Independent Test**: node 01 fixture로 카드 6종 + 그래프 6종 + KeyValue 정보를 독립 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** node 01 개요 탭, **Then** "주요 지표" 제목과 우측 "최근 업데이트: {일시}" 텍스트, 지표 카드 6종(CPU Utilization 92% / Memory Utilization 65% "Free: 120 GB / Total: 500 GB" / File System Utilization 65% / Network Traffic 수신 85·송신 45 GB / GPU Utilization 85% / VRAM Utilization 58%)이 표시된다.
2. **Given** "모니터링 요약" 섹션, **Then** 우측 드롭다운과 시계열 그래프 카드 6종(CPU·Memory·File System·Network Traffic·GPU·VRAM, 시간 x축)이 표시된다.
3. **Given** "노드 정보" 섹션, **Then** 이름·ID·IP·가동일수·유형·가상서버 수·CPU 할당·Memory 할당·스토리지의 Key-Value 표가 표시된다.
4. **Given** 탭 행, **Then** [개요·가상머신·자원 사용 현황·알람·로그] 5개 탭이 표시되고 개요가 활성이다 (개요 외 탭 내용은 Figma 미정의 — FR-024).

---

### User Story 4 - 메트릭 카테고리·개별 항목 개요 조회 (Priority: P2)

사용자는 노드 하위의 CPU / File system / GPU 카테고리와 개별 항목(/data, GPU 01)을 선택해 각 대상의 요약 카드, 목록 또는 상세 정보를 확인한다. 다섯 화면은 같은 패턴(카드 + 목록/정보)이므로 하나의 스토리로 통합한다.

**Why this priority**: 상세 드릴다운 — 핵심 흐름(US1·US2) 이후의 탐색 단계.

**Independent Test**: 카테고리별 fixture로 각 화면을 개별 렌더 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** CPU 카테고리 개요 (10:44963), **Then** 카드 4종(CPU Used 92% / CPU I/O Wait / CPU System / CPU Steal)과 "CPU 목록" 테이블(CPU ID·소켓·벤더·모델·코어 수·스레드 수·기본 클럭·수집 상태·마지막 수집) + 페이지네이션이 표시되고, 탭은 [개요·모니터링]이다.
2. **Given** File system 카테고리 개요 (10:45214), **Then** 카드 8종(Total Mounts 2 / Near Full Count 1 / Max Used (%) 95% / Max Used (GB) — Max 계열 카드에 대상 경로 "/data" 병기 / Total Size / Total Used / Total Free / Max Inode Usage)과 "File system 목록" 테이블(마운트 경로=파란 링크·타입·Total (GB)·Used (%)·Used (GB)·Free (GB)·Inode (%)) + 페이지네이션이 표시된다.
3. **Given** File system 목록, **When** 마운트 경로 링크를 클릭하면, **Then** 해당 개별 File system 화면으로 전환된다 (10:45849 정합).
4. **Given** 개별 File system(/data) 개요 (10:45849), **Then** 카드 6종(Total / Used (%) / Used (GB) / Free / Growth(24시간 증감) "+45 GB" / Inode Usage)과 "File system 정보" Key-Value(마운트 경로·종류 ext4·수집 상태="정상" 초록 칩·마지막 수집)가 표시된다.
5. **Given** GPU 카테고리 개요 (10:45444), **Then** 카드 4종(총 GPU 수 2 / VRAM Utilization 53% "252.5 / 480 GB" / GPU Power Usage 1363 W "Peak: 298 W" / 최대 GPU Temperature 75 ℃), "상태 요약" 섹션(요약 문구 "일부 이상 감지 — 1개 GPU에서 이상 징후가 감지되었습니다." + 상태 카드 4종: 수집 상태·ECC DBE Errors·PCIe Replay Counter·Clocks Event Reasons, 이상 카드는 노랑 강조), "GPU 목록" 테이블(GPU·모델·GPU Util(현재/평균)·VRAM Util(현재/평균)·VRAM(사용/전체)·온도·전력·최근 알람 수) + 페이지네이션이 표시된다.
6. **Given** 개별 GPU(GPU 01) 개요 (10:45695), **Then** 카드 6종(GPU Utilization 72% / VRAM Utilization 68% / VRAM Used/Total 54.4·80 GB / GPU Power Usage 150 W / GPU Temperature 50 ℃ / Fan Speed 50%), "상태 요약"(빨강 "이상 감지 — 다수의 GPU에서 이상 징후가 감지되었습니다." + 이상 카드 빨강 강조), GPU 정보 Key-Value(GPU 모델·GPU UUID·PCI Bus ID·CUDA 버전·NVIDIA 드라이버 버전·NVML 버전·VBIOS 버전·P-State·수집 상태·마지막 수집)가 표시된다.

---

### User Story 5 - 모니터링 탭 시계열 차트 조회 (Priority: P2)

사용자는 메트릭 카테고리의 모니터링 탭에서 기간 필터와 함께 시계열 차트 그리드를 보고, 각 차트 카드의 메뉴를 연다. (10:45975 — CPU 모니터링만 Figma 정의)

**Why this priority**: 상세 탐색 보조 기능. 개요 탭이 우선.

**Independent Test**: 시계열 fixture로 차트 9종 렌더 + 카드 메뉴 열림을 독립 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** CPU 모니터링 탭, **Then** 기간 Select + 날짜·시각 범위 입력(`YYYY-MM-DD hh:mm ~ YYYY-MM-DD hh:mm`), 우측 "자동 갱신" 토글(ON 상태 시각)과 새로고침 아이콘, 시계열 차트 카드 9종(CPU Used·Idle·User·System·I/O Wait·Nice·IRQ·Soft IRQ·Steal)이 표시된다.
2. **Given** 차트 카드, **When** 우상단 ⋮ 버튼을 클릭하면, **Then** "이 메트릭으로 알람 정책 생성"·"차트 확대 보기" 두 항목의 메뉴가 열린다 (10:45975 — 이 캔버스에서 유일하게 클릭 인터랙션이 명시된 지점). 항목 클릭의 결과 화면은 Figma 미정의로 메뉴 표시까지만 구현한다 (FR-025).

---

### User Story 6 - 알람 발생 이력 조회 (Priority: P2)

사용자는 노드 그룹의 알람 탭에서 발생 이력을 필터·검색해 알람 수준과 확인 상태를 파악한다. (10:46097)

**Why this priority**: 관측 업무의 보조 흐름 — 자원 탐색이 우선.

**Independent Test**: 알람 이력 fixture로 필터·칩 3색·확인 버튼 2종 표시를 독립 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** 노드 그룹에서 알람 탭 선택, **Then** 서브탭 [발생 이력(기본 활성)·정책]이 표시된다.
2. **Given** 발생 이력, **Then** 필터 행(알람 레벨 Select·기간 Select·`YYYY-MM-DD ~ YYYY-MM-DD` 범위 입력·검색 컬럼 Select·검색창, 우측 아이콘 2개)과 8컬럼 테이블(발생 일시·알람 레벨=칩·대상 자원=파란 링크·기준 "CPU used > 80%"·관측값 "92 %"·정책명=파란 링크·알람 전송 이력=파란 링크 숫자·알람 확인=버튼) + 페이지네이션이 표시된다.
3. **Given** 이력 행, **Then** 알람 레벨은 심각(빨강)/주의(노랑)/정보(초록) 칩으로, 알람 확인은 "미확인" 또는 "확인 완료" 버튼으로 표시된다.
4. **Given** 필터 행, **When** 레벨·검색 조건을 적용하면, **Then** 행이 AND 조건으로 필터링된다 (기간·날짜 범위는 표시만 — FR-026). **[Phase 2 개정]** 010 패널 재사용 — 레벨·검색·기간 전부 서버 필터, 스코프(`areaId`/`resourceId`)는 숨김 고정(DIFF-017).

---

### User Story 7 - 알람 정책 목록과 대상 자원 확인 (Priority: P3)

사용자는 정책 서브탭에서 정책 목록을 확인하고 행을 선택하며, 정책의 대상 자원 목록 모달을 연다. (10:46335, 10:46565)

**Why this priority**: 정책 관리의 실제 동작(생성·편집 등)은 Figma 미정의 — 표시 UI 위주의 보조 기능.

**Independent Test**: 정책 fixture로 체크 선택·버튼 노출·모달 열림/닫힘을 독립 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** 정책 서브탭, **Then** 작업 버튼 4종(생성=primary·편집·복제·삭제) + 검색 컬럼 Select·검색창 + 새로고침 아이콘, 체크박스 테이블(정책명=파란 링크·대상 자원 수=파란 링크 숫자·기준·알람 레벨=칩·생성자·생성 일시) + 페이지네이션이 표시된다.
2. **Given** 정책 행, **When** 대상 자원 수 링크를 클릭하면, **Then** "알람 정책 대상 자원" 모달이 열린다 — 검색 Select+검색창, 3컬럼 테이블(이름·별칭·ID, 정렬 아이콘), 취소·확인 버튼, 우상단 닫기 (10:46565. 진입 경로는 Q1 확정 참조).
3. **Given** 모달, **When** 취소·확인·X 중 하나를 클릭하면, **Then** 모달이 닫힌다 (확인의 부수 효과 없음 — 조회 모달).
4. **Given** 정책 테이블, **When** 행 체크를 선택하면, **Then** 선택 상태가 표시된다 (편집·복제·삭제 버튼의 활성 조건과 클릭 결과 UI는 Figma 미정의 — FR-027).

---

### User Story 8 - 역할 요약 조회 (Priority: P3)

사용자는 트리에서 역할(예: "관리자")을 선택해 역할 범위의 집계 카드와 배포영역 목록을 확인한다. (10:44313)

**Why this priority**: 예외적 진입 지점이며 화면 일부(상태 차트)가 Figma에서 미정의(hidden).

**Independent Test**: 역할 fixture로 카드 8종 + 목록 렌더를 독립 검증할 수 있다. **[Phase 2]** 검증은 quickstart §B(실서버·`fetch` 대체 응답).

**Acceptance Scenarios**:

1. **Given** 트리에서 역할 선택, **Then** 우측 헤더에 역할 이름이 표시되고(탭 없음), 카드 8종(멤버 수·배포영역 수·노드 수·가상머신 수·Running·Pending(보라)·Stop·Error)이 표시된다.
2. **Given** "배포영역" 섹션, **Then** 노드 목록(US2-5)과 동일한 필터·7컬럼 테이블이 표시된다.
3. **Given** "노드 상태"·"가상머신 상태" 카드 2종, **Then** 제목 있는 빈 카드로 표시된다 (내부 차트가 Figma에서 hidden — 내용 미정의, FR-028).

---

### Edge Cases

- 트리 검색 결과가 0건이면? → 트리 목록이 비고, 별도 빈 상태 문구는 Figma 미정의 — 빈 목록으로 표시한다.
- 목록 필터·검색 결과가 0건이면? → 테이블 빈 상태 문구를 표시한다(기존 목록 화면 패턴 준용 — Figma 미정의).
- Top 5 대상이 5개 미만이면? → 남는 행을 "미수집" 행으로 채운다 (10:44565). **[Phase 2 개정]** "-" 빈 행(DIFF-011).
- 트리에서 화면이 정의되지 않은 노드(가상머신 그룹, vm 01과 그 하위, Memory·Network 카테고리, 전체 자원 루트)를 선택하면? → Q2 확정 참조.
- GPU 상태 요약의 정상/일부 이상/이상 3단계는? → fixture 분기로 세 상태 모두 재현 가능해야 한다 (10:45444 노랑, 10:45695 빨강, 정상 문구는 카드 내 "정상" 칩). **[Phase 2 개정]** 단계 = 서버 `anomalyLevel`, 문구 = `anomalyMessage`; fixture 재현 요구 폐기(DIFF-022).
- 새로고침(브라우저) 후 트리 선택 상태는? → 상태 유지는 Figma 근거가 없으므로 초기 상태로 되돌아간다 (Assumptions).

## Requirements *(mandatory)*

### Functional Requirements

**공통 레이아웃·라우팅**

- **FR-001**: 자원 탐색기 페이지는 기존 공통 레이아웃(Header·LNB·breadcrumb `CMP > 관측 > 자원 탐색기`·페이지 타이틀 "자원 탐색기")의 콘텐츠 영역에 표시되어야 한다. menuTree 리프 `/observability/resource-explorer`("자원 탐색기")를 라우트로 연결한다.
- **FR-002**: 콘텐츠 영역은 좌측 자원 트리 패널과 우측 컨텍스트 영역의 2단 구성이어야 한다 (10:44083).

**자원 트리 (US1)**

- **FR-003**: 트리 패널은 타이틀 "자원"(아이콘 포함), 검색창, 계층 트리로 구성되어야 한다 (10:44119).
- **FR-004**: 트리는 계층(역할 > 자원 유형 그룹 > 개별 자원 > 메트릭 카테고리 > 개별 항목)을 들여쓰기·유형별 아이콘·펼침/접힘 화살표로 표현해야 한다. 자원 유형 그룹 라벨에는 "(배포영역: {이름})"을 병기한다. **[Phase 2 개정]** 계층은 `GET /monitoring/resource-explorer/tree` 응답을 그대로 렌더한다(ROLE > PHYSICAL_ROOT > MDC > PHYSICAL_HOST > 카테고리 / ROLE > VM_ROOT > NAMESPACE > INFRA > NODE_GROUP > VIRTUAL_MACHINE > 카테고리). 라벨은 `name`, "(배포영역: …)" 병기는 제거하고 `type`→아이콘 매핑표를 둔다(DIFF-002).
- **FR-005**: 트리 항목 클릭 시 해당 항목이 강조(파란색 텍스트)되고 우측 컨텍스트가 그 대상의 화면으로 전환되어야 한다. 강조는 단일 선택이다.
- **FR-006**: 트리 검색창 입력 시 이름에 검색어를 포함하는 항목 기준으로 트리가 클라이언트에서 필터링되어야 한다. **[Phase 2 개정]** 유지 — 전체 트리 1회 조회 후 innogrid Tree 내장 검색. `tree/search`·lazy API는 미사용(DIFF-003).
- **FR-007**: 펼침/접힘은 선택과 독립적으로 동작해야 한다(펼침이 선택을 바꾸지 않는다).

**우측 컨텍스트 공통 (US1)**

- **FR-008**: 우측 상단 헤더는 `{선택 대상 이름}` + 보조 경로(`역할 A > Openstack-GPU` 형식, 개별 자원 이하 선택 시 `... > node 01 (노드)`)를 표시해야 한다 (10:44160). **[Phase 2 개정]** 보조 경로 = 트리 조상 `name` 체인(루트 제외). 배포영역 항이 없어 `역할 > MDC` / `역할 > 가상머신 > Namespace > Infra > NodeGroup` 형태가 된다(DIFF-002).
- **FR-009**: 선택 대상 유형별 탭 구성 — 노드 그룹: [개요·알람] / 개별 노드: [개요·가상머신·자원 사용 현황·알람·로그] / 메트릭 카테고리·개별 항목: [개요·모니터링] / 역할: 탭 없음.

**노드 그룹 개요 (US2)**

- **FR-010**: 상태 카드 4종(노드 수·Running·Stop·Error)을 상태별 점 색상(초록·회색·빨강)과 함께 표시해야 한다 (10:44171). 카드 수치는 노드 fixture에서 집계해 파생한다(Figma의 48/28/16/4는 예시 값). **[Phase 2 개정]** 값은 `GET …/mdc/summary`(totalCount·running·pending·stop·error). **Pending 카드 추가(5장, 보라)** — 클라이언트 집계 없음(DIFF-010).
- **FR-011**: "노드 Top 5" 섹션은 지표 전환 탭 3종(CPU/Memory/File system utilization)과 우측 드롭다운, 리스트형 Top 5(이름·상태 칩·대표 지표 %·보조 지표 2종)를 표시해야 한다. 대상이 5건 미만이면 "미수집" 행으로 채운다 (10:44189, 10:44565). **[Phase 2 개정]** `GET …/mdc/top?metric&interval&limit=5`. 우측 드롭다운 = 기간 `interval` 6종(기본 LAST_10M). 지표 탭·기간 변경 시 재조회. 5건 미만 → **"-" 빈 행**(미수집 아님), "미수집"은 개별 지표 null에만(DIFF-011).
- **FR-012**: "노드 목록" 섹션은 상태 필터 Select + 검색 컬럼 Select + 검색창, 7컬럼 테이블(이름 링크·별칭·상태 칩·IP 주소·utilization 게이지 3종), 페이지네이션으로 구성되어야 한다 (10:44193~44312). **[Phase 2 개정]** `GET …/mdc/nodes` 서버 `status`·`searchField(NAME|ALIAS|IP)`·`keyword`·`page/size/sort`. 검색 컬럼 옵션 = 이름·별칭·IP. IP = `ipAddresses` join(DIFF-012).
- **FR-013**: 노드 목록의 필터·검색은 클라이언트에서 AND 조건으로 완결되어야 하며, 이름 링크 클릭 시 해당 노드 선택 상태(US3 화면)로 전환되어야 한다. **[Phase 2 개정]** 필터·검색·정렬·페이지는 **서버** 처리(클라이언트 사전 필터링 삭제). 이름 링크 → 트리 PHYSICAL_HOST 선택(`nodeId` 대응 A-2)(DIFF-012).
- **FR-014**: utilization 셀은 게이지 바 + 백분율(및 "14 / 254" 형식 보조 수치 — Memory/File system 컬럼)을 표시해야 한다 (10:44212). **[Phase 2 개정]** 응답에 사용/전체가 없어 **% + 바만** 표시, null → "-"(DIFF-012).

**개별 노드 개요 (US3)**

- **FR-015**: 주요 지표 카드 6종과 "최근 업데이트" 일시를 표시해야 한다 (10:44796). **[Phase 2 개정]** `GET …/node/{nodeId}/summary`. Network는 `bytes/sec` → 자동 단위 변환(표시 계층), CPU 코어 수·GPU 개수·VRAM Free/Total 캡션 추가(DIFF-013).
- **FR-016**: "모니터링 요약"은 시계열 그래프 카드 6종을 2열 그리드로 표시해야 한다. 상단 드롭다운은 표시만 한다(옵션 미정의 — Assumptions). **[Phase 2 개정]** `GET …/node/{nodeId}/metrics/trend?interval`(metric 생략 → 6종 1회). 드롭다운 = `interval` 6종 **기능화**. NETWORK 2계열(DIFF-014).
- **FR-017**: "노드 정보"는 9개 항목의 Key-Value 표로 표시해야 한다. **[Phase 2 개정]** `GET …/node/{nodeId}/info`. 우측 배지 = `provider`·`platformType` 원값(DIFF-015).

**메트릭 카테고리·개별 항목 (US4)**

- **FR-018**: CPU/File system/GPU 카테고리와 개별 File system/GPU 화면은 US4 수락 시나리오에 명시된 카드·목록·정보 구성을 각각 표시해야 한다 (10:44963, 10:45214, 10:45849, 10:45444, 10:45695). **[Phase 2 개정]** 각각 `cpu/summary`+`cpu/devices` · `file-system/summary`+`mounts` · `file-system/mount/summary`+`mount/info`(mountPath) · `gpu/summary`+`gpu/health`+`gpu/devices` · `gpu/devices/{gpuId}/summary`+`/health`+`/info`. 목록은 서버 정렬·페이지(DIFF-023·024).
- **FR-019**: GPU 계열 화면의 "상태 요약"은 요약 문구(정상/일부 이상=노랑/이상=빨강)와 상태 카드 4종(이상 카드 강조 배경)을 표시해야 하며, fixture로 세 상태를 재현할 수 있어야 한다. **[Phase 2 개정]** `anomalyLevel(NORMAL|WARNING|CRITICAL)`·`anomalyMessage`(서버 문구)·카드 `HealthCard{level,count}`. "중지" 상태는 계약에 없음. fixture 재현 요구는 폐기(DIFF-022).
- **FR-020**: File system 목록의 마운트 경로 링크 클릭 시 해당 개별 File system 화면으로 전환되어야 한다.

**모니터링 탭 (US5)**

- **FR-021**: 모니터링 탭은 기간 필터(Select + 날짜·시각 범위 입력), "자동 갱신" 토글, 새로고침 아이콘, 시계열 차트 그리드(3열)를 표시해야 한다 (10:45975). 자동 갱신은 시각 표시만 하며 실제 주기 갱신은 하지 않는다(실시간 갱신 제외 범위). **[Phase 2 개정]** 기간 필터 **기능화**(`from/to/step`), 차트 = `cpu/metrics/trend` metric enum 6종(READINESS 제외), 1 metric = 1 요청. 새로고침 = 활성 차트 재조회. 자동 갱신 = **60초** 페이지 타이머(기본 켜짐, hidden tick 생략, 대상·탭 변경 시 재시작)(Clarify 2026-09-15, DIFF-019·020).
- **FR-022**: 각 차트 카드의 ⋮ 버튼 클릭 시 "이 메트릭으로 알람 정책 생성"·"차트 확대 보기" 메뉴가 열려야 한다.

**알람 탭 (US6·US7)**

- **FR-023**: 발생 이력·정책 서브탭, 각 테이블·필터·버튼·칩·링크·페이지네이션을 US6·US7 수락 시나리오 구성대로 표시해야 한다 (10:46097, 10:46335). 알람 확인 버튼("미확인"/"확인 완료")은 데이터 상태에 따른 표시만 하며 클릭해도 상태를 변경하지 않는다(서버 변경 동작 — UI 표시 범위까지). **[Phase 2 개정]** 알람 탭은 **010 `AlarmHistoryPanel`·`AlarmPolicyPanel` 재사용**(스코프: 노드 그룹 `areaId=mdcId`, 개별 노드 `resourceType=node&resourceId`). 확인 버튼은 010 `AlarmAckModal`로 실동작. 008 자체 알람 컴포넌트 4개 삭제. 선행: 010 파라미터 갱신(DIFF-017·025·026).

**미정의 영역 처리**

- **FR-024**: 개별 노드의 [가상머신·자원 사용 현황·알람·로그] 탭은 탭으로 표시하되, 선택 시 콘텐츠는 준비 중 빈 상태를 표시한다 (Q2 확정). **[Phase 2 개정]** 알람 탭은 010 재사용으로 활성. 가상머신·자원 사용 현황은 API(`node/{id}/vms`·`/usage`) 있으나 Figma 미정의 → 빈 상태 유지(Q-5). "로그" 탭은 Figma 10:47347대로 **"로그/트레이스"**로 바꾸고 **수집 서비스 목록(조회)만 연동**(FR-039) — 추가·편집·삭제·위저드·서브탭·상세는 별도 feature(Clarify 2026-09-15, DIFF-016·018). **[Phase 3 개정]** 가상머신 탭 = `node/{id}/vms` 서버 목록(DESIGN-006), 자원 사용 현황 탭 = `node/{id}/usage` 기간 Select + 일자별 표(DESIGN-007). 로그/트레이스 탭에 서비스 추가·편집·삭제를 연결한다(FR-039 개정, DESIGN-013).
- **FR-025**: 차트 카드 메뉴 항목 클릭은 메뉴를 닫는 것 외의 동작을 하지 않는다(결과 화면 Figma 미정의).
- **FR-026**: 발생 이력의 기간 Select·날짜 범위 입력은 표시만 한다(연동 조건 미정의). 대상 자원·정책명·전송 이력 링크는 링크 시각만 재현하고 이동하지 않는다(목적지 미정의). **[Phase 2 개정]** 010 재사용으로 기간(`from/to`)·링크(전송 이력 모달 등) 전부 010 동작을 따른다(DIFF-017).
- **FR-027**: 정책 서브탭의 생성·편집·복제·삭제 버튼은 표시만 한다(결과 UI Figma 미정의). 행 체크 선택 상태는 동작해야 한다. **[Phase 2 개정]** 010 `AlarmPolicyPanel` 재사용으로 생성·편집·복제·삭제 실동작(010 라우트·다이얼로그)(DIFF-025).
- **FR-028**: 역할 화면의 "노드 상태"·"가상머신 상태" 카드는 헤더만 있는 빈 카드로 표시한다(내부 차트 Figma hidden). **[Phase 2 개정]** API(`role/{roleName}/node-status`·`vm-status`) 존재 — 디자인 확정(Q-3) 전 빈 카드 유지(DIFF-009).
- **FR-029**: 트리에서 화면 미정의 노드(가상머신 그룹, vm 01과 그 하위 카테고리, 노드의 Memory·Network 카테고리, 전체 자원 루트) 선택 시 우측에 준비 중 빈 상태를 표시한다 (Q2 확정). **[Phase 2 개정]** "전체 자원" 루트는 `root/*` API로 **역할 화면 레이아웃을 재사용해 표시**(DIFF-006). 가상머신 계열은 009 화면. Namespace/Infra/미분류/PHYSICAL_ROOT/VM_ROOT·Memory/Network 카테고리는 API 있음·Figma 미정의 → 빈 상태 유지(Q-8·Q-9, DIFF-021·027). **[Phase 3 개정]** Namespace·Infra·NodeGroup·미분류·VM·VM CPU/Memory/Network는 DESIGN-002~005로 연동, Memory/Network 카테고리는 모니터링 탭(DESIGN-008), PHYSICAL_ROOT/VM_ROOT는 자원 영역 목록(DESIGN-012). 빈 상태는 **API가 없는 type**(VM Disk·Process 등, HW_*)에만 남는다.

**데이터**

- **FR-030**: 모든 화면 데이터는 타입 안전한 표시용 ViewModel fixture로 제공해야 하며, 가짜 네트워크 요청·지연·저장 성공 메시지를 만들지 않는다. 트리·노드 목록·Top 5·상태 카드는 같은 노드 fixture 집합을 공유해 화면 간 정합을 유지한다(목록의 모든 이름 링크가 트리에서 선택 가능한 노드를 가리켜야 한다). **[Phase 2 개정]** fixture 공급 계층 삭제 → `features/resource-explorer/api/*`(DTO·mapper·query key) + TanStack Query. API 실패 시 fixture fallback 없음. 화면 간 정합은 서버 id(트리 `resourceId` ↔ 목록 `nodeId`, A-2 실측)로 유지(DIFF-001).

#### API 연동 (Phase 2 신규)

- **FR-031**: 트리는 진입 시 `GET /monitoring/resource-explorer/tree` 1회로 채우고, 선택 노드의 `type`·`id`·`resourceId`·`roleName`·`mdcId`·조상 체인으로 우측 화면과 요청 파라미터(roleName·mdcId·nsId·infraId·nodeGroupId·nodeId·mountPath·gpuId)를 결정한다. 트리 노드 `type`이 화면 매핑에 없으면 헤더 + 준비 중 빈 상태.
- **FR-032**: 목록(노드·CPU·FS·GPU·역할·자원 영역)은 서버 `page/size/sort`를 사용하고, 노드 목록은 서버 `status/searchField/keyword`를 사용한다. 클라이언트 재필터링·재정렬을 하지 않는다.
- **FR-033**: 기간은 두 계열을 구분한다 — 하위 자원 차트는 프리셋/직접 지정 → `from/to`(ISO, UTC `Z`) + 기간별 `step`; 요약·Top 5·모니터링 요약은 `interval` enum. 새로고침은 같은 조건으로 활성 쿼리를 재조회한다.
- **FR-034**: 서버 DTO → 화면 모델 mapper를 두고 null·누락은 "-"로 표시하며 기본값·추정값·합산값을 만들지 않는다. 단위 변환(B/s→KB/s·MB/s, GHz, GB 소수 1자리, ISO→`YYYY-MM-DD HH:mm:ss`, Unix 초→HH:mm)은 표시 계층 1곳에서만 한다.
- **FR-035**: 위젯(카드 행·Top 5·목록·차트·정보 표) 단위로 로딩(Skeleton)/조회 결과 없음/오류(문구+다시 시도)/갱신 실패(이전 값 유지 + 오래됨 배지)를 구분한다. 조회 성공·실패 토스트를 쓰지 않는다. 401·403은 공통 client 결과만 표시한다. 501(구현 전)은 "구현 전" 오류 문구로 표시한다.
- **FR-036**: 알람 탭은 010 컴포넌트를 스코프 prop으로 재사용하며 008이 알람 API를 직접 호출하지 않는다. 변경 요청(확인·정책 액션)은 010 mutation + 공통 토스트 경로만 사용한다.
- **FR-037**: 계약이 지원하지 않는 항목(vm GPU 501, GPU "중지" 상태, 트리 상태 표현, 사용/전체 보조 수치, "배포영역" 병기)은 동작하는 것처럼 보이는 Mock으로 남기지 않는다 — 제거·미표시·오류 표시 중 하나로 처리하고 차이 대응표에 근거를 남긴다.
- **FR-039**: 개별 노드 "로그/트레이스" 탭은 `GET …/node/{nodeId}/services`(서버 `keyword/page/size/sort`) 목록만 표시한다 — 컬럼 서비스명·상태(`status`)·포트·PID·설명(Figma 10:47480 수집 서비스 섹션). 서비스명 링크·추가·편집·삭제 버튼·로그/트레이스 서브탭은 이번 범위 밖으로 렌더하지 않는다(가짜 동작 금지). `status`(수집 상태)와 `logStatus`(RECENT_LOGS 등)는 서버 원값 기반으로 구분 표시한다. **[Phase 3 개정]** 서비스 추가·편집·삭제 버튼을 Figma 10:47480대로 렌더하고 실동작한다(DESIGN-013): 추가/편집 = 별도 라우트 위저드 3단계(`discovered`→`validate`→`POST`/`PUT`), 삭제 = AlertDialog 확인 후 `DELETE`. 저장 성공은 "설정 저장"으로만 표현하고 수집 시작·수집기 반영으로 표시하지 않는다(DIFF-034). 서비스명 링크·로그/트레이스 서브탭은 여전히 범위 외.
- **FR-040**: 선택 트리 노드 `id`와 활성 탭을 URL Search Params(`node`, `tab`)에 반영하고 진입 시 복원한다. URL의 `node`가 트리 응답에 없으면 "선택한 자원을 찾을 수 없습니다" 안내 후 루트로 대체하고 URL을 정리한다. 초기(파라미터 없음) 선택 = 루트 "전체 자원".
- **FR-041**: 자동 갱신은 60초 주기 페이지 타이머 1개로 현재 화면의 활성 조회를 재요청한다. 토글 OFF·탭 hidden·언마운트 시 중지, 선택 대상·탭 변경 시 재시작. 성공 토스트 없음.
- **FR-038**: ~~Q-1~5·8·9는 빈 상태·미표시 기본값으로 확정~~ **[Phase 3 폐기(2026-09-15 사용자 지시)]** 탐색 흐름에 필요한 기능은 API가 지원하면 Figma 정의가 없어도 기존 화면·프로젝트 패턴·innogrid UI를 참고해 설계·구현한다(설계 결정은 `RESOURCE-EXPLORER-UI-DESIGN-0NN`으로 기록). 단 endpoint 존재만으로 탐색기와 무관한 관리 기능을 추가하지 않고, 필드·식별자·enum·단위·집계·업무 규칙은 추측하지 않으며, 구현 전(501)·미제공 식별자는 미지원 상태로 안내한다.

- **FR-042 [Phase 3]**: 가상머신 계열 선택 문맥은 트리 필드 `nsId`(NAMESPACE)·`infraId`(INFRA)·`nodeGroupId`(NODE_GROUP·UNCLASSIFIED)·VM `resourceId`에서만 식별자를 얻는다. 필드가 없으면 요청 없이 "식별자 미제공" 안내를 표시한다(DESIGN-001, 사용자 결정 2026-09-15). `name`·`resourceId` 문자열 파싱 금지 유지.
- **FR-043 [Phase 3]**: Namespace 화면은 `namespace/summary`(카드 6, `tumblebugUnavailable` → 이전 값 배지) + `namespace/infras` 서버 목록(이름 링크→INFRA, Tumblebug 상태 원문, VM 수, 상태 스택바)과 알람 탭(`areaId`)을 표시한다(DESIGN-002).
- **FR-044 [Phase 3]**: Infra 화면은 `infra/summary`(카드 7 + Tumblebug 상태 배지) + `infra/node-groups` 목록(미분류 행 → UNCLASSIFIED 트리 항목)을 표시한다. 알람 탭은 스코프 파라미터 미정의로 두지 않는다(DESIGN-003, DIFF-036).
- **FR-045 [Phase 3]**: NodeGroup·미분류 화면은 MDC 그룹 화면 골격(카드 5·VM Top 5·VM 서버 목록)으로 `node-group/*` API를 연동하며 009 표시용 fixture 화면을 대체한다(DESIGN-004). 미분류는 `nodeGroupId=@unclassified`.
- **FR-046 [Phase 3]**: VM 개요·모니터링·VM CPU/Memory/Network 모니터링은 `vm/*` API(interval 프리셋만, 직접 지정 없음)로 연동하고 VM 정보 표는 업무 요약 11항목 + CSP 자원 ID로 구성한다(DESIGN-005). `vm/cpu/summary`·`devices`는 스키마가 비어 사용하지 않는다(DIFF-037).
- **FR-047 [Phase 3]**: Memory·Network 카테고리와 FS 그룹·마운트·GPU 그룹·장치의 모니터링 탭은 CPU 모니터링과 같은 기간 규칙(`from/to/step`, 프리셋+직접 지정, 자동 갱신)으로 API별 metric 표를 사용해 카드별 독립 조회한다. 응답 metric이 표에 없으면 카드를 만들지 않는다(DESIGN-008·009, DIFF-033).
- **FR-048 [Phase 3]**: 전체 자원·역할 화면의 상태 카드는 summary의 4상태(노드+가상머신 합산)를 innogrid DonutChart 1장으로 표시하고 합산임을 제목에 명시한다. 분리 카운트를 목록 페이지로 계산하지 않는다(DESIGN-010, DIFF-038).
- **FR-049 [Phase 3]**: 트리 항목의 `monitoringStatus`(NOT_CONFIGURED·UNAVAILABLE·NO_DATA)는 아이콘 상태 점 + 툴팁으로, 선택 노드 헤더에는 Badge로 표시한다. COLLECTING·필드 없음은 표식 없음(DESIGN-011).
- **FR-050 [Phase 3]**: PHYSICAL_ROOT·VM_ROOT 선택 시 역할 자원 영역 목록(`role/{roleName}/areas`, 전체 kind)을 안내 문구와 함께 재표시한다. 서버 kind 필터가 없어 클라이언트 필터링을 하지 않는다(DESIGN-012).
- **FR-051 [Phase 3]**: 수집 서비스 변경은 서버 성공 응답 후에만 공통 토스트 1회 + 목록 invalidate를 수행하고, `validate` 성공을 저장 성공으로 표시하지 않으며, 요청 중 중복 제출을 차단한다. 삭제는 확인 다이얼로그를 거친다(DESIGN-013).
- **FR-052 [Phase 3]**: 검증 목적의 실서버 변경 호출(POST/PUT/DELETE)은 금지한다 — 변경 흐름은 `window.fetch` 대체 응답으로만 확인한다.

### Key Entities

- **ResourceTreeNode**: 트리 항목 — id, 이름, 유형(역할/자원 유형 그룹/개별 자원/메트릭 카테고리/개별 항목), 배포영역 이름(그룹만), 자식 목록. 유형이 트리 아이콘·클릭 시 우측 화면을 결정한다. **[Phase 2 개정]** 서버 `ResourceTreeNodeResponse{id,parentId,name,type(32종),resourceId,roleName,mdcId,provider,status,monitoringStatus,leaf,childCount,children}` — `type`이 화면·아이콘·요청 파라미터를 결정, 배포영역 없음(DIFF-002).
- **NodeSummary**: 노드 목록·Top 5 항목 — 이름, 별칭, 상태(Running/Stop/Error), IP 주소, CPU/Memory/File system utilization(백분율 + 보조 수치). **[Phase 2 개정]** `NodeListItemResponse`·`NodeTopResponse` — 상태 4종(Pending 추가), `ipAddresses[]`, 사용률 % 3종(null=미수집), Top은 `value`+`fileSystemFree/TotalGb`(DIFF-011·012·028).
- **NodeDetail**: 개별 노드 — 주요 지표 6종, 시계열 6종, 노드 정보 9필드, 최근 업데이트 일시.
- **CpuItem / FileSystemItem / GpuItem**: 각 카테고리 목록 행 — US4 수락 시나리오의 컬럼 집합.
- **FileSystemDetail / GpuDetail**: 개별 항목 — 카드 수치 + Key-Value 정보(수집 상태 포함).
- **GpuHealthSummary**: 상태 요약 — 단계(정상/일부 이상/이상), 요약 문구, 상태 카드 4종 값.
- **MetricSeries**: 모니터링 차트 1개 — 메트릭 이름, 시각·값 배열.
- **AlarmHistoryItem**: 발생 이력 행 — 발생 일시, 레벨(심각/주의/정보), 대상 자원(노드 fixture 참조), 기준, 관측값, 정책명, 전송 이력 수, 확인 상태(미확인/확인 완료). 노드 그룹 알람 탭에는 그룹 소속 노드의 알람만 표시한다. **[Phase 2 개정]** 008 자체 모델 삭제 — 010 모델 재사용, 스코프는 API `areaId`/`resourceType`/`resourceId`(DIFF-017).
- **AlarmPolicyItem**: 정책 행 — 정책명, 대상 자원 수, 기준, 레벨, 생성자, 생성 일시.
- **PolicyTargetResource**: 모달 행 — 이름, 별칭, ID.
- **RoleSummary**: 역할 화면 — 집계 카드 8종 값, 배포영역 노드 목록.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자가 트리에서 5단계 계층(역할→그룹→노드→카테고리→개별 항목)의 어느 수준을 선택해도 우측 화면이 해당 대상으로 즉시 전환된다 (Figma 13개 화면 중 정의된 9개 대상 화면 전부).
- **SC-002**: 노드 목록에서 상태 필터와 검색을 조합해 원하는 노드를 3번 이하의 조작으로 찾을 수 있다.
- **SC-003**: Figma에 정의된 13개 화면 상태와 1개 모달이 렌더 화면과 시각적으로 일치한다(레이아웃·카드 구성·컬럼 집합·칩 색상 기준).
- **SC-004**: 데이터 변경으로 오인될 표시(저장 성공 메시지, 알람 확인 상태 전환 등)가 화면에 존재하지 않는다. **[Phase 2 개정]** 의미 = "서버 성공 없이 성공으로 보이는 표시 없음". 알람 확인·정책 액션은 010 mutation 성공 후에만 상태가 바뀌고 공통 토스트 1회(DIFF-025·026).
- **SC-005**: 미정의 영역(FR-024~029) 선택 시에도 화면 오류 없이 빈 상태가 표시된다. **[Phase 2 개정]** 화면 매핑에 없는 트리 `type`(HW_* 등)·501 응답도 오류 없이 헤더 + 빈 상태/구현 전 문구로 표시된다(FR-031·035).

- **SC-006 [Phase 3]**: 인벤토리 B 화면 9종·A(009 계열·위저드) 선택·조작 시 요청 파라미터가 계약과 일치하고(quickstart §C), 식별자 미제공·501·API 없음 3가지 미지원 상태가 서로 다른 문구로 구분된다.

## Clarifications

### Session 2026-09-01

- Q1: "알람 정책 대상 자원" 모달(10:46565)의 진입 경로가 Figma에 연결되어 있지 않다 → A: 정책 테이블의 "대상 자원 수" 링크 클릭으로 연다(조회 모달, 확인·취소 모두 닫기만). [사전 분석 D-1의 합리적 해석 — 사용자 확인 대기 항목이었으나 spec 단계 기본값으로 채택, 변경 시 이 항목만 수정]
- Q2: 화면 미정의 대상(개별 노드의 4개 탭, 가상머신·Memory·Network·전체 자원 등 트리 노드) 처리 → A: 탭·트리 노드는 Figma 구조대로 표시하되 선택 시 준비 중 빈 상태를 표시한다. [트리·탭 구조 자체는 Figma 근거 존재, 콘텐츠만 미정의이므로]
- ~~Q3~~(2026-09-15 대체 — 초기 선택 = 루트 "전체 자원", FR-040): 초기 진입 시 기본 선택 → A: 노드 그룹("노드 (배포영역: Openstack-GPU)")을 기본 선택해 Figma 기본 화면(10:44082)과 동일한 첫 화면을 보여준다. [Figma 캔버스의 기준 화면이자 주석 라벨 "자원 탐색기 > 노드 전체"가 시작 상태임을 시사]
- Q: 좌측 트리와 우측 "노드 목록" 테이블이 같은 노드 fixture 집합을 공유해야 하는가? → A: 공유한다 — 트리에 노드 여러 개를 두고, 노드 목록·Top 5·상태 카드 집계를 같은 fixture에서 파생시킨다. Figma의 반복 예시 데이터(node 01 × 10행, 카드 48/28/16/4)는 예시 값으로 취급한다.
- Q: 트리 선택과 활성 탭을 URL에 반영해 새로고침·공유 시 복원해야 하는가? → A: 반영하지 않는다 — 선택·탭은 페이지 내부 상태이며 새로고침 시 초기 상태(노드 그룹 선택)로 복귀한다. URL 반영은 실제 자원 식별 체계가 확정되는 API 연동 시점에 재검토한다.
- Q: 알람 발생 이력·정책 fixture는 선택된 컨텍스트에 종속인가? → A: 종속이다 — 알람 fixture가 노드를 참조하며, 노드 그룹의 알람 탭에는 그 그룹 소속 노드의 알람만 표시한다.
- Q: Top 5 "미수집" 상태(10:44565)를 어떻게 재현하는가? → A: 지표별 수집 데이터 차등 — 일부 지표 탭(예: File system utilization)은 수집 노드를 2개만 두어 탭 전환만으로 완료 상태(10:44082)와 미수집 상태(10:44565)를 모두 확인할 수 있게 한다.

### Session 2026-09-15 (Phase 2 — OpenAPI 근거 AI 판단, 확인 대기 항목 병기)

- Q: 트리 계층이 Figma(역할 > 노드/가상머신(배포영역))와 API(역할 > 물리 루트 > MDC > 호스트 / 역할 > VM 루트 > Namespace > Infra > NodeGroup > VM)가 다르다 → A: **API 계층을 그대로 렌더**, "(배포영역: …)" 병기 제거(DIFF-002). Namespace/Infra/루트 화면은 미정의 → 빈 상태(Q-9).
- Q: 데이터 원천은? → A: 화면 단위 endpoint(트리 1 + 대상별 요약·목록·차트), fixture 삭제, fallback 없음(DIFF-001). 목록·필터·정렬·페이지는 서버(DIFF-012·023).
- Q: 초기 선택은? → A: MDC 존재를 전제할 수 없어 **"전체 자원" 루트**(root API)로 변경 제안 — Figma Q3(노드 그룹)과 다르므로 **확인 필요 Q-11**(DIFF-005·006).
- Q: 노드 그룹 카드에 Pending이 없는데 API는 있다 → A: Pending 카드 추가(5장, 역할 화면 보라 스타일)(DIFF-010).
- Q: Top 5 5건 미만은? → A: 서버가 미수집 대상을 제외하므로 **"-" 빈 행**(003 선례), "미수집"은 지표 null에만(DIFF-011). 우측 드롭다운 = interval.
- Q: 알람 탭은 자체 구현인가 010 재사용인가? → A: **010 재사용**(API에 자원 탐색기 스코프 파라미터가 명시됨). 010의 `roleId·deploymentId`가 계약과 다르므로 선행 갱신 필요 — **확인 필요 Q-10**(DIFF-017).
- Q: 노드 "로그" 탭은? → A: Figma 10:47347이 "로그/트레이스"(서비스 목록·위저드·상세 페이지·패널, API 16종·변경 4종)로 대폭 확장 — **범위 확대라 별도 feature 권고, 확인 필요 Q-6**. 이번엔 라벨 변경 + 빈 상태(DIFF-018).
- Q: 자동 갱신 주기는? → A: 근거 없음 → **확인 필요 Q-7**, 확정 전 토글 disabled(DIFF-020).
- Q: CPU 모니터링 차트 9종 ↔ API 7종(READINESS 노드 미지원) → A: API enum 6종으로 표시, 기간 필터 기능화(DIFF-019).
- Q: 역할 카드 "배포영역 수" ↔ `mdcCount`·`namespaceCount` → A: 합산 금지, 카드 2장 분리 — **확인 필요 Q-2**(DIFF-007). "배포영역" 섹션 → `role/{roleName}/areas` 자원 영역 목록(스택바)(DIFF-008).
- Q: 실서버 실측 범위는? → A: 트리·전체 자원·역할 GET 200 확인. 물리 노드 0건으로 노드 계열 미검증(api-contract §5).

### Session 2026-09-15 (Phase 2 /speckit-clarify — 사용자 확정 5건)

- Q: 노드 탭 "로그/트레이스"(Figma 10:47347, API 16종)를 008에 포함하는가? → A: **수집 서비스 목록 조회만 포함**(`GET …/node/{nodeId}/services` — 서비스명·상태·포트·PID·설명, 서버 검색·정렬·페이지). 서비스 추가·편집·삭제 버튼과 위저드·로그/트레이스 서브탭·상세 페이지·트레이스 패널은 **별도 feature**. (Q-6 해소, DIFF-018 개정)
- Q: 알람 탭 연동 방식은? → A: **010 파라미터 갱신(`roleName·areaId·resourceType·resourceId·searchField`) + `scope` prop 추가를 선행 태스크로 포함**하고 008은 010 패널을 재사용한다. 노드 그룹 = `areaId=mdcId`, 개별 노드 = `resourceType=node&resourceId`. (Q-10 해소, DIFF-017 확정)
- Q: 트리 선택·탭의 URL 복원과 초기 선택은? → A: **URL `?node={treeId}&tab={tab}`에 반영·복원**한다. URL의 node가 트리에 없으면(삭제·권한 없음) 안내 문구 후 루트로 대체. **초기 선택 = 루트 "전체 자원"**. (Q-11 해소, 2026-09-01 Clarifications "URL 미반영" 결정 대체, DIFF-005 확정)
- Q: 트리 조회 방식은? → A: **전체 `GET /tree` 1회 + innogrid Tree 내장 검색**(클라이언트). Lazy(`roots`/`children`)·서버 검색(`tree/search`)은 미사용 — 규모 문제 확인 시 재검토. URL 복원·이름 링크 이동 시 조상 펼침은 클라이언트에서 처리. (DIFF-003 확정)
- Q: 자동 갱신 주기는? → A: **60초**(003 선례). 기본 켜짐, 탭 비활성(hidden) 시 tick 생략, 선택 대상·탭 변경 시 타이머 재시작, 페이지 이탈 시 정리. 대상 = 현재 화면의 활성 조회(카드·Top5·목록·차트). (Q-7 해소, DIFF-020 개정)

**문서·계약으로 직접 확정(질문 없이)**: ① Figma에 없고 API만 있는 항목(노드 가상머신·자원 사용 현황 탭, FS/GPU/Memory/Network 모니터링, Namespace/Infra/PHYSICAL_ROOT/VM_ROOT/미분류 화면, 역할·전체 자원 상태 도넛, 트리 `monitoringStatus`)은 **자동 추가하지 않고 빈 상태·미표시 기본값을 확정**한다(Q-1·3·4·5·8·9 — 디자인 정의 시 재검토). 역할 카드 분리(Q-2)는 합산 금지 원칙에 따라 2장 분리를 채택한다 ② 식별자는 트리 응답 필드(`roleName`·`mdcId`·`resourceId`)만 사용하고 표시 이름·`id` 문자열을 파싱하지 않는다. VM 계열 API의 `nsId/infraId/nodeId`는 트리 필드에 없어 **백엔드 확인 B-1**(009 연동 시) ③ **Top-N**: 응답에 3지표가 있어도 순위는 요청 `metric` 기준이므로 한 지표 상위 5행을 재정렬해 다른 지표 Top-5를 만들 수 없다 → 지표 탭 전환 시 `metric`을 바꿔 **재조회**한다(설명 문구 "재조회 불필요" 미채택) ④ 기간 방식은 `from/to/step`(하위 자원 차트, 기본 오늘 00시~현재)과 `interval`(요약·Top·VM) 두 계열로 분리 ⑤ 노드 CPU(`CPU_USAGE…` 7종, READINESS 물리 미지원)와 VM CPU(`CPU_USED…` 9종 = Figma)는 대상별 enum 표로 분리 ⑥ VM GPU 6종은 501 → "구현 전" 오류 상태(가짜 데이터 금지) ⑦ 수집 서비스 `POST`는 "설정 원장 저장, 수집기 미반영"이며 실제 수집 상태는 `status·logStatus` 별도 필드 — 목록 화면은 두 값을 구분해 표시한다.

### Session 2026-09-15 (Phase 3 — 범위 조건 변경, 사용자 지시)

- Q: "Figma에 화면 정의가 없으면 준비 중·보류" 조건을 유지하는가? → A: **폐기**. 탐색 흐름에 필요한 기능은 API가 지원하면 Figma 없이도 기존 화면·프로젝트 패턴·innogrid UI를 참고해 AI가 설계·구현하고 근거를 `RESOURCE-EXPLORER-UI-DESIGN-0NN`으로 기록한다. 디자인 결정은 사용자에게 일일이 묻지 않는다.
- Q: 가상머신 계열 API의 `nsId/infraId/nodeGroupId/nodeId`를 어디서 얻는가(트리 응답에 필드 없음, `resourceId="TB:openstack/…"`·`name`만 제공)? → A: **필드 제공 전제** — 트리 응답에 해당 필드가 있을 때만 요청하고 없으면 "식별자 미제공" 안내. 백엔드에 필드 추가 요청(B-1). `name`·`resourceId` 파싱 금지 유지. [DESIGN-001, FR-042]
- 유지되는 사용자 결정: Q-6(로그/트레이스 서브탭·상세는 별도 feature, 수집 서비스 목록+**추가·편집·삭제**는 008), Q-7(60초), Q-10(010 scope 재사용), Q-11(URL 복원).

## Assumptions

- **초기 선택**: 첫 진입 시 노드 그룹을 선택 상태로 렌더한다(Clarifications Q3). 트리 선택·활성 탭은 URL에 반영하지 않으며 새로고침 시 초기 상태로 복귀한다(Clarifications 확정 — URL 반영은 API 연동 시 재검토). **[Phase 2 개정 — Clarify 2026-09-15 확정]** 초기 선택 = 루트 "전체 자원". 선택·탭은 URL `?node={treeId}&tab={tab}`에 반영·복원(FR-040) — 2026-09-01 "URL 미반영" 결정을 대체한다.
- **트리 검색 표현**: Figma에 검색 결과 상태 프레임이 없어, 일치 항목과 그 조상만 남기는 클라이언트 필터링으로 구현한다(결과 0건이면 빈 목록).
- **개별 GPU 정보 섹션 제목**: Figma(10:45695)에 "File system 정보"로 표기되어 있으나 내용이 전부 GPU 항목이므로 오기로 판단, "GPU 정보"로 표시한다.
- **노드 정보 우측 장식**(10:44796의 빨강 아이콘·IaaS 배지): 의미·동작 미정의 — 시각 요소로만 재현한다.
- **모니터링 요약 드롭다운·자동 갱신 토글·기간 필터**: 옵션·주기·연동 조건이 미정의이므로 표시만 한다. 토글은 조작 가능하되 갱신 동작 없음. **[Phase 2 개정]** 드롭다운 = `interval` 6종, 기간 필터 = `from/to/step` 기능화(DIFF-014·019). 자동 갱신만 주기 미정(Q-7).
- **발생 이력 우측 아이콘 2개**: 기능 라벨이 없어 시각만 재현한다.
- **Top 5의 우측 드롭다운**(10:44186): 옵션 미정의 — 표시만 한다. **[Phase 2 개정]** = `interval` 6종(DIFF-011).
- **정렬**: 모든 목록 테이블 헤더에 정렬 아이콘이 있으므로 클라이언트 정렬을 제공한다(기존 목록 화면 패턴 준용). **[Phase 2 개정]** 서버 `sort`(DIFF-012·023).
- **페이지네이션**: 클라이언트 페이지네이션(서버 페이지네이션 제외 범위). Figma 표기(전체 326, 1/58)는 fixture 규모와 무관하게 컴포넌트 기본 동작을 따른다. **[Phase 2 개정]** 서버 `page(1부터)/size`, `totalElements` 표시(DIFF-012·023).
- **알람 탭의 노드 그룹 외 대상**: 알람 탭은 노드 그룹(10:46097·10:46335)에만 정의되어 있다. 개별 노드의 알람 탭은 FR-024(빈 상태) 대상이다. **[Phase 2 개정]** API 스코프(`resourceType=node&resourceId`)가 있어 개별 노드 알람 탭도 010 재사용으로 활성(DIFF-017).
- **기존 시스템 재사용**: AppLayout·MainContent·menuTree 리프(`/observability/resource-explorer`) 기존재. 공통 Header·Navigation은 수정하지 않는다.

## 2026-09-16 재검증 (Swagger 전수 재대조)

"API 없음/미지원"으로 처리한 항목을 OpenAPI 문서 전수(284 path)와 다시 대조했다. 결과:

- **오판정 3건 → 재연동 대상**: VM CPU 카테고리 개요(DIFF-039·DESIGN-015), 노드/VM 분리 상태 도넛(DIFF-040·DESIGN-016), 개별 VM 알람 탭(DIFF-041·DESIGN-017).
- **범위 결정(미판정 아님) 1건**: 로그/트레이스 서브탭·상세 12종 — API·Figma 모두 존재, Clarify Q-6 사용자 결정으로 제외 중(DIFF-043, 재확인 Q-7).
- **보류 1건**: GPU 장치 알람 탭 — `resourceType=gpu`는 있으나 `resourceId` 규칙 미정(DIFF-042·DESIGN-018·A-10).
- **기존 판단 유지(정확)**: VM Disk·Process·Swap·System·HW_*, 노드 Memory/Network 요약, 그룹 루트 전용 API, Infra·NodeGroup 알람 스코프, 수집 서비스 상세 단건(DIFF-045·046).
- **전제 불변**: 트리 응답에 `nsId`·`infraId`·`nodeGroupId` 여전히 없음 → DESIGN-001 "식별자 미제공" 안내와 백엔드 요청 B-1 유효. DIFF-039·041은 이 필드 제공에 종속.
- **실행 검증 미수행**: 무인증 GET은 전부 403이고 세션에 자격이 없다(A-9). 검증용 생성·수정·삭제 호출은 하지 않았다.

## 2026-09-16 Phase 5 범위 (트리 `id` 파싱)

가상머신 계열 화면의 차단 사유였던 "조회 식별자 미제공"을 트리 `id` 파싱으로 해제한다(사용자 결정 D-57).
필드 우선·파싱 대체 구조라 백엔드가 식별자 필드를 제공하면 자동으로 계약 기반으로 되돌아간다.
파싱 대상은 가상머신 계열뿐이며, 물리 노드 계열과 `resourceId`는 종전대로 파싱하지 않는다.
설계·위험 인수는 [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-019, `id` 문법은 [contracts/api-contract.md](./contracts/api-contract.md) §12 참조.

---

## Phase 6 요구사항 (2026-09-17 — Swagger 재조사 반영)

**범위**: ① `vm/*` 요청 파라미터 개명 ② 재검증으로 확인된 신규 카테고리 연동 ③ 물리 노드 그룹·가상머신 그룹 화면 신설
④ 재조사에서 발견된 기존 연동분의 계약 드리프트 수정.
**이번 단계는 명세만 — 소스 구현 없음**(사용자 지시 2026-09-17).
근거: [api-ui-differences.md §K](./api-ui-differences.md) · [contracts/api-contract.md §14](./contracts/api-contract.md) ·
[contracts/api-query-contract.md §11](./contracts/api-query-contract.md) · [ui-design-decisions.md Phase 6](./ui-design-decisions.md) · research D-60~D-72.

### 추가 Functional Requirements

**계약 개명 (DIFF-047)**

- **FR-053**: `vm/*` GET 요청의 VM 식별 query parameter는 **`vmId`**여야 한다. 값은 순수 id(트리 `resourceId` 원형 아님 — api-contract §13).
- **FR-054**: 물리 노드(`node/{nodeId}/**` 60 operation)·타 feature(`/resources/nodes`·`/compute`·`/scheduler`)·GET 이외 요청의 `nodeId`는 **그대로 유지**해야 한다. 전체 문자열 치환을 하지 않는다.
- **FR-055**: 응답 식별자(`VmInfoResponse.vmId` 등)는 변경 대상이 아니며 mapper·ViewModel은 수정하지 않는다.

**트리 식별자 (DIFF-048 · DESIGN-030)**

- **FR-056**: 트리 DTO는 신규 필드 `vmId`를 포함해야 하며, VM 식별자 취득은 **필드 우선 · 파싱 대체** 순서로 통일한다(현재의 "VM만 파싱 1순위" 예외 해소).
- **FR-057**: `explorerIdentity.parseTreeId`는 **A-12(필드 값 형식 실측) 해소 전까지 fallback으로 유지**한다. 즉시 삭제하지 않는다.

**계약 드리프트 수정 (DIFF-049·050)**

- **FR-058**: 노드 CPU 모니터링 차트의 metric 집합은 `CPU_USED|CPU_IDLE|CPU_USER|CPU_SYSTEM|CPU_IO_WAIT|CPU_NICE|CPU_IRQ|CPU_SOFT_IRQ|CPU_STEAL` **9종**이어야 한다. 기존 `CPU_USAGE…` 6종은 계약에서 삭제됐다.
- **FR-059**: 노드 CPU·Memory·Network·File system(그룹·마운트) 시계열 요청은 **`interval`**을 쓰고 `from`/`to`/`step`을 보내지 않아야 한다. `from/to/step`은 **노드 GPU(그룹·장치) 2종에만** 남는다.
- **FR-060**: 기간 직접 지정(DateField)은 `from/to/step` 모드에서만 렌더해야 한다 — `interval` 모드에서는 동작하지 않는 UI를 노출하지 않는다.

**신규 카테고리 (DIFF-051·052 · DESIGN-020~026)**

- **FR-061**: 물리 노드 하위 **Disk I/O·Process·Service Status·Swap·System** 5 카테고리를 연동해야 한다(각 개요 + 모니터링).
- **FR-062**: 가상머신 하위 **Disk I/O·File system·Process·Service Status·Swap·System** 6 카테고리를 연동해야 한다.
- **FR-063**: 카테고리 화면 컴포넌트는 `CategoryScope`만 받고 물리/가상을 구분하지 않아야 한다. VM File system은 노드 File system 화면을 재사용한다(신규 컴포넌트 0).
- **FR-064**: 목록(장치·마운트·유닛)은 **서버 정렬·페이징**을 쓰고, 정렬 필드는 계약 description에 열거된 것만 허용해야 한다. `page`는 1-based.
- **FR-065**: Service Status 유닛 목록은 서버 `state` 필터(5종)와 `keyword` 검색을 지원해야 한다. Disk I/O 모니터링은 `device` 필터(기본 "전체 합산")를 지원해야 한다.
- **FR-066**: 미수집 표현을 구분해야 한다 — 값 `0`, 미수집 `null`(→`-`), 콜렉터 미탑재(→ 배지 + `-`), 빈 시리즈(→ 차트 유지 + "수집 데이터 없음")를 서로 같은 표기로 뭉개지 않는다.
- **FR-067**: Process 상태 코드(R/S/D/Z/T…)와 systemd `state`는 **서버 원값**으로 표시해야 한다. 한글 라벨 매핑을 만들지 않는다.
- **FR-068**: VM 마운트 `mount/summary`·`mount/info`의 404는 "표본 없음" 빈 상태로 처리하고, 오류 토스트를 띄우지 않아야 한다.

**그룹 루트 (DIFF-056~060 · DESIGN-027~029·031)**

- **FR-069**: `PHYSICAL_ROOT` 선택 시 전용 화면(KPI 3 + 상태 카드 4 + 노드 상태 도넛 + MDC 목록)을 표시해야 한다. 기존 "역할 자원 영역 목록 재표시"(DESIGN-012)를 폐지한다.
- **FR-070**: `VM_ROOT` 선택 시 전용 화면(KPI 3 + 상태 카드 4 + 가상머신 상태 도넛 + Namespace 목록)을 표시해야 한다.
- **FR-071**: 물리 그룹의 `vmCount`는 **"가상자원"**, 가상 그룹의 `vmCount`는 **"가상머신"**으로 라벨을 구분해야 한다(모수가 다르다).
- **FR-072**: 그룹 루트의 Query Key에는 `physical-root`/`vm-root` 리터럴이 포함되어야 하며, 무효화는 해당 계층 prefix로 한정해야 한다.
- **FR-073**: `tumblebugUnavailable=true`는 값을 표시한 채 경고 배지로 알려야 한다. 오류 상태로 전환하거나 값을 숨기지 않는다.
- **FR-074**: 기존 화면(역할·MDC·Namespace·Infra·NodeGroup)은 **어느 것도 대체하지 않는다**. 그룹 루트는 역할과 MDC/Namespace 사이의 계층이다.
- **FR-075**: 그룹 루트가 404(토큰 역할 불일치)를 반환하면 "역할 범위 밖"으로 표시하고, **권한 규칙을 단정하지 않아야 한다**(Q-12 미해소).

**미지원 유지 (DIFF-053·054)**

- **FR-076**: VM GPU(`vm/gpu/**` **7** operation)는 "구현 전 API" 안내로 유지하고 요청을 보내지 않아야 한다. 기존 표기 "8종"을 7로 정정한다.
- **FR-077**: 트리 `DISK` 단독과 `HW_*` 7종은 `unsupported('no-api')`를 유지해야 한다.

### 추가 Success Criteria

- **SC-007**: `vm/*` 요청의 query string에 `nodeId=`가 **0건**이고 `vmId=`로 나가며, `node/{nodeId}/**` 요청 경로는 변화가 없다(브라우저 네트워크 탭 확인).
- **SC-008**: 신규 카테고리 11종(노드 5 + VM 6) 선택 시 "API 없음" 안내가 **사라지고** 실제 데이터가 렌더된다. `DISK`·`HW_*`·VM GPU에서는 안내가 그대로 유지된다.
- **SC-009**: 노드 CPU 모니터링 차트 9장이 렌더되고, 요청 query에 `from`/`to`/`step`이 **없다**(노드 GPU 차트에는 있다).
- **SC-010**: 물리 노드 그룹·가상머신 그룹을 **연속으로 선택**해도 KPI·도넛·목록이 서로 섞이지 않는다(캐시 키 분리 검증 — DESIGN-031).
- **SC-011**: 미수집·콜렉터 미탑재·값 0이 화면에서 서로 다르게 표시되며, 어떤 경우에도 **서버가 주지 않은 수치가 나타나지 않는다**.
- **SC-012**: 신규·변경 코드 주석에 `RESOURCE-EXPLORER-API-UI-DIFF-047~060`·`RESOURCE-EXPLORER-UI-DESIGN-020~031`이 **완전 표기**로 존재한다(`grep -rn` 확인).

### Assumptions (Phase 6)

- 트리 신규 필드 `vmId`의 값은 §13 실측의 순수 id와 같은 형식일 것으로 **가정하되 확정하지 않는다**(A-12) — 확인 전까지 파싱 fallback 유지.
- 신규 endpoint는 **문서 기준으로 지원**으로 판단했다. 실응답 200은 미검증(A-11) — 로그인 세션 확보 시 api-contract §14-7 순서로 확인한다.
- 신규 카테고리 11종과 그룹 루트 2종은 Figma 정의가 없다. 사용자 지시 [4]에 따라 **기존 자원 탐색기 패턴을 이식**해 구성했으며 근거를 DESIGN-020~031에 남겼다(Q-13 사후 검토).
- 권한·업무 규칙(그룹 루트 404의 의미, Infra/NodeGroup 알람 스코프)은 **추측하지 않았다**(Q-12 · DIFF-036 유지).

### 이번 단계에서 하지 않은 것

- **소스 구현 전부** — 사용자 지시("이번 단계에서는 소스 구현을 하지 않는다").
- 새 feature 생성 — 008 안에서 기존 ID 체계(DIFF·DESIGN·A·B·D·Q)를 이어 사용했다.
- 완료된 작업의 되돌림 — Phase 2~5 결정은 §K-7의 갱신 표에 명시한 것만 변경했다.
- 로그/트레이스 상세(DIFF-043 · Q-7) · GPU 장치 알람 탭(DIFF-042 · A-10) · `HW_*` 대응(B-4) — 미해소 유지.
