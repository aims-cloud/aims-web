# UI Contract: 관측 로그 관리

## C-1. LogManagementPage (`/observability/log`)

- handle: breadcrumb `['CMP','관측','로그 관리']`, title `'로그 관리'`.
- 구성: LogToolbar → LogTable(고정 높이 grid 래퍼) → (행 선택 시) LogBottomPanel.
- 데이터: 페이지 상단의 단일 주입 지점 `const logRepository: LogRepository = fixtureLogRepository`를 통해서만 소비 → `listLogs()` → `matchesLogFilter` 사전 필터(Table 밖 — R-11b 선례). API 전환 시 이 한 줄만 교체(FR-021, analyze F1 명확화).

### C-1a. LogToolbar

- DateField(isRange,'date') │ 구분선 │ SearchInput(onSearch 확정) │ 우측 Excel asset 버튼(aria-label "Excel 내보내기", 클릭 동작 없음) + IconButton refresh(tooltip).
- 기간·검색어 변경 콜백 시 부모가 `setPagination(pageIndex:0)`(FR-014).
- refresh: 부모가 toolbarKey 재마운트 + 필터·선택·정렬·페이지 초기화(FR-015).
- 시작>종료: DateField 아래 오류 문구 + 부모에 invalid 통지.

### C-1b. LogTable

- 8컬럼(생성 일시·완료 일시·사용자·화면·작업·내용·결과·설명) 전 컬럼 정렬, size 지정 없이 균등 분배(Figma 203px 균등).
- 완료 일시·화면·설명 null → `displayValue`로 "-"(FR-003). 결과 → LogResultBadge(FR-004).
- 단일 선택: rowSelection(체크박스 없음 — 행 클릭 선택, 005 NetworkZoneTable 방식).
- useClientPagination + useTableSort + useTablePagination.
- 상태(FR-017): 정상 / `emptyMessage`(필터 유무로 "검색 결과가 없습니다."·"로그 데이터가 없습니다." 분기) / 기간 무효 시 `isError`+`errorMessage`.

### C-1c. LogBottomPanel (행 선택 시)

- Tabs type 'primary' 라벨 ['상세'] 1개 + 우상단 절대 배치 tertiary "상세 보기".
- 콘텐츠: LogDetailTable(화면/사용자, 접속 IP/작업, 내용/결과 Badge, 생성 일시/완료 일시, 설명 단일 전체 폭 행).
- "상세 보기" → `navigate('/observability/log/' + id)`.

## C-2. LogManagementDetailPage (`/observability/log/:logId`)

- handle: breadcrumb `['CMP','관측','로그 관리','로그 관리 상세']`, title `'로그 관리 상세'`.
- "상세 정보" 카드(헤더 44px — 010 ContentCard 패턴) + LogDetailTable(하단 패널과 동일 9항목).
- `getLogById(logId)` null → 기존 Not Found 안내 문구(010 상세 선례). URL 직접 접근·새로고침 동작(FR-006).
- 목록 복귀 버튼 없음(Clarifications — breadcrumb·뒤로가기).

## C-3. router.tsx 변경

- pageElements/pageHandles에 `/observability/log` 추가, children에 `observability/log/:logId` 추가. 그 외 무수정.
- LNB '로그 관리' 활성이 상세 경로에서도 유지되는지 검증(useMenuActivation prefix — R-9).

## C-4. 접근성 (FR-018·019)

- Excel·refresh 버튼 accessible name.
- 필터(DateField·SearchInput)·테이블 행 선택·페이지네이션·"상세 보기" 키보드 조작 가능(디자인 시스템 내장 + 행 선택은 Table 내장 동작 확인).
- 결과 상태는 Badge 텍스트 포함(색상 단독 구분 금지).
