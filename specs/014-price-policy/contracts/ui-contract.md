# UI Contract: 가격 정책

## C-1. Repository 경계 (FR-023)

- `PricePolicyRepository`(data-model.md) — 동기 6메서드 + subscribe. 페이지는 인터페이스 타입으로만 소비, 단일 주입 지점 한 줄 교체.
- 네트워크·polling·React Query queryFn 금지. 건수·페이지 수·이름 생성은 fixture 파생. 새로고침 영속화 없음.

## C-2. 목록 페이지 — PricePolicyPage (`/billing/price-policy`)

- 툴바(PricePolicyToolbar): 생성(primary) · 편집(secondary) · 삭제(secondary) — 편집·삭제는 `disabled={!hasSelection}`(FR-006) / 구분선 / SearchInput(240, "검색어를 입력해주세요.") / 우측 Excel asset 버튼(aria-label '가격 정책 Excel 내보내기', no-op seam) + IconButton refresh.
- 표(PricePolicyTable): 7컬럼 — 이름·vCore (원)·메모리 (원)·디스크 (원)·적용일·생성자·생성 일시. 가격 셀은 `formatKrw`(천 단위 콤마) 표시 + `accessorFn`은 number 반환(숫자 정렬 — FR-003/SC-003), 날짜 컬럼 accessorFn은 timestamp 반환. 값 없음 "-"(FR-002). 내부 useTableSort/useTablePagination(useClientPagination), 고정 높이 grid 래퍼, pageResetKey로 검색 적용·초기화 시 1페이지(FR-005).
- 선택: 단일 rowSelection, 재클릭 유지(setRowSelectionKeepingCurrent — FR-006). Row 클릭은 선택만 수행(상세 이동 없음). 검색 제외·삭제 시 선택·패널 해제(FR-009).
- 빈 상태: 전체 없음 '가격 정책이 없습니다.' / 검색 0건 '검색 결과가 없습니다.'(Edge Case 구분).
- 생성 완료 시 새 정책 선택 + 하단 패널 표시(FR-013).
- 새로고침: 검색·정렬·페이지·선택 초기화(toolbarKey/tableKey 재마운트 — FR-020).

## C-3. 하단 패널 — PricePolicyBottomPanel

- 선택 시에만 문서 흐름 렌더. Tabs(labels ['상세']) + 우측 absolute '상세 보기' Button(color tertiary) → `navigate('/billing/price-policy/' + id)`(FR-008).
- 내용 = PricePolicyDetailContent(공용): ① KeyValueTable — 이름·적용일 / 생성자·생성 일시 ② ResourcePriceTable(자원 구분·단위·1시간당 가격 (원, VAT 별도)) ③ CatalogPriceTable(카탈로그 이름·1시간당 가격 (원, VAT 별도)) — semantic table 42px 행(R-4).

## C-4. 생성/수정 Modal — PricePolicyFormModal

- Modal size {width:720}, title '가격 정책 생성'/'가격 정책 편집', buttonTitle '생성'/'확인', subButton 취소(secondary), 조건 마운트(`{mode:'create'} | {mode:'edit'; target}`).
- **이름 입력 없음**(FR-010). 필드: 적용일 라벨(13px SemiBold + 빨간 필수 마크) + DateField(단일 date, placeholder YYYY-MM-DD, width 234) / ResourcePriceEditor(3행) / CatalogPriceEditor(3행).
- 가격 입력(PriceInput): **NumberField size 'small'·customSize width 140·unit '원'·min 0** — 증감 버튼 자동 숨김(NUM-LAYOUT-UNIT). 유효하지 않으면 variant 'err'. label 연결(id + 행 라벨, FR-021).
- 유효성: `isDraftSubmittable` → `buttonDisabled`. 0은 유효, 음수·소수·비숫자·빈 값·적용일 미입력 → 비활성(FR-011/012). 과거 날짜·기간 충돌 검증 없음(FR-012).
- create: 가격 6개 기본값 0. edit: 기존 적용일·가격 프리필, 저장 시 updatePolicy(이름 불변 — FR-016).
- 제목·포커스 트랩은 Modal 내장(title prop — FR-021). 원 단위·VAT 별도는 표 헤더 문구로 표시(FR-011).

## C-5. 삭제 — PricePolicyDeleteDialog

- AlertDialog `type 'error'`, title '가격 정책 삭제', confirmButtonText '삭제', cancelButtonText '취소', 본문에 정책 이름 인용(012 선례). 취소 시 무변화.
- 목록: 확정 → removePolicy + 선택·패널 초기화. 상세 페이지: 확정 → removePolicy + `/billing/price-policy` 이동(FR-019).

## C-6. 상세 페이지 — PricePolicyDetailPage (`/billing/price-policy/:policyId`)

- 라우트: `...leafRoutes` 뒤 수동 등록, handle breadcrumb `['CMP','미터링/빌링','가격 정책','가격 정책 상세']`·title '가격 정책 상세'(011 선례).
- 편집(secondary)·삭제(secondary) 버튼 + ContentCard('상세 정보') 안 PricePolicyDetailContent(FR-014).
- useSyncExternalStore 구독 — 세션 내 수정 즉시 반영. 미존재 policyId: 안내 문구 '존재하지 않는 가격 정책입니다. …' + 목록 Link(FR-015, 011/005 선례).
- 편집은 동일 FormModal(edit) 재사용(FR-016).

## C-7. 라우팅 요약

| 경로 | 방식 | breadcrumb |
|------|------|-----------|
| `/billing/price-policy` | pageElements/pageHandles(기존 menuTree 리프 — 무수정) | CMP > 미터링/빌링 > 가격 정책 |
| `/billing/price-policy/:policyId` | 수동 라우트 + handle | CMP > 미터링/빌링 > 가격 정책 > 가격 정책 상세 |

## C-8. 접근성·표시 규칙

- 가격 입력마다 연결된 label + 단위 '원'(FR-021). 오류는 variant 'err' + 버튼 비활성(색상 단독 금지 — FR-022).
- Row 선택·상세 보기·편집·삭제 키보드 조작 가능, 아이콘 버튼 accessible name(FR-022).
- 가격 표시 `formatKrw`(정수·천 단위 콤마), 값 없음 "-", 적용일 `YYYY-MM-DD`·생성 일시 `YYYY-MM-DD HH:mm:ss`(R-1d).

## C-9. 금지 사항

- 네트워크·polling·XLSX 생성·파일 다운로드·신규 패키지.
- Figma 코드 복사, 미검증 innogrid API, 이름 Input 추가, 자원/카탈로그 추가·삭제 UI, 문자열 통화 계산, 표시 문자열 정렬, 건수 하드코딩.
- 기존 feature·menuTree 수정(router.tsx 등록 제외).
