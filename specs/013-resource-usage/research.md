# Research: 리소스 사용률 UI

조사일: 2026-09-02. Figma 4개 노드(스크린샷 전체 + 16:189401 metadata + 셀 3종 design context) + innogrid-ui MCP/설치본(@innogrid/ui@0.0.54) + 기존 코드 선례.

## R-1. Figma 조사

### R-1a. 공통 골격 (4개 노드 공통)

- breadcrumb `CMP > 보고서 > 리소스 사용률`, 타이틀 "리소스 사용률".
- 탭: **탭_large_세트**(Tabs type 'secondary' — 010 TAB-LAYOUT-VARIANT 확정) — "노드 사용현황 / 가상서버 사용률 / 파드 사용률".
- 필터 행 우측: Excel·새로고침 아이콘(32px — 011과 동일 원본).
- 페이징_세트: 크기 10 · 전체 326 · 1/58 — **fixture 건수로 계산**(FR-017).

### R-1b. 탭별 필터·컬럼

| 탭 | 필터(Figma) | 컬럼 |
|----|-------------|------|
| 노드 (10:99826) | 리소스 Select(160) · 배포영역 Select(180+) · 날짜 설정 Select · 날짜 캘린더(단일 YYYY-MM-DD, 132) · 구분선 · 검색창(240) | 리소스 종류, 호스트명, CPU(최대/평균/최소), Memory(최대/평균/최소), Disk(최대/평균/최소), GPU 사용률(최대) = 12컬럼, 가로 스크롤 |
| 가상서버 (15:185557) | **리소스 · 배포영역 · 태그 · 날짜 설정 · 날짜 · 검색창** | 리소스 종류, 가상서버명, CPU/Memory/Disk 최대·평균·최소, GPU 사용률(최대) = 12컬럼 |
| 파드 (15:187100) | 배포영역 · 날짜 설정 · 날짜 · 검색창 | 리소스 종류, 파드명, CPU(최대/평균/최소), Memory(최대/평균/최소) = 8컬럼 — **Disk/GPU 없음** |

- 전 컬럼 정렬 아이콘, 체크박스 없음(선택은 행 클릭 하이라이트).

### R-1c. 셀 (design context 확정)

