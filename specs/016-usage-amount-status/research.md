# Research: 이용 금액 현황 UI

조사일: 2026-09-03. Figma 2개 노드(전체 스크린샷) + innogrid-ui MCP(스냅샷 2026-08-27)/설치본(@innogrid/ui@0.0.54 .d.ts·dist 런타임) + 기존 코드 선례(013/014/015 등). Figma fileKey: `PuiZBVgfA7nUCKunjFessY`.

## R-1. Figma 조사

### R-1a. 목록 (10:113885)

- breadcrumb `CMP > 미터링/빌링 > 이용 금액 현황`, 타이틀 "이용 금액 현황". LNB 이용 금액 현황 활성.
- 툴바: 좌측 **검색창(260, "검색어를 입력해주세요.")만** / 우측 **새로고침 아이콘 1개**(Excel 없음 — 015와 다름).
- 테이블 5컬럼: **배포영역**(파란 링크 텍스트 "미사용 (VM Ware)") · **타입**(청록 아이콘 + "VM Ware" 텍스트) · 당월 이용 금액 · 전월 청구 금액 · 전전월 청구 금액 — 전 컬럼 정렬 아이콘, 금액 셀 '원' suffix("1,000,000원").
- 체크박스·Row 선택 하이라이트 근거 없음(Clarifications: 링크만 이동, 선택 패널 없음). 페이징_세트(10 · 전체 326 · 1/58 — fixture 파생).

### R-1b. 상세 (10:114109)

- breadcrumb `CMP > 미터링/빌링 > 이용 금액 현황 > 상세`(마지막 "상세"), 타이틀 "이용 금액 현황 상세".
- **대상 카드**(shared ContentCard 헤더형): 헤더 "**미사용 (VM Ware)**"(배포영역 이름 + 괄호 타입) 안에 **요약 카드 5장 가로 배치**:
  - **당월 (2026. 03)** — 파란 배경(blue-500)·흰 텍스트. 상단 2열(이용 금액 (VAT 포함) / 보정 금액 (VAT 포함) — 세로 구분선), 하단 짙은 파랑 강조 박스: "청구 예상 금액 (VAT 포함)" + 큰 값 + "**전월 대비 ▲ 999,999,999원**".
  - **전월/전전월/3개월 전** — 회색 카드(gray 배경), 동일 2열 + 하단 흰 강조 박스. 전월은 ▲(빨강), 전전월은 ▼(파랑), **3개월 전은 증감 표시 없음**(값 부재 케이스).
  - **누적 (2026)** — 검정 카드·흰 텍스트, 2열 + 하단 짙은 회색 박스 "**누적 청구 금액 (VAT 포함)**" + 값(증감 없음).
  - 카드 제목 형식: `당월 (2026. 03)` / `누적 (2026)` — 기준월·연도는 fixture 권위값.
  - 증감 표기: "전월 대비" 텍스트 + **▲(빨강)/▼(파랑) 글리프** + 금액 — 색상+글리프+텍스트 병행(FR-013 충족 형태).
- **분석 영역**: 탭 6종 밑줄형(**탭_small = Tabs 기본 type 'primary'**) — 상세(활성)·자원별·가상서버별·일별·부서별·용도별. 아래 행: **월 범위 단일 필드 "YYYY-MM ~ YYYY-MM"**(캘린더 아이콘) 좌측 / 우측 **Excel + 새로고침** 아이콘.
- **차트**: 파란 **세로 막대 단일 시리즈**(범례 없음), x축 `YY.MM`(12.09~) 라벨, Tooltip = "**2025. 04 / 청구 금액 8,000,000원**"(기준값 헤더 + 계열명 '청구 금액' + 원화 값). 상세 탭 시리즈명 "청구 금액".

### R-1c. ⚠️ 스펙-Figma 차이·판정

