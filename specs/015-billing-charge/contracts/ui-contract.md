# UI Contract: 청구 금액

## C-1. Repository 경계 (FR-037)

- `BillingChargeRepository`(data-model.md) — 동기 7메서드 + subscribe. 인터페이스 타입으로만 소비, 단일 주입 지점 한 줄 교체.
- **권위값 불변**: usageAmount·vatAmount·finalAmount·Invoice.summary는 어떤 변경 경로에서도 재계산·수정 금지(R-6). 보정 합계만 model 순수 함수로 파생.
- 네트워크·polling·queryFn·실제 정산/업로드/다운로드/PDF/Excel 생성 금지.

## C-2. 목록 페이지 — BillingChargePage (`/billing/charge`)

- 툴바(BillingChargeToolbar): **청구 금액 확정(primary — 선택 없음/이미 확정이면 disabled)** · DateField(type 'month', 기본 placeholder YYYY-MM) · 구분선 · SearchInput(240) / 우측 Excel asset 버튼(aria-label '청구 금액 Excel 내보내기', no-op seam) + IconButton refresh.
- 표(BillingChargeTable): 8컬럼 — 배포영역·청구 년월·이용 금액·보정 금액·부가세·실 청구 금액·상태·청구서 상세 보기. 금액 셀은 `formatKrwUnit`("2,651,400,000원"), accessorFn은 number(보정 금액은 signed 합계), 청구 년월 accessorFn은 timestamp. 상태는 라벨 텍스트(미확정/확정). 값 없음 "-"(FR-002). 마지막 컬럼: 정렬 없음, **`data-skip-row-click` 래퍼 안 '청구서 보기' Button(secondary·small)** → `navigate(/billing/charge/:id/invoice)` — Row 선택 불변(FR-014, R-2 하드코딩 문자열). 내부 useTableSort/useTablePagination(useClientPagination), 고정 높이 grid 래퍼, pageResetKey.
- 필터: 월+검색 AND 사전 필터(useMemo, 대소문자 무시), 조건 변경 시 1페이지(FR-007), 0건 '검색 결과가 없습니다.'/전체 없음 '청구 금액이 없습니다.' 구분, 선택 제외 시 해제(FR-008).
- 선택: 단일 rowSelection·재클릭 유지(FR-009, 014 패턴).
- 새로고침: 월·검색·정렬·페이지·선택 초기화(toolbarKey/tableKey 재마운트).

## C-3. 하단 패널 — BillingChargeBottomPanel

- 선택 시에만 렌더, **`key={chargeId}` 재마운트**(탭 '상세' 복귀 + 보정 상태 초기화 — FR-010). Tabs(labels ['상세','금액 보정']) + absolute 우측 '상세 보기' Button(tertiary) → `/billing/charge/:chargeId`(FR-013).
- 상세 탭: BillingChargeSummary — shared KeyValueTable(fullWidthLastRow) 배포영역/청구 년월·이용 금액/보정 금액(파생)·부가세/실 청구 금액·상태(FR-011).
- 금액 보정 탭: BillingAdjustmentPanel(C-4).

## C-4. 금액 보정 패널 — BillingAdjustmentPanel (하단 탭·상세 페이지 공용)

- 툴바: 생성(primary)·편집·삭제(secondary — 보정 미선택 시 disabled) · 구분선 · SearchInput(사유 부분 일치) / 우측 IconButton refresh(패널 로컬 초기화). **확정 청구면 생성·편집·삭제 모두 disabled**(FR-025).
- 표(BillingAdjustmentTable): 금액(signed 표시 `-2,000원`/`2,000원`, accessorFn signed number)·사유·파일(정렬 없음 — spec 우선 R-1e-3). 파일 셀: 첨부 있으면 '다운로드' Button(secondary·small, no-op seam — FR-034), 없으면 "-". 내부 훅 + useClientPagination + 고정 높이, 단일 선택·재클릭 유지.
- 생성/편집 Modal(BillingAdjustmentFormModal): width 720, title '금액 보정 생성'/'금액 보정 편집', discriminated union `{mode:'create'} | {mode:'edit'; target}`. 필드: **금액*** = Select(방향 +/-, width 56) + NumberField(unit '원'·min 1·size medium·width 140) / **사유*** = Textarea / **첨부 파일** = FileInput(files·onAddFile·onDeleteFile·onError, multiple false, extensions [] — 임의 제한 금지). `buttonDisabled = !isAdjustmentDraftSubmittable`. edit 프리필: 방향·금액·사유·기존 첨부 메타(FR-032). 조건 마운트로 닫힘 시 상태 폐기.
- 삭제(BillingAdjustmentDeleteDialog): AlertDialog type 'error'·'삭제'/'취소', 확정 시 removeAdjustment + 보정 선택 초기화(FR-033).

