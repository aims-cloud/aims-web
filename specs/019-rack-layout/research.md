# Research: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Input**: spec.md, Figma 13:128594(+개별 랙 13:148416), @innogrid/ui@0.0.54 설치 d.ts(권위), 기존 013/016/018 구현

## R-1. Figma 판독 (fileKey PuiZBVgfA7nUCKunjFessY)

### R-1a. 전체 화면 13:128594 (1920×1080)

- breadcrumb `CMP > 자산 관리 > 랙 실장도`, 제목 "랙 실장도", LNB 자산 관리 그룹(랙실장도 활성·물리 자산·가상화 자산).
- 탭: **카드형(브라우저 탭 스타일)** — 2D 활성(흰 배경·상단 라운드·테두리, 콘텐츠와 연결), 3D 비활성(회색 배경·회색 텍스트). innogrid Tabs의 밑줄형 시각과 다르다.
- 필터 행: 분류(~160px)·장소·층·구역·열·위치(각 ~150px) Select — **라벨이 Select 내부 좌측에 인라인 표시**("분류 선택해주세요. ▾") = 설치 Select의 `label` prop 시각(ResourceUsageToolbar 선례 동일). 우측 검색창(~280px '검색어를 입력해주세요.') + 아이콘 3개(연필·PDF 문서·새로고침).
- 랙 목록: 가로 일렬(7개+, 마지막 잘림 — 가로 스크롤 필요), 랙 폭 220px·간격 ~32px. 모든 랙 헤더가 "[DCOJ]2F-Z1-01-01"로 동일(더미 — R-1c).
- 장비 배치는 랙마다 다름: 대형(~9U) 초록 host_001, 중형(3~5U) 초록 innogrid/host_008·파랑 host_001·보라 host_002, 소형 1U 보라/파랑/초록 바(텍스트 없음).

### R-1b. 개별 랙 13:148416 (220×701)

