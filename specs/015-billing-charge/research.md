# Research: 청구 금액 UI

조사일: 2026-09-03. Figma 4개 노드(전체 스크린샷 + 목록/보정 Modal metadata) + innogrid-ui MCP(스냅샷 2026-08-27)/설치본(@innogrid/ui@0.0.54 .d.ts·dist 런타임) + 기존 코드 선례(005/011/012/013/014). Figma fileKey: `PuiZBVgfA7nUCKunjFessY`.

## R-1. Figma 조사

### R-1a. 목록 (10:108733)

- breadcrumb `CMP > 미터링/빌링 > 청구 금액`, 타이틀 "청구 금액". LNB 청구 금액 활성.
- 툴바: 좌측 **청구 금액 확정(primary)** + **월 선택 캘린더 필드**(표시 `2026-02` — DateField type 'month' 형태) + 구분선 + 검색창(240, "검색어를 입력해주세요.") / 우측 Excel·새로고침 아이콘 32px(011~014 동일 원본).
- 테이블 8컬럼: **배포영역 · 청구 년월 · 이용 금액 · 보정 금액 · 부가세 · 실 청구 금액 · 상태 · 청구서 상세 보기**. 앞 7컬럼 정렬 아이콘, 마지막 컬럼은 정렬 없음 + Row별 **"청구서 보기" 버튼**(secondary 소형).
- **금액 셀은 "2,651,400,000원"처럼 셀 안에 '원' suffix 포함 표시**(014는 헤더 (원) — 화면별 차이 확인).
- 상태 셀: **plain text**("미확정") — Badge 아님.
- 선택 행 파란 하이라이트, 페이징_세트(10 · 전체 326 · 1/58 — fixture 파생).
- 하단 패널(금액 보정 탭 활성 예시): 탭 **상세/금액 보정** + 우측 **상세 보기** tertiary 버튼. 금액 보정 탭 = 자체 툴바(생성 primary·편집/삭제 secondary 비활성·구분선·검색창) + 우측 **refresh만**(Excel 없음) + 표(금액·사유·파일 3컬럼, 파일 셀 "다운로드" 버튼) + 페이징_세트.

### R-1b. 청구서 (10:111216)

- breadcrumb `CMP > 미터링/빌링 > 청구 금액 > 청구서`, 타이틀 "청구서".
- **"청구서" 카드**(shared ContentCard 헤더형) 안: 회색 바탕(gray-10) + 우상단 **PDF·Excel 아이콘 버튼 2개** + 중앙 **흰 문서 카드**(인쇄형 — 012 ReportPreview 골격과 동일 구조).
- 문서 헤더: 좌측 3줄 제목 "**2026년 2월 / 클라우드 서비스(Openstack-GPU) / 청구서**"(청구 년월 + 배포영역), 우측 요약 카드 3개(보정 금액·이용 금액·VAT) + 아래 **파란 테두리 총 합계 (VAT 포함)** 카드(파란 큰 숫자).
- **부서별 요약 표**: 부서명·서버(수량)·카탈로그(원)·CPU(원)·Memory(원)·Disk(원)·합계(원) + **Total 합계 행**(볼드).
- "• 상세 내역" **복합 헤더 표**(3단): 부서명·서버명(rowspan) + 카탈로그 그룹[카탈로그(이름/단가)·CPU(vCore/단가)·Memory(GB/단가)·기간(시간)·Disk(GB/단가)·기간(시간)] + 비용 그룹[카탈로그·CPU·Memory·Disk·합계] — **rowspan/colspan 필수 → semantic table 확정**(R-4).
- "• 최근 1년간 청구 금액" 라인 차트(월 축).

### R-1c. 상세 (26:79216)

- breadcrumb `CMP > 미터링/빌링 > 청구 금액 > 상세`(마지막 라벨 "상세"), 타이틀 "청구 금액 상세".
- 타이틀 아래 **청구 금액 확정(primary)** 버튼.
- 상세 정보 카드: 테이블_좌우 — 배포영역/청구 년월 · 이용 금액/보정 금액 · 부가세/실 청구 금액 · **상태(마지막 홀수 행, 값이 전체 폭)** → shared KeyValueTable `fullWidthLastRow`.
- **아래에 금액 보정 관리 영역 존재**: 탭 '금액 보정' 단일 + 목록과 동일한 툴바/표/페이징.

### R-1d. 보정 생성 Modal (26:80104 — metadata 확정)

- 너비 **720**, 타이틀 "금액 보정 생성", X 닫기.
- **금액*** 행: 방향 드롭다운 **56×32**("+") + 금액 입력 **140×32**(값 + 우측 '원' — NumberField size medium·unit '원').
- **사유*** : Textarea(전체 폭 664, 높이 ~80).
- **첨부 파일**(필수 아님): "파일 업로드" 버튼(FileInput).
- 푸터: 취소(secondary)·생성(primary, 비활성 상태 표현) 중앙.

### R-1e. ⚠️ 스펙-Figma 충돌·더미 판정

