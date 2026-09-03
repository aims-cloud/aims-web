# UI Contract: 리소스 사용률

## C-1. Repository 경계 (FR-021)

- `ResourceUsageRepository`(data-model.md) — 동기·읽기 전용 2메서드. 페이지는 인터페이스 타입으로만 소비, 단일 주입 지점 한 줄 교체.
- 네트워크 요청·polling·React Query queryFn·서버 페이지네이션 금지. 건수·페이지 수는 fixture 파생.

## C-2. 페이지 계약 — ResourceUsagePage (`/report/resource-usage?tab=`)

- 탭: Tabs type 'secondary'(탭_large) — 노드 사용현황/가상서버 사용률/파드 사용률. `?tab=node|virtual-server|pod`, 무효·부재 → node(URL replace 교정). 탭 전환 시 선택·하단 패널·필터·정렬·페이지 초기화(`key={kind}` 재마운트).
- 툴바(ResourceUsageToolbar): kind별 필터(R-1b — 가상서버는 Figma 기준 6종, R-1e) + 우측 Excel(asset, aria-label '목록 Excel 내보내기', no-op seam)·refresh IconButton. 새로고침 = 상단 필터·정렬·페이지·선택 초기화.
- 상단 표(ResourceUsageTable): 공통 컴포넌트 + `usageListColumns(kind)`. 내부 useTableSort/useTablePagination(useClientPagination), rowHeight 52, 고정 높이 grid 래퍼, 단일 선택 rowSelection(재클릭 유지), pageResetKey로 필터 변경 시 1페이지. 빈 상태: '리소스 사용률 데이터가 없습니다.' / 필터 시 '검색 결과가 없습니다.'
- 사용률 셀(UsageMetricCell): `used / total`(gray-300) + `pct%`(gray-600) justify-between 위 행 + Progress(height 4, color #0066ff(blue-500 토큰), width 100%) — null이면 "-". total 0 → 0%.
- 선택 Row가 필터 결과에서 제외되면 선택·하단 패널 해제(FR-015).

## C-3. 하단 패널 계약 — ResourceUsageDetailPanel

- selectedId 있을 때만 상단 아래 문서 흐름에 렌더. Tabs type 'primary'(탭_small): '기간별'(기본)/'차트' + 우측 Excel(aria-label '기간별 Excel 내보내기')·refresh(하단 표 정렬·페이지만 초기화 — 상단 불변).
- 기간별(PeriodUsageTable): `listPeriodUsages(resourceId)` + `periodUsageColumns(kind)` — 대상 이름·기간·kind 지표(파드는 CPU/Memory만). 자체 정렬·페이징 훅(상단과 독립, FR-011). 데이터 없음 → '기간별 사용률 데이터가 없습니다.'
- 차트(ResourceUsageChartPanel): 준비/빈 상태 placeholder만(R-6) — 임의 차트 금지.
- 다른 Row 선택 시 데이터 교체(하단 페이지·정렬은 선택 변경 시 초기화 — 새 대상 데이터 기준).

## C-4. 라우팅

| 경로 | 방식 | breadcrumb |
|------|------|-----------|
| `/report/resource-usage` | pageElements/pageHandles(menuTree 리프) | CMP > 보고서 > 리소스 사용률 |

- 추가 경로 없음(선택은 로컬 상태 — Clarifications). LNB '리소스 사용률' 활성.

## C-5. 접근성·표시 규칙

- 사용률은 숫자 병기(색상 단독 금지), 값 없음 "-"(FR-007).
- Excel/refresh 버튼 aria-label. 정렬은 수치 기준(FR-016).

## C-6. 금지 사항

- 네트워크·polling·XLSX 생성·파일 다운로드·외부 라이브러리.
- Figma 코드 복사, 미검증 innogrid API, div로 Progress 흉내, 326/58 하드코딩, 파드 Disk/GPU 컬럼.
- 기존 feature·Navigation 수정(라우터 등록 제외).