- 구조: 헤더 바(~36px, #f9f9f9 배경·테두리·이름 중앙 #525252) → 본체(좌우 레일 + 슬롯 열) → 푸터 바(~20px 회색).
- 레일: 좌우 각 ~14px, #f2f2f2 배경, U마다 작은 나사홀 사각형(#b8b8b8/#dedede 테두리).
- 슬롯: 42U, U 행 높이 일정(본체 ≈645px/42 ≈ 15px — 행 ~13px + 간격 ~2px), 빈 슬롯 = #f2f2f2 배경 + #cfcfcf 테두리.
- 장비 색(design context 추출): **초록 #1dd1a2 · 파랑 #58bbf8 · 보라 #d6a8ff**. 다중 U 장비는 중앙 흰색 장비명, 1U는 텍스트 없음(공간 부족 허용 — FR-014).
- 슬롯에 U 번호 표기 없음.

### R-1c. Figma 더미/표기 판정

| 항목 | Figma | 판정 |
|------|-------|------|
| 모든 랙 이름 동일 "[DCOJ]2F-Z1-01-01" | 랙 헤더 | 더미 — fixture는 고유 이름·ID(Clarifications 17) |
| 4번째 랙의 흰 배경+검은 테두리 블록 | 슬롯 중간 | 더미(선택/편집 중 표현으로 추정) — 구현하지 않음(클릭/선택 없음, Clarifications 13) |
| 보라 장비 텍스트 "호스트명"(밑줄) | 5번째 랙 | 더미 placeholder — fixture는 실제 이름(innogrid·host_001 등) |
| 제목/breadcrumb "랙 실장도"(공백) vs 요청·LNB "랙실장도" | 헤더 | 표기 불일치 — **menuTree 라벨·사용자 지정('랙실장도')을 따른다**(LNB와 breadcrumb 일치 우선, 사소한 차이) |

## R-2. INNOGRID UI 검증 (설치 d.ts 권위)

| 컴포넌트 | 검증 결과 | 019 사용 |
|----------|-----------|----------|
| Tabs | `labels: string[]`+`components` 병렬 배열, type 4종 — **per-tab disabled 없음**(Radix 교차분도 root props뿐). src에 커스텀 tablist 선례 0건 | **사용 불가** → semantic tablist 직접 구현(Clarifications 3, R-3a) |
| Select | react-select 래퍼 — `label`(인라인 라벨!)·`customSize`·placeholder·`isDisabled`(disabled 아님)·value는 옵션 객체 | 필터 6종 — label="분류" 등 + placeholder '선택해주세요.' |
| SearchInput | 011~018 동일 | 검색(~280px) |
| IconButton | icon union에 **'edit'·'pdf'·'refresh' 모두 존재**, tooltip·aria(PrimitiveButton passthrough) | 우측 액션 3종 — Figma asset 다운로드 불필요 |
| Loading | color/size/label | 조회 seam |
| Empty | **@innogrid/ui에 Empty/EmptyState 없음**(feedback exports 확인) | 직접 구현 — ReportEmptyState(아이콘+문구)/OptimizationEmptyState(문구 중앙) 선례 |

## R-3. 결정

### R-3a. 탭 = semantic tablist 직접 구현 (Decision, Complexity exception)

- 설치 Tabs는 개별 탭 disabled 불가(d.ts 확정) + Figma 시각도 카드형(밑줄형 innogrid Tabs와 다름).
- RackLayoutTabs: `role="tablist"` + `role="tab"` 버튼 2개(2D `aria-selected="true"`, 3D `disabled`+`aria-disabled="true"`), Figma 카드형 시각(활성 흰 배경·상단 라운드·비활성 #f2f2f2 계열). 콘텐츠 전환 없음 — 패널은 2D 하나뿐.
- Alternatives: innogrid Tabs+EmptyTabContent(기각 — 3D 탭이 클릭·전환되어 스펙 위반), Tabs+CSS 덮어쓰기(기각 — 디자인 시스템 스타일 덮어쓰기 금지).

### R-3b. 랙 렌더 = Tailwind div 직접 구현 (부재 판정)

innogrid에 랙/슬롯 대응 컴포넌트 없음(MCP·exports 대조) — 새 시각화 라이브러리·직접 SVG 금지(FR-022)이므로 flex/grid div로 구현. 구조: RackFrame(헤더+레일+슬롯 열+푸터) / RackUnitGrid(세그먼트 렌더) / RackDeviceBlock(장비 블록 — 단일 배치 공식).

### R-3c. 좌표계·U 계산 규칙 (Decision)

- **startUnit=1은 랙 최하단 U**(데이터센터 관례), 위에서 아래로 U번호 내림차순(최상단 = totalUnits). 화면 전체 단일 규칙(Clarifications 5).
- 렌더는 세그먼트 변환 순수 함수로: `buildRackSegments(totalUnits, devices)` → 상단부터 `{ kind: 'device', device } | { kind: 'empty', unit }` 목록. 장비는 점유 최상단 U 위치에서 한 번만 렌더(높이 = unitSize × U행 높이 + (unitSize−1) × 간격), 점유 범위 빈 슬롯 생성 안 함(FR-011).
- 검증 순수 함수 `sanitizeRackDevices(totalUnits, devices)`: ① 범위(1 ≤ startUnit, startUnit+unitSize−1 ≤ totalUnits) 벗어난 장비 제외 ② 겹침(점유 U 교집합) 발생 시 뒤 장비 제외 — 렌더 전 적용(FR-012, 방어). fixture 자체는 위반 없이 구성.
- 치수 상수(rackLayoutGeometry): RACK_WIDTH 220, U행 높이 13px + 간격 2px(Figma 645/42 근사 — 구현 시 시각 대조 조정), 레일 폭 14px. 화면 폭에 따라 축소하지 않음(FR-008).

### R-3d. 장비 색 = colorKey 매핑 상수 1곳 (Decision)

`DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string>` — green `#1dd1a2`, blue `#58bbf8`, purple `#d6a8ff`(Figma 추출값). CHART_COLORS 팔레트와 불일치(채도·용도 다름 — 차트 시리즈용)하고 기존 토큰에도 없어 rack 전용 상수로 정의(rackPresentation.ts 단일 관리 — Clarifications 18, raw color를 fixture 데이터에 넣지 않음). Tailwind arbitrary value로 사용하되 매핑 모듈 한 곳에만 존재.

### R-3e. 필터 = ResourceUsageToolbar 선례 + 종속 초기화 단일 관리

- Select `label` prop(인라인 라벨) + placeholder '선택해주세요.' + customSize(분류 160·나머지 150 — Figma).
- rackLayoutFilters.ts: `RackFilter { classification, place, floor, zone, row, position }`(string | null), `LOCATION_ORDER = ['place','floor','zone','row','position'] as const`, `applyLocationChange(filter, key, value)` — 해당 key 설정 + 하위 전부 null(종속 초기화 단일 관리), `optionsFor(racks, filter, key)` — 상위 선택 조건에 맞는 랙들의 고유값 파생(repository 데이터 파생 — 사용자 지시), `matchesRackFilter(rack, filter, keyword)` — AND 결합 + 검색(랙 이름·장비명 소문자 부분 일치).
- 분류 옵션도 랙 데이터에서 파생. 하위 Select는 상위 미선택 시 옵션이 전체 파생값(또는 `isDisabled`)— Figma에 비활성 시각 없음 → 옵션 파생만(상위 미선택이면 모든 랙 기준 파생).

### R-3f. 기타 확정

- 우측 액션: `IconButton icon="edit"|"pdf"|"refresh"` + tooltip('편집'/'PDF 내보내기'/'새로고침') — 편집·PDF는 no-op seam 함수(FR-017), Figma asset 다운로드 불필요(R-2).
- 새로고침: 필터·검색 상태 초기화 + toolbarKey/viewportKey 재마운트(스크롤 위치 자연 복원 — FR-018, 011~017 선례).
- empty state: RackLayoutEmptyState — 문구 중앙(OptimizationEmptyState 선례, '조건에 맞는 랙이 없습니다.').
- 라우팅: menuTree `/asset/rack-layout`('랙실장도') 존재 확인 — router pageElements/pageHandles 각 1줄만.
- Loading: 동기 fixture라 seam 수준(018 동일).

## R-4. 결정 요약

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | 탭 = semantic tablist 직접 구현 | Tabs per-tab disabled 부재(d.ts) + 카드형 시각 — Clarifications 3 허용 |
| D2 | 랙 프레임 = Tailwind div 직접 구현 | 디자인 시스템 부재 판정, SVG·라이브러리 금지 |
| D3 | startUnit=1=최하단, 세그먼트 변환·검증 순수 함수 | Clarifications 5~8, React 밖 분리(사용자 지시) |
| D4 | 장비 색 3종 Figma hex를 rackPresentation 상수 1곳에 | CHART_COLORS·토큰 불일치, Clarifications 18 |
| D5 | 필터 종속 초기화·옵션 파생 rackLayoutFilters 단일 관리 | 사용자 지시, ResourceUsageToolbar 선례 |
| D6 | 아이콘 3종 = IconButton 내장(edit·pdf·refresh) | 설치 union 확인 — asset 불필요 |

---

## R-5. API 실측 (2026-09-17, ADMIN 토큰)

전체 응답·오류 표는 [contracts/api-contract.md](./contracts/api-contract.md), 차이 결정은 [api-ui-differences.md](./api-ui-differences.md).

- **조사 범위**: OpenAPI 전체 paths 를 훑어 `랙실장도`(GET 3종)·`자산 관리`(assets·assets/ingest·virtual/hosts)·MDC·물리 자산 모니터링 태그를 대조했다. 랙 태그 밖에서 이 화면이 쓸 수 있는 조회 API 는 없었다.
- **`GET /api/v1/racks`**: 200, 랙 **1건**(`2F-27-04`). 필터 6종(`category·location·floorNo·zoneName·rowNo·positionNo`)이 UI 6종과 1:1 대응하며 **정확 일치**로 동작(실측: `zoneName=27` 0건 / `27구역` 1건). 한글 값은 percent-encoding 필수(잘못된 인코딩은 403 빈 body). **옵션·계층·keyword API 는 없다.**
- **`GET /api/v1/racks/{rackId}/layout`**: Swagger 무형식(`Map<String,Object>`) → 실측 형태를 계약으로 채택. `units[]` 는 **U 단위 점유**이고 `unitSize`·`startUnit` 이 없다. 점유 원소는 `unitId`(상세 키)·`assetName`·`assetType`·`bmcEndpointId(null 가능)`. 없는 rackId → 404 + message.
- **`GET /api/v1/racks/{rackId}/units/{unitId}/hardware`**: BMC 연동 → `{live, collectedAt, hardware:RedfishSystem}`(실측 `live:false`, `coreCount:null`). BMC 미연동 → **200 `{"success":true}`(data 없음)**. 없는 unitId → 404 + message.
- **`GET /api/v1/assets`**: 200, **빈 배열**. `Asset.unitSize`·`rackLocation` 으로 다중 U 를 보완할 수 없다(연결 키도 없음).
- **쓰기·PDF·3D**: 랙 태그에 쓰기 endpoint 없음, PDF endpoint 없음, layout 의 `placement` 는 위치 문자열뿐 → 편집·PDF·3D 제외 유지 근거.
- **권한**: 023 메모(신규 컨트롤러 ADMIN 403)와 달리 **랙실장도 3종은 ADMIN 토큰으로 전부 200** — 011/010 같은 권한 차단 없음.

## R-6. 추가 결정 요약 (2026-09-17)

| # | Decision | Rationale |
|---|----------|-----------|
| D7 | fixture repository 제거, `api/` + TanStack Query 훅 전환 | 프로젝트 표준(024/008), CLAUDE.md §9 |
| D8 | 필터·검색·옵션 전부 클라이언트 파생(무필터 목록 1회) | 옵션·keyword API 부재, 두 경로 분기 방지 (DIFF-006/008) |
| D9 | layout `units[]` → 연속 U + 동일 `unitId` 병합으로 다중 U 파생 | `unitSize` 부재, 자산 조인 키 부재 (DIFF-010) |
| D10 | `assetType → colorKey` 매핑 + gray fallback | 실측 assetType 이 `Asset.type` enum 을 벗어남 (DIFF-011) |
| D11 | 점유 슬롯 클릭 → 하드웨어 상세 Modal(alarm MessageDetailModal 패턴) | 조회 API 존재, 사용자 지시 (DIFF-013) |
| D12 | 편집·PDF 는 no-op 활성 → `disabled` | 쓰기·PDF endpoint 부재를 상태로 드러냄 (DIFF-017/018) |
| D13 | 새로고침 = 초기화 + 쿼리 무효화 | 서버 원천 전환 후 재마운트만으로는 갱신 안 됨 (DIFF-019) |

## R-7. 조회 동시성 조사 (2026-09-17, plan F)

- **TanStack Query v5(설치본)**: `useQueries` 는 `enabled` 인 쿼리를 모두 즉시 실행하며 **동시 실행 수 제한 옵션이 없다**(전역 옵션에도 없음). 제한이 필요하면 `enabled` 를 호출자가 제어하는 방식이 유일한 내장 수단이다 → 입장 큐를 feature 훅에 둔다.
- **동시성 라이브러리(p-limit 등) 도입 검토 → 기각**: 헌장 III(새 패키지는 승인 필요)·FR-022. 필요한 것은 "enabled 4개씩 열기"뿐이라 상태 큐로 충분하다.
- **가시 영역 판정**: `IntersectionObserver` 는 브라우저 표준 API 로 패키지 설치가 아니다. 가로 스크롤 컨테이너를 `root` 로 지정하면 수평 뷰포트 판정에 그대로 쓸 수 있다. 스크롤 이벤트 + `getBoundingClientRect` 폴링 대비 비용·정확도에서 유리.
- **선례**: 프로젝트 내 `useQueries` 사용처 없음(이번이 첫 도입) → 훅 이름·반환 형태는 기존 `use*Queries` 명명(008/024)을 따른다.
- **결정(D14)**: 가시 영역 기반 지연 조회 + 동시 4건 입장 큐, 장비명 검색 시 전수 보강 모드(DIFF-025).
- **결정(D15)**: 조회 전용 화면이므로 025 공통 토스트를 붙이지 않는다 — 성공 토스트 반복 노출 방지, 오류는 영역 인라인 + 재시도.