1. **상세 페이지의 금액 보정 관리 영역**: spec US6/FR-022는 필드 표시만 정의했으나 Figma 26:79216에 보정 툴바+표가 존재. **Decision: Figma 기준으로 상세 페이지에도 BillingAdjustmentPanel을 재사용**해 포함한다(화면 표현은 Figma가 기준 — 헌법 I). 완료 보고에 스펙 보강 필요를 명시.
2. **확정 버튼**: Figma 상세 샘플은 상태 "확정"인데도 확정 버튼이 표시됨 — 더미 상태 조합으로 판단. **Clarifications(FR-024/025)가 우선**: 미확정에서만 표시, 확정 청구는 보정 CRUD 비활성.
3. 보정 표 파일 컬럼에 정렬 아이콘이 보이나 spec FR-026은 금액·사유만 정렬 — **spec 우선**(파일 컬럼 enableSorting false).
4. 보정 금액 셀 표기: Figma 샘플 "2,000원"(증액). 감액 표기는 샘플 부재 — **"-2,000원"(부호 표기)로 가정**, 완료 보고에 명시.

## R-2. innogrid-ui 컴포넌트 채택 (MCP + 설치본 교차 검증)

| 컴포넌트 | 채택 | 근거 |
|----------|------|------|
| Button / SearchInput / IconButton(refresh) / Table(+3 훅) / Modal / AlertDialog(type 'error') / Tabs | 채택 | 014 R-2에서 전부 검증 완료 — 동일 사용 |
| **DateField(type 'month')** | 채택(월 필터) | 설치본 `DateType = 'month'\|'date'\|'datetime'` + 번들 기본값 `{format:'yyyy-MM', placeholder:'YYYY-MM'}` 확인 — placeholder/format 재정의 불필요. 단일 모드는 `startDate`+`onChange(Date\|null)`. **repo 내 첫 사용**(선례 없음 — 구현 시 렌더 확인) |
| **NumberField(unit '원', min 1)** | 채택(보정 금액) | 014 검증 완료. Figma 140×32 → **size 'medium'**·customSize width 140. 빈 입력=0 보고(014 확정) → min 1 + `isValidAdjustmentAmount`(정수·>0)가 차단 |
| **Select** | 채택(증감 방향) | react-select 기반 — options는 `{value,label}` 객체, `customSize {width:56}`(Figma 56×32). variant 'err' 지원. Figma가 드롭다운이므로 RadioGroupButton 대신 Select |
| **Textarea** | 채택(사유) | value/onChange/variant 'err'/customSize — 005 TopologyCreateModal 실사용 |
| **FileInput** | 채택(첨부) | 설치본 `FileInputProps<T>`: `files: (File & T)[]`·onAddFile·onDeleteFile({file,fileIndex})·onError({errorFiles,errorMessage})·onClickFileDownload(제공 시 파일명 클릭 다운로드)·extensions(빈 배열=전체 허용 — Clarifications: 임의 제한 금지)·multiple(기본 false). 선례: TopologyCreateModal. accept·크기 제한 prop 없음 |
| **LineChart + CHART_COLORS** | 채택(최근 1년 차트) | **`@innogrid/ui/charts` 서브패스**(main.d.ts에 없음 주의). props: data/categoryKey/valueKeys/valueConfig{name,color,showSymbol}/valueFormatter/showLegend(기본 true — 단일 계열이라 false)/style. `CHART_COLORS: Record<ChartTheme, readonly string[]>` — repo 관례 `CHART_COLORS.light[0]`. 선례: 012 ReportChartCard(고정 높이 박스 래핑). 직접 SVG·echarts 직접 사용 금지(gpu ScatterChart는 문서화된 예외) |
| Badge | **불채택(상태 컬럼)** | Figma 상태 셀이 plain text("미확정") — Badge 시각이 아님. 텍스트 렌더 + 상태 라벨 매핑(presentation) |

- **Table `data-skip-row-click`**: 설치본 런타임 검증 — `dist/components/table/constant.d.ts`의 `SKIP_ROW_CLICK_ATTR = "data-skip-row-click"`, main.js row 클릭 핸들러가 `closest('[data-skip-row-click]')`(내부 포함) 시 onClickRow·선택을 건너뜀. **상수가 public export가 아니므로 문자열을 셀 래퍼에 직접 지정**한다. repo 내 첫 사용.
- MCP와 설치본 상충: 없음.

## R-3. 기존 코드 선례