1. **목록 새로고침 아이콘**: spec US7은 상세 분석 영역의 Excel·새로고침만 정의 — Figma 목록 툴바에 새로고침 존재. **Figma 기준 포함**(검색 초기화·1페이지 — 011~015 관례), 완료 보고 명시.
2. 월 범위 필드 구분자: Figma "`~`" vs DateField range 기본 "` - `"(설치본 상수) — placeholder는 지정 가능하나 표시 형식 구분자는 컴포넌트 고정. **기본(" - ") 유지**(컴포넌트 시각 재정의 금지 — 헌법 I), 사소한 차이로 기록.
3. "청구 예상 금액" 라벨만 Figma에 존재 — 확정 상태 라벨("확정 청구 금액")은 시안 부재. billingState가 'confirmed'면 라벨을 "확정 청구 금액"으로 전환(spec US4 문구 준수), 완료 보고 명시.
4. 타입 아이콘: 목록 타입 셀의 청록 아이콘 — 기존 asset(013 resource-vmware.svg 등)과 glyph 대조 후 불일치 시 **Figma 10:113885에서 원본 다운로드**(Clarifications: 이름만 같은 임의 아이콘 금지).

## R-2. innogrid-ui 컴포넌트 채택 (MCP + 설치본 교차 검증)

| 컴포넌트 | 채택 | 근거 |
|----------|------|------|
| SearchInput / IconButton(refresh) / Table(+useTableSort/useTablePagination, useClientPagination) | 채택 | 014/015 검증 완료 — 동일 사용. 선택 없음(useTableSelection 불필요 — Clarifications) |
| **DateField(type 'month' + isRange)** | 채택(월 범위) | **설치본 확정**: `type`이 BaseFieldProps에 있어 `RangeFieldProps`와 조합 가능, 런타임에 `isMonthPicker`+`selectsRange` 독립 분기·전용 `month-range` 스타일 클래스 존재. `onChange(([start, end]) => …)` **튜플** 페이로드. Select 2개 폴백 불필요(Clarifications 분기 해소) |
| Tabs(type 기본 'primary' — 탭_small 밑줄형) | 채택(분석 탭 6종) | Radix 기반 — 방향키 전환 내장(FR-023). labels 6개 무제약. value=String(index)/onValueChange(index) |
| **VerticalBarChart + CHART_COLORS** | 채택(분석 차트) | `@innogrid/ui/charts` 서브패스. 설치본: data/categoryKey/`valueKeys as const`/valueConfig `{label, color}`(**키가 name 아닌 label** — LineChart와 다름 주의)/categoryFormatter/valueFormatter(Y축·툴팁 공용)/showLegend/customTooltip/style. **BAR_CHART_COLORS는 존재하지 않음** — `CHART_COLORS.light[0]` 사용(MCP 문서의 "공통 팔레트(BAR_CHART_COLORS)" 표기는 내부 명칭). **repo 첫 사용** — 구현 시 렌더 확인. 기본 툴팁이 "카테고리 헤더 + label + valueFormatter 값"을 표시하므로 customTooltip 불필요(R-1b 툴팁 형태 충족) |
| Select | **불채택(월 범위 폴백)** | DateField month+isRange 지원 확정으로 폴백 불필요 |

- 요약 카드: MCP 검색 결과 **대응 컴포넌트 없음**(Card/StatCard/SummaryCard 전무 — 013 R-005 동일 결론). feature-local 직접 구현(R-4).
- MCP와 설치본 상충: BAR_CHART_COLORS 명칭 1건(위 기록) 외 없음.

## R-3. 기존 코드 선례

