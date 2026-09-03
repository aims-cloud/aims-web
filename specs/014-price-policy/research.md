# Research: 가격 정책 UI

조사일: 2026-09-03. Figma 3개 노드(전체 스크린샷 + 목록/Modal metadata + Modal design context) + innogrid-ui MCP(스냅샷 2026-08-27)/설치본(@innogrid/ui@0.0.54 .d.ts) + 기존 코드 선례(005/011/012/013). Figma fileKey: `PuiZBVgfA7nUCKunjFessY`.

## R-1. Figma 조사

### R-1a. 목록 (10:104015)

- breadcrumb `CMP > 미터링 / 빌링 > 가격 정책`, 타이틀 "가격 정책".
- 툴바(10:104025): 좌측 **생성(primary) · 편집(secondary) · 삭제(secondary)** 버튼(높이 32) + 세로 구분선 + **검색창**(240, placeholder "검색어를 입력해주세요.") / 우측 **Excel·새로고침 아이콘 32px** 2개(10:104607) — 011~013과 동일 원본.
- 테이블(10:104035): 7컬럼 — **이름 · vCore (원) · 메모리 (원) · 디스크 (원) · 적용일 · 생성자 · 생성 일시**, 전 컬럼 정렬 아이콘, 체크박스 없음(행 클릭 하이라이트 단일 선택). 행 42px. 선택 행 파란 배경.
- 페이징_세트: 크기 10 · 전체 326 · 1/58 — **fixture 건수로 계산**(FR-004, 하드코딩 금지).
- 하단 상세 패널(10:104978): **탭_small 1개("상세")** + 우측 **"상세 보기" tertiary 버튼**(10:104981) / 아래로 ① 기본 정보 **테이블_좌우**(이름·적용일 / 생성자·생성 일시 — 2쌍×2행) ② **자원 가격 표** 3컬럼(자원 구분·단위·1시간당 가격 (원, VAT 별도)) 3행 ③ **카탈로그 가격 표** 2컬럼(카탈로그 이름·1시간당 가격 (원, VAT 별도)) 3행. 문서 흐름(오버레이 아님).

### R-1b. 생성 Modal (10:106006 — design context 확정)

