# UI Contract: 이용 금액 현황

## C-1. Repository 경계 (FR-024)

- `UsageAmountRepository`(data-model.md) — 동기 2메서드, 읽기 전용(CRUD·구독 없음). 인터페이스 타입으로만 소비, 단일 주입 지점 한 줄 교체.
- 전 금액·증감·예상/확정 구분은 fixture 권위값 — UI 재계산 0건(SC-004). 파생은 원화 포맷·기간 필터·차트 행 변환뿐.
- 네트워크·polling·queryFn·지연 흉내 금지.

## C-2. 목록 페이지 — UsageAmountPage (`/billing/usage-amount`)

- 툴바(UsageAmountToolbar): SearchInput(260, "검색어를 입력해주세요.") / 우측 IconButton refresh만(Excel 없음 — Figma R-1a. 새로고침은 spec 미기재·Figma 기준 포함 R-1c-1: 검색·정렬·페이지 초기화).
- 표(UsageAmountTable): 5컬럼 — **배포영역**(링크 셀: `<span data-skip-row-click>` + `text-status-positive` 버튼 → onClickScope(scopeId), accessible name '{배포영역} 상세 보기' — ip-address 선례) · **타입**(ResourceTypeCell 아이콘+라벨) · 당월 이용 금액 · 전월 청구 금액 · 전전월 청구 금액(금액 셀 `formatKrwUnit`, accessorFn number — null은 -1 최하위, "-" 표시). 전 컬럼 정렬(배포영역·타입은 문자열, 금액은 숫자 — FR-003). 내부 useTableSort/useTablePagination(useClientPagination), 고정 높이 grid 래퍼, pageResetKey.
- 빈 상태: '이용 금액 현황 데이터가 없습니다.' / 검색 0건 '검색 결과가 없습니다.'(FR-005 구분).
- **Row 선택·하단 패널·Row 전체 클릭 이동 없음**(Clarifications) — rowSelection 미사용, 이동은 링크 셀만. 페이지가 navigate 소유: `/billing/usage-amount/${scopeId}`.

## C-3. 상세 페이지 — UsageAmountDetailPage (`/billing/usage-amount/:scopeId`)

- 수동 라우트, handle breadcrumb `['CMP','미터링/빌링','이용 금액 현황','상세']`·title '이용 금액 현황 상세'.
- 미존재 scopeId: '존재하지 않는 이용 금액 현황입니다.' + 목록 Link(`text-status-positive underline` — FR-007).
- UsageSummarySection: ContentCard(제목 `{배포영역} ({타입 라벨})`) 안 카드 5장 가로(FR-008/009).

## C-4. 요약 카드 (직접 구현 — R-4)

- **MonthlySummaryCard**(공통 1개, variant 분기 — 복제 금지):
  - variant `'current'`(당월 — blue-500 배경·흰 텍스트·강조 박스 짙은 파랑) / `'past'`(회색 배경·강조 박스 흰색). 임의 hex 금지 — 기존 토큰만.
  - 제목 `당월 (2026. 03)`/`전월 (2026. 02)`… — month 권위값 파생 표기. 상단 2열: 이용 금액 (VAT 포함) / 보정 금액 (VAT 포함)(구분선, 값 없음 "-").
  - 하단 강조 박스: billingState에 따라 라벨 '청구 예상 금액 (VAT 포함)'/'확정 청구 금액 (VAT 포함)'(R-1c-3) + 금액 + 증감 라인 "전월 대비 ▲/▼ {금액}"(increase ▲ 빨강·decrease ▼ 파랑·unchanged/null 미표시 — 텍스트+글리프+색 3중, FR-013).
- **CumulativeSummaryCard**: 검정 배경·흰 텍스트, 제목 `누적 (2026)`, 상단 2열(누적 이용/보정) + 강조 박스 '누적 청구 금액 (VAT 포함)'.
- 카드는 **표시 전용**(클릭 동작 없음 — Clarifications). 색상은 의미별 스타일이며 선택 상태 아님.

## C-5. 분석 패널 — UsageAnalysisPanel

- Tabs(type 기본 'primary' — 탭_small 밑줄형, Radix 방향키 내장) labels `['상세','자원별','가상서버별','일별','부서별','용도별']`, 기본 '상세'(FR-014). 탭 전환 시 **기간 필터 유지**(Edge Case) — kind 상태만 교체.
- 툴바(UsageAnalysisToolbar): 좌측 **DateField(type 'month', isRange — 설치본 검증 R-2, onChange 튜플 `[start, end]`)** / 우측 Excel asset 버튼(aria-label '이용 금액 분석 Excel 내보내기', named no-op — FR-022) + IconButton refresh(기간·활성 탭 초기값 복원).
- 기간 검증: `isInvalidRange` 시 DateField `variant 'err'` + 오류 문구(텍스트 — 색상 단독 금지, FR-018), 차트는 빈 상태 안내로 대체(잘못된 데이터 미표시 — SC-005).
- 차트(UsageAmountBarChart): `@innogrid/ui/charts` **VerticalBarChart** — data는 adapter 파생 행 `{category, amount}`, `valueKeys={['amount'] as const}`, valueConfig `{ amount: { label: kind별 시리즈명('청구 금액'/'이용 금액'), color: CHART_COLORS.light[0] } }`, categoryFormatter(월 'YY.MM' — 상세 탭), valueFormatter(천 단위 콤마 — Y축·툴팁 공용: 툴팁 '기준값 + 시리즈명 + 원화'), showLegend false, 고정 높이 래퍼(SeriesChart 선례), 컨테이너 aria-label 요약 텍스트(FR-021). 직접 SVG/canvas/echarts 금지.
- 데이터 없음(기간 필터 결과 0 또는 시리즈 빈 배열): UsageAmountEmptyState 문구(FR-021).
- Figma에 없는 추가 카드·표·필터·Drill-down 금지(FR-016 — 상세 탭 외 5개 탭은 동일 차트 shell, Clarifications).

## C-6. 라우팅 요약

| 경로 | 방식 | breadcrumb |
|------|------|-----------|
| `/billing/usage-amount` | pageElements/pageHandles(기존 menuTree 리프 — 무수정) | CMP > 미터링/빌링 > 이용 금액 현황 |
| `/billing/usage-amount/:scopeId` | 수동 라우트 | … > 이용 금액 현황 > 상세 |

## C-7. 접근성·표시 규칙 (FR-023)

- 링크 셀 accessible name('{배포영역} 상세 보기'), refresh/Excel aria-label, 탭 키보드 전환(Radix), 증감·기간 오류는 텍스트/글리프 병행.
- 금액 `formatKrwUnit`(천 단위+'원'), 값 없음 "-", 카드 제목 월 표기 `YYYY. MM`.

## C-8. 금지 사항

- 네트워크·polling·XLSX 생성·신규 패키지, VAT/청구/증감/집계 재계산, fixture 원본 변형(필터는 파생만).
- 직접 SVG·canvas·CSS 차트, HTML month input, 임의 hex 색상, 이름만 같은 임의 아이콘.
- Row 선택·하단 패널·Row 전체 클릭 이동, 요약 카드 클릭 동작, 탭별 추가 카드·표·Drill-down.
- Figma 코드 복사, 미검증 innogrid API, 건수 하드코딩, 기존 feature·menuTree 수정(router.tsx 등록 제외).