- **menuTree**: `/billing/charge`(청구 금액) 리프 존재(menuTree.ts:86) — **무수정**, pageElements/pageHandles 1줄씩. 상세·청구서는 `...leafRoutes` 뒤 수동 라우트 2건(011/014 선례).
- **목록 페이지 골격**: 014 PricePolicyPage — useSyncExternalStore 구독, 단일 선택 + `setRowSelectionKeepingCurrent`(재클릭 유지), filtered useMemo(pageIndex 리셋 방지), 검색 제외 시 useEffect 선택 해제, pageResetKey, toolbarKey/tableKey 재마운트 새로고침, FormModal/DeleteDialog 조건 마운트.
- **가변 repository**: 014 fixturePricePolicyRepository(012 계열) — module `let` + `Set<listener>` + emitChange, 참조 안정 listCharges, 단일 주입 지점.
- **하단 다중 탭 패널**: alarm `PolicyBottomPanel` — Tabs + absolute 상세 보기, 탭 콘텐츠 `pt-4` 래퍼. 보정 탭 같은 "자체 툴바+표" 패널은 `AlarmHistoryPanel` 선례(자체 필터 상태·refresh 리셋·`grid h-[560px]` 고정 높이). **선택 변경 시 초기화는 패널 `key={chargeId}` 재마운트**(Tabs 기본 탭='상세' 복귀 포함 — Clarifications).
- **문서형 청구서**: 012 `ReportPreview` — 헤더 바(h-11) + PDF/Excel **asset 버튼**(IconButton 미사용 선례) + `bg-gray-10 p-6` 바탕 + `mx-auto max-w-[960px] bg-white px-12 py-14 shadow-sm` 종이 카드 + 섹션 semantic table(+"문서 흐름의 정적 표라 semantic table" 사유 주석) + `ReportEmptyState` 섹션별 빈 상태 + named no-op export seam. **015 청구서의 직접 골격**.
- **Badge 셀 선례**(참고): LogTable `LogResultBadge` — 채택 안 하나 상태 텍스트 매핑 모듈 패턴은 동일하게 사용.
- **삭제/확정 다이얼로그**: 012/014 Dialog(`target === null → null`, type 'error'). 확정은 파괴적 동작이 아니므로 **type 'info'** 검토 — AlertDialog type은 'error'|'success'|'info'. Figma에 확정 다이얼로그 시안 없음 → **type 'info' + confirmButtonText '확정'**으로 결정(완료 보고 명시).
- **RadioGroupButton**: 선례 있으나 Figma가 드롭다운(56px)이므로 미사용.
- **Excel/PDF asset**: excel.svg(011~014), pdf 아이콘은 012 integrated-report assets 확인 후 복사(부재 시 Figma 10:111216에서 다운로드).

## R-4. 소형·문서 표 — innogrid Table 불채택 검증 (사용자 지시 9)

- **청구서 표 2개(부서별 요약·상세 내역)**: 상세 내역은 3단 복합 헤더(rowspan/colspan)와 Total 합계 행이 필요 — innogrid Table(ColDef 평면 헤더·가상 스크롤·고정 높이·페이지네이션)로 표현 불가/부적합. 012 ReportOverviewSection들이 동일 이유로 semantic table을 채택한 확립 선례. **Decision: 청구서 표는 semantic `<table>`(012 스타일 토큰: `w-full table-fixed border-collapse text-[13px]`, thead `bg-gray-10`)**, 빈 상태는 ReportEmptyState 패턴의 로컬 컴포넌트.
- **목록·보정 표는 innogrid Table 채택**(정렬·페이지네이션·선택 필요) — 보정 표도 Figma에 페이징_세트가 있어 Table + useClientPagination.
- **상세/하단 기본 정보**: shared KeyValueTable(fullWidthLastRow — 상태 행) 재사용.

## R-5. 보정 입력 상태 설계

- Draft: `direction: 'increase' | 'decrease'`(기본 'increase' — Figma 초기 '+'), `amount: number`(NumberField — 빈 값은 0으로 보고됨, 014 확정), `reason: string`, `attachment: File | BillingAttachment | null`.
- 검증 순수 함수(`billingAdjustmentValidation.ts`): `isValidAdjustmentAmount = Number.isInteger(v) && v > 0`(0원 불허 — Clarifications, 서버 규칙 대비 함수 분리), `isAdjustmentDraftSubmittable = 유효 금액 && reason.trim() !== ''`. 첨부는 검증 무관(선택).
- `signedAmount(direction, amount)` 파생 — 저장·정렬·표시는 부호 있는 정수, 입력은 방향+절댓값 분리(음수 직접 입력 없음).
- 확정 청구: 보정 툴바 생성·편집·삭제 disabled(FR-025). 목록 확정 버튼은 선택 없음/확정됨이면 disabled.

## R-6. 금액 권위값·파생값 경계 (Clarifications)

- `usageAmount`·`vatAmount`·`finalAmount`·Invoice.summary는 **fixture 권위값** — 보정 CRUD·확정이 절대 재계산하지 않는다.
- **보정 금액(목록 컬럼·상세 필드·청구서 요약 카드)만** `sumSignedAmounts(adjustments)` 파생.
- repository 인터페이스가 권위값(charge 필드)과 파생값(adjustments 기반 model 함수)을 구분 — 파생 계산은 `billingChargePresentation.ts`의 순수 함수.

## R-7. 검증 도구

- 테스트 러너 없음 — `npm run lint` + `npm run build`(tsc -b) + quickstart.md 브라우저 시나리오(014와 동일).