## C-5. 확정 — BillingConfirmDialog

- AlertDialog **type 'info'**·title '청구 금액 확정'·confirmButtonText '확정'·cancelButtonText '취소'(Figma 시안 부재 — R-3 결정). 본문에 배포영역·청구 년월 인용.
- 확정 → `confirmCharge(id)` — 상태만 변경, 재확정 불가(버튼 disabled/미표시), 취소 무변화(FR-025).

## C-6. 상세 페이지 — BillingChargeDetailPage (`/billing/charge/:chargeId`)

- 수동 라우트, handle breadcrumb `['CMP','미터링/빌링','청구 금액','상세']`·title '청구 금액 상세'(Figma 26:79216).
- **미확정일 때만** '청구 금액 확정'(primary) 버튼(FR-024) → C-5 다이얼로그.
- ContentCard('상세 정보') > BillingChargeSummary(FR-022). 아래 **BillingAdjustmentPanel 재사용**(Figma 기준 — R-1e-1, 탭 라벨 '금액 보정' 단일).
- 미존재 chargeId: '존재하지 않는 청구 금액입니다.' + 목록 Link(FR-023). useSyncExternalStore 구독 — 세션 변경 즉시 반영.

## C-7. 청구서 페이지 — BillingInvoicePage (`/billing/charge/:chargeId/invoice`)

- 수동 라우트, handle breadcrumb `['CMP','미터링/빌링','청구 금액','청구서']`·title '청구서'(FR-015).
- ContentCard형 '청구서' 카드 안: `bg-gray-10` 바탕 + 우상단 **PDF·Excel asset 버튼**(aria-label, named no-op seam — FR-021) + 종이 카드(`mx-auto max-w 문서 폭·bg-white·shadow` — 012 ReportPreview 골격).
- InvoiceSummaryCards: 제목 3줄(`{YYYY}년 {M}월 / 클라우드 서비스({배포영역}) / 청구서`) + 보정 금액(파생)·이용 금액·VAT 카드 + **총 합계 (VAT 포함)** 파란 강조 카드(권위값 — FR-016).
- InvoiceDepartmentTable: semantic table(부서명·서버(수량)·카탈로그·CPU·Memory·Disk·합계(원)) + **Total 합계 행**(표시 전용 합산) + 빈 상태(FR-017/020).
- InvoiceDetailTable: **3단 복합 헤더 semantic table**(rowspan/colspan — R-4) + 빈 상태(FR-018/020).
- InvoiceHistoryChart: `@innogrid/ui/charts` LineChart — data 12개월, categoryKey 'month', valueKeys ['amount'], valueConfig color `CHART_COLORS.light[0]`·showSymbol false, valueFormatter 천 단위, showLegend false, 고정 높이 박스(012 선례). history 없으면 빈 상태(FR-019/020). 직접 SVG 금지.
- 미존재 chargeId: 안내 + 목록 Link.

## C-8. 라우팅 요약

| 경로 | 방식 | breadcrumb |
|------|------|-----------|
| `/billing/charge` | pageElements/pageHandles(기존 menuTree 리프 — 무수정) | CMP > 미터링/빌링 > 청구 금액 |
| `/billing/charge/:chargeId` | 수동 라우트 | … > 청구 금액 > 상세 |
| `/billing/charge/:chargeId/invoice` | 수동 라우트 | … > 청구 금액 > 청구서 |

- LNB 활성은 useMenuActivation prefix 매칭 자동.

## C-9. 접근성·표시 규칙 (FR-035/036)

- 청구서 보기·다운로드·Excel/PDF/refresh 버튼에 accessible name. 청구서 보기는 Row 선택과 분리(`data-skip-row-click`).
- Modal 제목·포커스 트랩·닫기(innogrid 내장). 방향 Select·금액 NumberField·사유 Textarea에 연결 label(aria-label 포함).
- 상태·오류는 텍스트+버튼 상태 병행(색상 단독 금지). 금액 표시 `formatKrwUnit`, 값 없음 "-".

## C-10. 금지 사항

- 네트워크·polling·XLSX/PDF 생성·실제 업로드/다운로드·임의 원격 URL·신규 패키지.
- 권위값 재계산(실 청구 금액·VAT), 음수 직접 입력, 0원 보정, 확정 취소, 임의 확장자 제한.
- Figma 코드 복사, 미검증 innogrid API, 직접 SVG 차트, echarts 직접 사용, 건수 하드코딩.
- 기존 feature·menuTree 수정(router.tsx 등록 제외).