- **menuTree**: `/billing/usage-amount`(이용 금액 현황) 리프 존재 — 무수정, pageElements/pageHandles 1줄씩. 상세는 수동 라우트 1건(014/015 선례).
- **링크 셀**: `IpAddressTable` 확립 패턴 — `<span data-skip-row-click><button className="cursor-pointer truncate text-status-positive" onClick={…}>`. **셀 안에 react-router Link를 두지 않고 페이지가 navigate 콜백 소유**(repo 전 테이블 공통). 016 배포영역 링크 셀은 이 패턴 그대로(색상은 확립 링크 토큰 `text-status-positive` — Figma 파란 링크와 대응, blue-500은 링크 토큰이 아님).
- **타입 셀**: 013 `ResourceTypeCell`(아이콘 컨테이너 size-6 + size-4 img + 13px gray-600 텍스트) — 구조 재사용, 아이콘 asset은 R-1c-4 규칙.
- **차트 래핑**: resource-explorer `SeriesChart` — 서브패스 import, 고정 높이 래퍼 div(차트는 부모 채움 — height prop 없음), 카드 셸.
- **요약 카드 셸**: 015 `InvoiceSummaryCards` 로컬 카드(label 12px gray-600 + 값 우하단 강조)와 gpu-dashboard `SummaryCard` — feature-local 직접 카드가 repo 관례. 016은 Figma 시안(2열 + 하단 강조 박스 + 증감 라인)에 맞춘 공통 `MonthlySummaryCard`(variant: current/past — 색만 분기) + `CumulativeSummaryCard`.
- **월 문자열 헬퍼**: 015 `billingChargePresentation.ts`의 Date→'YYYY-MM'·정렬 timestamp·'YY.MM' 축 라벨 — **016 feature model에 동일 형태로 신설**(015는 feature 내부 모듈이라 cross-feature import 금지, shared 승격은 3번째 사용 시 검토 — 아키텍처 규칙 공통화 기준).
- **탭 페이지 골격**: 013 ResourceUsagePage — Tabs value=String(index), 콘텐츠 key로 상태 초기화. 016은 탭 전환 시 기간 필터 **유지**(Edge Case)라 key 재마운트 대신 상위 상태 유지 + 파생 필터.
- **읽기 전용 repository**: 013 동기 인터페이스(구독 없음 — CRUD 없음) — `listSummaries()`/`getDetail(scopeId)`.
- **Not Found·breadcrumb·Excel seam·고정 높이 grid 래퍼**: 011~015 확립 선례 그대로.

## R-4. 직접 구현 검증 (헌법 I 예외)

- **요약 카드 5종**: 디자인 시스템에 대응 컴포넌트 부재(MCP 검색 0건 + 설치본 export 전수 — R-2). 색상은 임의 hex 금지 — 기존 토큰(blue-500/gray 계열/white) 사용, 당월/과거월/누적은 **variant 분기 하나의 컴포넌트 쌍**(MonthlySummaryCard variant + CumulativeSummaryCard)으로 복제 금지(사용자 지시 7).
- **증감 표기(▲/▼)**: 디자인 시스템 아이콘 검토 후 부재 시 텍스트 글리프(▲/▼) + "전월 대비" 텍스트 — 색상 단독 금지(FR-013) 충족.
- **타입 아이콘 asset**: R-1c-4 규칙(기존 glyph 대조 → Figma 원본 다운로드).
- 차트·표·탭·검색·날짜는 전부 innogrid 컴포넌트 — 직접 구현 없음.

## R-5. 기간 필터 상태 설계

- 상태: `range: [DateValue, DateValue]`(월 단위, 초기 `[null, null]` = 전체 기간 — Figma placeholder 빈 상태 기준).
- `isInvalidRange(start, end) = start !== null && end !== null && start > end` — DateField range picker가 통상 역전을 방지하지만 **방어적 검증 유지**(FR-018): 오류 시 DateField `variant 'err'` + 보조 문구(색상 단독 금지), 차트는 마지막 유효 결과 대신 **빈 상태 + 오류 안내**로 잘못된 데이터 미표시(SC-005).
- 필터링: 월/일 기준 시리즈(상세·일별)만 기간 적용 — fixture 원본 불변, `useMemo` 파생(013 교훈). 분류형 시리즈(자원별·가상서버별·부서별·용도별)는 기간 메타(month)가 있으면 동일 적용, 없으면 전체 표시 — fixture가 포인트별 `month`를 제공해 모든 탭에 일관 적용(data-model).
- 새로고침: 기간 `[null, null]`·활성 탭 '상세' 복원(FR-022) — 분석 영역 로컬 상태만.

## R-6. 검증 도구

- 테스트 러너 없음 — `npm run lint` + `npm run build`(tsc -b) + quickstart.md 브라우저 시나리오(014/015와 동일).