- 너비 **720**, 라운드 8, 우상단 X, 타이틀 "**가격 정책 생성**"(20px Bold).
- **정책 이름 입력 없음** — Clarifications 확정과 일치(입력 필드는 적용일 1개뿐).
- **적용일**: 라벨 13px SemiBold + 빨간 필수 마크(14px), 캘린더 필드 **234×32**, placeholder `YYYY-MM-DD`(date 단일).
- **자원 가격 표**: 3등분 컬럼(자원 구분/단위/1시간당 가격 (원, VAT 별도)), 행 42px, 헤더 상하 border gray-100(#cfcfcf), 행 구분 gray-25(#f2f2f2). 행: Vcore·1 Core / 메모리·1 GB / 디스크·1 GB.
- **카탈로그 가격 표**: 이름(flex)/가격(220px 고정) 2컬럼. 행: Rocky catalog 01 / CentOS_7.9(기본OS) / RedHat8(64bit).
- **가격 입력 셀**: **140×28 박스**, 좌측 값(기본 표시 0) + **우측 보조 텍스트 "원"**, 증감 버튼 없음 → innogrid **NumberField size 'small' + unit '원'** 규격과 일치(R-2).
- 푸터: 중앙 정렬 **취소(secondary) · 생성(primary)** — 생성 비활성 색 `#d4e8ff`(primary/disabled 토큰) 상태로 그려짐 → 유효성 미충족 시 buttonDisabled 표현과 일치.

### R-1c. 상세 페이지 (10:107057)

- breadcrumb `CMP > 미터링 / 빌링 > 가격 정책 > 가격 정책 상세`, 타이틀 "가격 정책 상세".
- 타이틀 아래 **편집(secondary) · 삭제(secondary)** 버튼.
- **"상세 정보" 카드**(shared ContentCard 형태) 안에 ① 기본 정보 테이블_좌우(이름·적용일 / 생성자·생성 일시) ② 자원 가격 표(3컬럼·3행) ③ 카탈로그 가격 표(2컬럼·3행) — 하단 패널과 동일 구성이라 **PricePolicyDetailContent로 공용화**.

### R-1d. ⚠️ 적용일 표시 형식 — Figma 샘플 vs 입력 단위

- Figma 목록·상세 샘플은 적용일을 `2025-10-20 16:52:37`(datetime)로 표기하지만, 생성 Modal의 적용일 입력은 **date 단일(YYYY-MM-DD)**.
- 샘플 행 전체가 이름 "test"·동일 시각 반복인 명백한 더미 데이터로, 적용일에 생성 일시와 같은 문자열을 복붙한 것으로 판단.
- **Decision**: `effectiveDate`는 입력 단위인 **`YYYY-MM-DD`로 저장·표시**한다(fixture 시드도 date-only로 통일). 생성 일시는 `YYYY-MM-DD HH:mm:ss` 유지. 완료 보고에 차이를 명시해 사용자가 뒤집을 수 있게 한다.

## R-2. innogrid-ui 컴포넌트 채택 (MCP + 설치본 .d.ts 교차 검증)

| 컴포넌트 | 채택 | 근거 |
|----------|------|------|
| Button | 채택(생성 primary/편집·삭제 secondary/상세 보기 tertiary) | color 5종·disabled 검증. 선택 전 편집·삭제 `disabled` |
| SearchInput | 채택(이름 검색) | value/onChange/onSearch(Enter) — 011~013 실사용 |
| IconButton | 채택(refresh) | icon union에 'refresh' 포함. Excel은 asset 버튼 선례 유지(R-3) |
| Table | 채택(목록 전용) | ColDef/totalCount/getRowId/정렬/useClientPagination/rowSelection/emptyMessage — 005~013 실사용. 가상 스크롤 → 고정 높이 grid 래퍼 필요(008 선례) |
| useTableSort / useTablePagination / useTableSelection | 채택 | 설치본 시그니처 확인: `{sorting,setSorting,initializeSort}` / `{pagination,setPagination,initializePagination}`(initialState {pageIndex,pageSize}) / `{rowSelection,setRowSelection,initializeSelection}` |
| Modal | 채택(생성/수정) | isOpen/title/onRequestClose/size {width:720}/action/buttonTitle/buttonDisabled/subButton — 005 FormModal 선례. footer prop 없음 → 주 버튼은 action+buttonTitle, 취소는 subButton |
| DateField | 채택(적용일 — isRange 미사용, type 'date') | `startDate: Date\|null`, `onChange(date: DateValue)`. **required·errMessage prop 없음** → 필수 문구는 호출부 렌더(013 선례), 오류 테두리는 `variant 'err'` |
| **NumberField** | **채택(가격 입력)** | **MCP 명세 확정**: `unit` 제공 시 우측 단위 텍스트 표시+증감 버튼 숨김(NUM-LAYOUT-UNIT/STEP-CTRL) — Figma 140×28 "값+원" 박스와 일치. `value: number`/`onChange(id, value)`/`min`/`variant 'err'`/`errMessage`/`customSize`. 유효성 판단은 호출부 책임(NUM-INTERACTION-ENTRY). 통화 포맷(천 단위)은 비권장 항목 → 입력은 소수 없는 plain 숫자(Figma도 콤마 없음), 표시 포맷은 presentation 모듈 책임 |
| AlertDialog | 채택(삭제 확인) | `type 'error'` + confirmButtonText '삭제'/cancelButtonText '취소'(012 선례). **variant prop 없음** — negative는 Button 전용 |
| Tabs | 채택(하단 패널 '상세' 단일 탭) | labels/components. 우측 버튼 슬롯 없음 → absolute 배치(005 NetworkZoneBottomPanel 선례) |
| BreadCrumb | 간접 사용 | AppLayout이 route handle로 렌더 — 직접 사용 없음 |

- **Input 불채택(가격)**: Input은 suffix/unit prop이 없고 children affix는 IconButton용 보조 슬롯. 숫자 전용 입력·단위 표시·min 경계는 NumberField가 전담 컴포넌트 — 사용자 지시(2)의 "숫자 Input 미지원 시 Input+래퍼" 폴백은 **불필요**(NumberField가 직접 지원). HTML input 신규 제작 없음.
- MCP와 설치본 상충: 없음(Modal action 필수 표기는 MCP 문서 쪽이 보수적일 뿐 — .d.ts는 optional이나 본 기능은 항상 사용).

## R-3. 기존 코드 선례

- **라우팅**: `src/app/router.tsx` — menuTree 리프 → `pageElements['/billing/price-policy']` + `pageHandles`(breadcrumb/title) 각 1줄. 상세는 `...leafRoutes` 뒤 수동 등록(011 `observability/log/:logId` 선례): `billing/price-policy/:policyId` + handle `['CMP','미터링/빌링','가격 정책','가격 정책 상세']`. menuTree에 `/billing/price-policy` 리프 이미 존재(85행) — **menuTree 무수정**.
- **Not Found**: `LogManagementDetailPage` 선례 — `useParams` → `getPolicyById(policyId) ?? null` → 안내 문구 + 목록 링크(`NetworkZoneDetailPage`의 Link 패턴).
- **페이지 골격**: `NetworkZonePage` — 선택 상태 페이지 리프트(`useTableSelection` + `selectedId` 파생), 툴바 `disabled={!hasSelection}`, FormModal `{mode:'create'}|{mode:'edit'; target}` 조건 마운트(닫으면 상태 폐기), 하단 패널 조건 렌더, 새로고침 `toolbarKey` 재마운트.
- **선택 유지·해제**: 013 `ResourceUsagePage` — `setRowSelectionKeepingCurrent`(재클릭 토글 해제 무시), 검색 결과 제외 시 useEffect로 선택 해제, filtered 배열 **useMemo 필수**(아니면 tanstack pageIndex 자동 리셋).
- **목록 사전 필터·페이지 리셋**: 011 — 페이지 레벨 `matchesFilter` + `pageResetKey`로 1페이지 이동. Table 내부 훅 배치(011 렌더 루프 교훈).
- **가변 repository**: **012 integrated-report가 유일한 CRUD 선례** — module `let` 배열 + `Set<listener>` + `emitChange`, 인터페이스에 create/update/remove/subscribe, 페이지는 `useSyncExternalStore(repo.subscribe, repo.listPolicies)`. id `\`${prefix}-${Date.now()}\``, `toDateText`/`toFullText`(padStart) 헬퍼 — **"가격 정책 YYYY-MM-DD" 임시 이름 생성에 그대로 재사용**.
- **삭제 다이얼로그**: 012 `ReportDeleteDialog` — `target === null → return null`, AlertDialog type 'error', confirm에서 repo 변경.
- **Excel seam**: 011~013 — feature `assets/excel.svg` 복사 + `<button aria-label="...">` + named no-op `handleExportExcel() { /* seam */ }`.
- **공용 컴포넌트**: `shared/KeyValueTable`(`items: {label, value}[]` — 2쌍/행 42px, 테이블_좌우와 일치), `shared/ContentCard`(상세 카드) — 하단 패널·상세 페이지에서 재사용.
- **포맷 유틸**: shared에 날짜·숫자 포맷 유틸 없음 — feature `model/pricePolicyPresentation.ts`에 신설(013 presentation 선례).

## R-4. 소형 정적 표 — innogrid Table 불채택 검증 (사용자 지시 8)

- **검증 결과: 충돌 확인.** innogrid Table은 가상 스크롤 기반으로 **고정 높이 grid 래퍼가 필수**(008 선례, 013 R-2 재확인)이고 totalCount·페이지네이션·빈 상태 등 목록 기계가 붙는다. Modal(문서 흐름 720px)과 상세/하단 패널의 3행 고정 표는 내용 높이로 흐르는 레이아웃이라 부적합. 편집 표는 셀이 **입력(NumberField)** 인 폼 그리드로, 정렬·선택·가상화가 전혀 필요 없다.
- **Decision**: 자원/카탈로그 가격 표(편집·조회 4곳)는 **semantic table**(42px 행, Figma border 토큰 gray-100/50/25)로 구현하고, 입력 셀은 **NumberField 유지**. 기본 정보는 **shared KeyValueTable 재사용**.
- 근거 보강: shared `KeyValueTable` 자체가 동일한 성격(정적 레이아웃 표)의 semantic 구현 선례. Table(usePagination=false) 대안은 고정 높이 제약과 입력 셀 가상화 재렌더 문제로 기각 — plan.md Complexity Tracking에 기록.

## R-5. 가격 입력 상태 설계 (사용자 지시 7)

- Draft 가격은 **`number | null`**(null=빈 값)로 보관 — NumberField `value`는 number이므로 표시 시 `?? 0` 대신 **빈 값을 허용하지 않는 기본값 0 시드**(FR-011 기본값 0)로 시작, onChange의 NaN은 null로 정규화.
- 유효성 순수 함수 `isValidPrice(v): v is number` = `Number.isInteger(v) && v >= 0 && Number.isFinite(v)` — 음수·소수·NaN·무한대·null(빈 값) 모두 false (FR-011/012).
- 제출 가능 = `effectiveDate !== null && 모든 가격 isValidPrice` → Modal `buttonDisabled`. 문자열 연결 통화 계산 금지 — 저장은 정수 number, 표시는 `formatKrw`(천 단위 콤마, presentation 모듈)로 분리.
- NumberField `min={0}` 지정 시 blur에 경계 보정(NUM-INTERACTION-RANGE)이 있으나 **유효성 판단은 호출부 유지**(보정 전 상태에서도 버튼 비활성이 성립해야 함).

## R-6. 검증 도구

- 테스트 러너 없음(vitest/playwright 부재). 검증은 `npm run lint` + `npm run build`(tsc -b 포함) + quickstart.md 브라우저 시나리오.