- **사용률 셀**(16:189445): 위 행 justify-between — "14 / 254"(13px Medium **gray-300**) · "5%"(13px Medium **gray-600**), 아래 **4px 진행 막대**(트랙 #e8e8e8, 채움 **#0066ff** = blue-500 토큰) gap 6, 셀 px-14 pb-4. **행 높이 52px**(헤더 42).
- **리소스 종류 셀**(16:189443): 24px 아이콘 컨테이너(내부 16px svg — `assets/resource-vmware.svg` 다운로드 완료) + "VMWARE" 텍스트(13px gray-600).
- **호스트명 등 텍스트 셀**(16:189444): 13px Medium gray-600.

### R-1d. Row 선택·하단 패널 (16:189401 — metadata+스크린샷)

- 선택 행: 파란 배경 하이라이트(단일 선택 — Table rowSelection, 005 선례).
- 하단(16:190943): **탭_small_세트**('기간별' 활성 / '차트') + 우측 Excel·새로고침 + 표(노드 예: 호스트명·기간(2025-07-01)·CPU/Memory/Disk 최대·평균·최소·GPU = 12컬럼, 행 5) + 페이징_세트. 하단 패널은 상단 아래 **문서 흐름**에 붙는다(오버레이 아님).
- **차트 활성 상태 없음**: 16:189401 전체 metadata에서 hidden 노드 포함 차트 프레임 부재, 파일은 단일 페이지(0:1)라 합리적 추가 탐색 완료 → FR-018 폴백 확정(R-6).

### R-1e. ⚠️ 가상서버 탭 필터 — spec vs Figma 충돌

- spec FR-012(사용자 열거): 가상서버 = 태그·날짜 설정·날짜·검색.
- **Figma 15:185557: 리소스 + 배포영역 + 태그 + 날짜 설정 + 날짜 + 검색**(6종).
- Decision: **Figma 기준 6필터로 구현** — FR-012의 열거는 노드 탭과의 차이(태그 추가)를 강조한 요약으로 보이며, 화면 표현은 Figma가 기준(디자인 시스템 규칙). 완료 보고에 차이를 명시해 사용자가 뒤집을 수 있게 한다. 스펙 문구는 analyze/implement 보고에서 정정 제안.

## R-2. innogrid-ui 컴포넌트 채택

| 컴포넌트 | 채택 | 근거 |
|----------|------|------|
| Tabs | 채택(상단 type 'secondary'=탭_large, 하단 type 'primary'=탭_small) | 010 TAB-LAYOUT-VARIANT 확정, labels+components 구조(005) |
| Select | 채택(리소스/배포영역/태그/날짜 설정) | 008~012 실사용 — label prop, option 객체, '전체' 옵션 패턴(010 PERIOD_OPTIONS) |
| DateField | 채택(단일 날짜) | **isRange 미사용**(Clarifications) — type 'date', 단일 value. 008 검증 |
| SearchInput | 채택 | value/onChange/onSearch |
| IconButton | 채택(refresh) | icon union 검증(003) — excel은 asset 버튼(011 선례) |
| Table | 채택(상단·하단) | 정렬·useClientPagination·단일 선택 rowSelection·빈 상태·**rowHeight prop**(type.d.ts:56 — 사용률 행 52px)·가로 스크롤 내장. 고정 높이 grid 래퍼 필요(가상 스크롤) |
| **Progress** | 채택(사용률 bar) | **MCP+설치본 검증**: `{value: number(0~100 보정), color: string(required), customSize{width,height}}` — height 4, color '#0066ff'. div 흉내 금지(사용자 지시 7) |
| useTableSort/useTablePagination/useTableSelection | 채택 | 005~012 실사용, Table 렌더 컴포넌트 내부 배치(011 교훈) |
| LineChart | **불채택** | 차트 활성 디자인 부재(R-6) — placeholder 빈 상태 |

MCP와 설치본 상충: 없음(Progress 포함 일치).

## R-3. 기존 코드 재사용

- **011 log-management**: 페이지 사전 필터 + pageResetKey + toolbarKey/tableKey 재마운트 새로고침 + 동기 repository 경계 + Excel asset 버튼 — 상단 영역의 직접 선례.
- **005 NetworkZonePage**: 단일 선택 rowSelection + 하단 패널 + 선택 해제 흐름.
- **010 AlarmHistoryPanel**: Select 다중 필터 행 + '전체' 옵션 + AND 결합.
- **008 자원 탐색기**: Tabs labels/components, 고정 높이 grid 래퍼.
- **012 integrated-report**: fixture repository 인터페이스 스타일(이번엔 읽기 전용이라 subscribe 불필요 — 단순 동기 함수 2개).
- **subnet IpUsageIndicator**: 사용률 표시 선례 확인 대상이었으나 이번 셀은 Figma 구조(위 텍스트 행+아래 bar)가 달라 UsageMetricCell 신규 작성(Progress 재사용).

## R-4. 사용률 값 모델·정렬 (FR-007·016)

- `UsageMetric = { used: number; total: number } | null` — **percentage는 저장하지 않고 파생**: `total > 0 ? round(used/total*100) : 0`(total 0 안전, FR-007). null → 셀 "-".
- 정렬: ColDef `accessorFn: row => metricPercent(row.cpuMax)`(number 반환, null은 -1로 최하위) — 표시 문자열 정렬 금지(Clarifications). 셀 렌더는 cell 콜백에서 UsageMetricCell.
- 표시: used/total은 정수 그대로 `${used} / ${total}`, 백분율 `${pct}%`.

## R-5. 필터 모델 (FR-012~015)

- kind별 필터 상태: `{ resource, zone, tag, dateSetting, date, keyword }`(탭별 부분집합). Select 옵션은 **fixture 유니크 값 + '전체'**(010 패턴) — 리소스=resourceType, 배포영역=deploymentZone, 태그=tags 평탄화.
- **'날짜 설정' 옵션**: Figma Select 닫힘 상태로 옵션 미노출(hidden 변형 없음) → Clarifications대로 추측 없이 **최소 fixture 옵션 `[{value:'all',label:'전체'}]`만** 두고 필터링에 영향 없음(항상 통과). Assumptions 기록 — 실제 옵션 확보 시 fixture 상수만 교체.
- '날짜' 필터: 단일 날짜 = `observedDate` 일치(양식 YYYY-MM-DD) — fixture 의미상 관측일 매칭. 미선택 시 통과.
- AND 결합·대소문자 무시 부분 일치(이름 필드만)·필터 변경 시 pageResetKey 증가·선택 Row가 filtered에 없으면 setRowSelection({}) 정리(FR-015).

## R-6. 차트 탭 폴백 (FR-018)

- Decision: 16:189401 metadata(hidden 포함)와 단일 페이지 구조 확인으로 차트 활성 디자인 부재 판정 → `ResourceUsageChartPanel`은 **명시적 준비/빈 상태**(ReportEmptyState류 문구 "차트 데이터가 준비되지 않았습니다." — 013 지역 EmptyState) 만 렌더. LineChart·임의 시계열 발명 금지.
- 디자인 확보 시 이 컴포넌트만 교체하는 seam.

## R-7. Repository (FR-021)

- 인터페이스: `listUsages(kind: ResourceUsageKind): ResourceUsageItem[]`, `listPeriodUsages(resourceId: string): PeriodUsageItem[]` — **동기, 읽기 전용**(CRUD 없음 → 012식 subscribe 불필요, 011 R-6과 동일 논리). 페이지 단일 주입 지점.
- 전체 건수는 배열 길이 파생. 서버 페이지네이션·polling 없음.

## R-8. Excel·새로고침 (FR-019~020)

- Excel: 011 원본 asset 복사(`assets/excel.svg`) + aria-label + no-op named callback seam(XLSX 생성·다운로드 제외 — Clarifications).
- 새로고침: 상단 = 필터·정렬·페이지·선택 초기화(toolbarKey/tableKey 재마운트 + setRowSelection({})), 하단 = 하단 표 정렬·페이지만 초기화(detailKey 재마운트) — 상단 상태 불변(spec Assumption).

## R-9. 라우팅·탭 동기화

- `/report/resource-usage`는 menuTree 리프 기존재 — pageElements/pageHandles 등록만(breadcrumb ['CMP','보고서','리소스 사용률']).
- `useSearchParams`로 `tab` 읽기/쓰기 — 무효 값·부재 시 'node'로 정규화(URL 교정은 replace). 탭 전환 시 `setSearchParams({tab})` + 선택·필터 초기화(탭 키 기반 재마운트 `key={kind}`).

## 최종 판정 (2026-09-02 구현 완료 후 확정)

- **가상서버 탭 필터는 Figma 6종(리소스·배포영역·태그·날짜설정·날짜·검색)으로 구현**(R-1e 결정 그대로 — analyze에서 spec FR-012도 정정 완료). 브라우저 대조로 Figma 15:185557과 일치 확인.
- **Table 데이터 배열 참조가 매 렌더 바뀌면 pageIndex가 자동 리셋**된다(tanstack autoResetPageIndex) — 페이지 사전 필터 결과는 반드시 `useMemo`로 참조를 고정할 것. 013에서 2페이지 Row 선택 시 1페이지로 튕기는 버그로 실증 후 수정. (011 LogManagementPage에도 같은 잠재 패턴이 있으나 이번 범위 외 — 다음 정비 시 참고)
- **Table rowSelection의 행 재클릭은 토글 해제**된다 — '재클릭 유지'(Clarifications)는 페이지에서 setRowSelection 래퍼로 빈 선택 전환을 무시해 구현. 명시적 해제(필터 제외·새로고침·탭 전환)는 원본 setter 사용.
- **Tabs 제어 모드**: `value`(radix 인덱스 문자열)+`onValueChange(index:number)`로 URL `?tab=` 동기화 정상 동작. 무효 tab은 normalizeKind+replace 교정.
- **Progress 실사용 검증**: value/color('#0066ff')/customSize(height 4) — Figma 사용률 막대와 시각 일치. column factory의 `columns` 파일은 JSX(cell) 포함으로 `.tsx`(계획의 .ts에서 확장자만 변경).
- (도구 참고) CDP 클릭 시뮬레이션은 Table 행 선택에서 **hover(mousemove) 선행 없이는 클릭이 무시**될 수 있음 — 브라우저 검증 시 hover 후 클릭. 앱 동작과 무관.
- **브라우저 검증 완료**(quickstart US1~US8): 탭 전환·URL 동기화·무효 tab 교정, 3탭 컬럼 구성(파드 Disk/GPU 없음), 사용률 셀 3요소·"-"·`0 / 0` 0% 안전, Row 선택→기간별 패널·재클릭 유지·교체·빈 상태·2페이지 유지·상하단 독립, 필터 AND·검색 대소문자 무시·선택 해제, 수치 정렬(9%<75% 순), 차트 placeholder, Excel 클릭 오류 0·새로고침 초기화. lint·build 통과.
