# Research: 통합 보고서 UI

조사일: 2026-09-02. Figma 3개 노드(스크린샷 + metadata + 하위 노드 design context 6건) + innogrid-ui MCP/설치본(@innogrid/ui@0.0.54 types.d.ts) + 기존 코드 선례(010·011·resource-explorer).

## R-1. Figma 조사

### R-1a. 목록 (10:105049 — 미선택 상태)

- breadcrumb `CMP > 통합 보고서`(목록 노드), 타이틀 "통합 보고서". **상세(10:95554)·생성(10:97196) 노드는 `CMP > 보고서 > 통합 보고서`** — menuTree(보고서 > 통합 보고서) 기준 3단이 정합 → 전 라우트에서 `['CMP','보고서','통합 보고서']` 계열로 통일(기존 라우트 컨벤션 우선, 사소한 차이 처리 규칙).
- 상단: primary button "보고서 생성"(88×32).
- 좌측 패널 380px: 헤더 "보고서 목록"(44px) │ 검색창 340×32 placeholder **"보고서 검색"** → 검색은 제목만(Clarifications 확정 뒷받침) │ 카드 목록(간격 12px, 카드 340×148).
- 카드: 테두리 #dedede rounded-6, 헤더 42px bg #f9f9f9 border-b #e8e8e8 — 제목(13px SemiBold #1a1a1a) + ⋮ 아이콘 20px(우측, pr 6). 본문 p-20, 행 3개(gap 6): 라벨(#999) 좌 / 값(#525252) 우 정렬, 13px Medium — 유형 "[월간] 서버 보고서"(= `[주기라벨] 유형라벨`), 조회 기간 "2025-05-01 ~ 2025-05-31", 생성 일시 "2025-05-27".
- 우측 패널: 헤더 "보고서"(컨텐츠_헤더_large 44px). 미선택 시 중앙 빈 상태(필드_상태): 문서+ⓘ 아이콘 36px + "새 보고서를 생성하거나 기존 보고서를 선택해주세요."(13px #999).
- 카드 제목 표본: "[VMware] 서버 보고서", "가상서버", "openstack" — 사용자 입력 자유 텍스트.

### R-1b. 상세 선택 (10:95554 — 1920×3164)

- 좌측 목록 유지, 선택 카드 활성(두 번째 카드에 ⋮ 메뉴 열림 상태 포함).
- **카드 ⋮ 메뉴(확대 crop 판독): 항목 = "복제" + "삭제"(빨강)** → R-4 충돌 기록 참조.
- 우측 헤더 우측에 아이콘 2개(32px): 프린트(PDF)·Excel — 목록 노드에서는 hidden, 선택 시 표시.
- 문서 영역: 회색 배경(#f9f9f9 계열) 위 흰 종이 카드(960px, 내부 좌우 48px 패딩).
- 문서 헤더(10:105173 design context): 제목 36px SemiBold **#0066ff(blue/500)**, 아래 40px 간격, 메타 스트립 3칸 flex(gap 10): 각 칸 border #e8e8e8 rounded-6 px-24 py-20, 라벨(14px #999)+값(14px #525252) — 조회기간 / 작성자(superadmin) / 생성일자(2025-07-31 05:26:39).
- 섹션 5개(제목 20px級 SemiBold "01. 개요" 형식, 제목-내용 간격 48px, 섹션 간 40px):
  - **01. 개요**: 4열 표(구분/전체/사용량/사용률), 4행(서버 수 0대·-·0% / CPU 0 Core·0.0 Core·0% / MEMORY 0 iB·0 iB·0% / MEMORY(표본 중복 — fixture는 DISK로 정정하지 않고 표본 그대로 두지 않음: 구분 라벨은 fixture 데이터가 결정) — 셀 42px, 균등 폭.
  - **02. 서버정보**: 표본은 빈 상태만 정의(필드_상태 — "서버 정보가 없습니다."). 비어 있지 않은 디자인 없음 → R-7 결정.
  - **03. 자원 현황**: 01과 동일 4열 표.
  - **04. 일별 사용 현황**: 대상별 카드(컨텐츠_헤더_large 44px — 헤더 "192.168.180.81"=대상명) 내부 표 7열(구분/CPU 평균/CPU 최대/메모리 평균/메모리 최대/디스크 평균/디스크 최대), 날짜 행 11개 + 마지막 **"평균" 요약 행(파란 하이라이트, 값 파란 텍스트)**. 헤더에 정렬 아이콘 모양이 있으나 문서 미리보기 성격상 장식 — 정렬 기능 구현하지 않음(명세에 정렬 요구 없음).
  - **05. 개별 리소스 사용 현황**: 대상별 카드(헤더 "192.168.180.81") 내부 2열 차트 그리드(카드 401×353, gap 14/10). 차트 카드(10:105357): 헤더 44px 제목 "네트워크 IN"(14px SemiBold), 본문 p-24 — 라인 그래프(y 0~100%, x 01일~22일) + 하단 범례 박스(bg #f9f9f9 rounded-6 px-16 py-12): 점 10px + 라벨 13px — rate(#3f54d1)·avg_usage(#517fe2)·avg_usage(#15cdcb).

### R-1c. 생성 (10:97196 — design context 확보)

- breadcrumb `CMP > 보고서 > 통합 보고서 > 통합 보고서 생성`, 타이틀 "통합 보고서 생성".
- 폼 칼럼 최대 560px, 필드 세트 간격 20px, 라벨(13px SemiBold #1a1a1a)+빨간 필수 별표, 라벨-입력 간격 10px:
  - **종류*** Select 280px placeholder "선택해주세요." (옵션은 Figma에 미노출 — R-5)
  - **주기*** 라디오 세로: 일간/월간/연간 (표본 월간 선택)
  - **기간*** 캘린더 range 280px "YYYY-MM-DD ~ YYYY-MM-DD"
  - **제목*** Input 560px(전체 폭)
  - **유형*** Select 280px placeholder "선택해주세요." (옵션 미노출 — R-5)
  - **대상*** 트리 박스 560×373(border #dedede rounded-6 p-8): 행 30px = 확장 화살표 16px + 체크박스 16px + 라벨 13px, 자식 들여쓰기(pl-44). 표본: Openstack-GPU / Openstack-B팜(펼침·부분선택, 자식 cm-nfs·cm-web(체크)) / Openstack_LB / vcenter-43 / vcenter-90. 선택 노드 라벨은 SemiBold #1a1a1a. **hidden 변형: 대상 없음 빈 상태(필드_상태)** 존재.
  - **차트*** 라디오 세로: 포함(선택)/미포함
- 하단 푸터(10:99812): border-t #e8e8e8, p-24, 우측 정렬 gap 6 — secondary "취소"(h36) + primary "생성"(h36).
- 수정 화면은 Figma에 별도 노드 없음 → 생성 폼 재사용(제목·버튼 텍스트만 모드별: '통합 보고서 수정'/'수정'), Clarifications의 edit 모드 결정.

## R-2. innogrid-ui 컴포넌트 채택 (MCP + 설치본 교차 검증)

| 컴포넌트 | 채택 | 근거 |
|----------|------|------|
| Button | 채택(보고서 생성·취소·생성/수정) | color union 010 검증: 'primary'\|'secondary'\|'tertiary'\|'negative'\|'focus' |
| SearchInput | 채택(보고서 검색) | 004~011 실사용 — value/onChange/onSearch |
| **DropdownMenu** | 채택(카드 ⋮ 메뉴) | **설치본 신규 검증**: `DropdownMenu({children: trigger, menus: DropdownMenuData[], side, align, zIndex})`, item `{label, color:'default'\|'negative', onSelect, disabled, hasSeparator}` — MCP DDM-LAYOUT-TRIGGER/TONE 예제와 일치. 삭제는 color 'negative' |
| **Tree** | 채택(대상 선택) | **설치본 신규 검증**: `Tree({data, adapter: createTreeAdapter({id,label,children}), checkable, checked, onChangeChecked(ids), parentNodeCheckable, config:{defaultExpandDepth,nodeHeight,selectMode}, customSize})` — 체크박스+계층 선택+부분선택 공식 지원(TRE-INTERACTION-CHECK). **010 RecipientSelector(커스텀 트리) 방식은 재사용하지 않음** — 당시와 달리 Tree 검증 완료, Design System First |
| **AlertDialog** | 채택(삭제 확인) | **설치본 신규 검증**: `{isOpen, onClickClose, onClickConfirm, type:'error'\|'success'\|'info', title, confirmButtonText, cancelButtonText, children}` — 루트 export |
| **LineChart / CHART_COLORS** | 채택(05 섹션 차트) | `@innogrid/ui/charts` subpath — resource-explorer SeriesChart 실사용 선례(003 검증): data/categoryKey/valueKeys/valueConfig{name,color,showSymbol}/valueDomain[0,100]/showLegend |
| Select | 채택(종류·유형) | 008~010 검증 — options/value/onChange/placeholder/errMessage(isError는 조회 실패용이므로 사용 금지 — 메모리 기록) |
| Input | 채택(제목) | variant 'err'/errMessage 검증(008) |
| DateField | 채택(기간) | isRange/type 'date'/startDate/endDate/onChange 튜플, variant 'default'\|'err'(011 확정 — errMessage 없음 → 필드 아래 red-500 문구 직접) |
| RadioGroupButton | 채택(주기·차트) | 010 검증 — id/options/value/onValueChange/orientation('vertical') |
| IconButton | **불채택**(PDF/Excel) | icon union에 pdf/excel/print 없음(003 전수 확인) → Figma 원본 asset 버튼(R-8) |
| Table | **불채택**(문서 섹션 표) | R-6 — semantic table |
| Checkbox | 간접(Tree 내장) | Tree가 자체 체크박스 렌더 — 별도 사용 없음 |

MCP 문서와 설치본이 갈린 항목: 없음(신규 4종 모두 설치본 d.ts로 직접 확인, MCP 예제와 일치).

## R-3. 기존 코드 재사용

- **AppLayout.tsx**: 무수정 — 라우트 handle(breadcrumb/title)만 4종 등록.
- **011 log-management**: repository 경계(인터페이스+fixture 구현+페이지 단일 주입 지점), feature 구조, Excel asset 버튼(aria-label) 선례.
- **010 AlarmPolicyWizardPage / WizardStep***: Draft 상태 + isStepValid + showErrors(제출 시도 후 오류 표시) 패턴 → ReportForm 검증 UX로 이식(단일 폼이므로 Stepper 없음).
- **resource-explorer SeriesChart.tsx**: LineChart 사용 패턴 그대로(ReportChartCard).
- **010 draftFromPolicy**: edit 모드 프리필 패턴 → draftFromReport.
- **shared KeyValueTable**: 이번 화면은 문서형 표(컬럼 헤더 있는 grid)라 대상 아님 — 사용 안 함.

## R-4. 카드 메뉴 항목 — 사용자 요청 vs Figma 충돌 (중요)

- **충돌**: Figma(10:95554) 카드 ⋮ 메뉴는 **"복제"+"삭제"**. 사용자 요청(스펙 US4·FR-014~015)은 **"수정"+"삭제"**이고 clarify에서 `/report/integrated/:reportId/edit` 라우트까지 확정.
- **Decision**: 우선순위 규칙(사용자 요청 > Figma)에 따라 메뉴는 **수정 / 삭제(negative)** 로 구현. 복제는 요구사항에 없어 추가하지 않는다(요구사항 추측 금지).
- 구현 완료 보고에 이 차이를 명시해 사용자가 인지하도록 한다.

## R-5. 종류·유형 옵션 집합 — Figma 미노출

- 생성 노드의 두 Select 모두 닫힌 상태이며 열린 옵션 목록 변형이 파일에 없음(hidden 노드 포함 전수 확인).
- **Decision(fixture 가정, 관측 값에서 유추)**:
  - **유형(resourceType)**: `'server' | 'virtualServer'` — 카드 유형 값 "[월간] **서버 보고서**"/"[월간] **가상서버 보고서**"에서 라벨 '서버 보고서'/'가상서버 보고서' 확인.
  - **종류(kind)**: `'openstack' | 'vmware'` — 대상 트리 최상위(Openstack-*, vcenter-*)와 문서 표본 "[VMware]"에서 플랫폼 축으로 유추. 라벨 'OpenStack'/'VMware'.
- 두 축은 독립 속성·별도 union(Clarifications). API 연동 시 서버 enum으로 교체되는 지점 — types/report.ts에 주석으로 명시.

## R-6. 문서 섹션 표 — semantic table 채택 (Complexity Tracking 연동)

- Decision: 01/03(4열)·04(7열+평균 요약 행) 표는 **semantic `<table>`**(Tailwind, 프로젝트 토큰)로 구현.
- Rationale: ① innogrid Table은 가상 스크롤로 **고정 높이 컨테이너 필수**(008 검증) — 문서 흐름(자동 높이·연속 스크롤)과 충돌 ② 평균 요약 행의 파란 하이라이트/텍스트 스타일을 지정하는 API 부재 ③ 정렬·페이징·선택이 전혀 필요 없는 4~11행 정적 표 — Table 채택 시 얻는 것이 없음.
- 시각: Figma 테이블 컬럼 토큰(헤더 bg #f9f9f9, 셀 42px, border #e8e8e8, 13px)을 따르고 색은 프로젝트 토큰(gray 계열) 사용.
- 04 헤더의 정렬 아이콘 모양은 장식으로 판단(문서 미리보기) — 기능 미구현, 아이콘도 넣지 않음(기능 없는 정렬 아이콘은 오해 유발·접근성 저해).

## R-7. 서버정보(02) 비어 있지 않은 상태 — Figma 미정의

- Figma에 02 섹션은 빈 상태("서버 정보가 없습니다.")만 존재.
- **Decision**: `serverInfo: ReportKeyValue[]`(label/value)로 타입만 정의하고 **초기 fixture는 전부 빈 배열** — 항상 Figma 빈 상태 렌더. 비어 있지 않은 레이아웃을 임의 창작하지 않는다(요구사항 추측 금지). 데이터가 생기면 채워지는 seam만 유지.

## R-8. PDF/Excel 아이콘 asset

- IconButton glyph 부재(R-2) → **Figma 원본 asset**: 상세 노드 헤더의 프린트·Excel 아이콘(32px)을 export해 `features/integrated-report/assets/pdf.svg`·`excel.svg`로 저장(Excel은 011과 동일 원본이지만 feature 간 import 금지 → 복사).
- 버튼: 직접 `<button>` + `aria-label "PDF 내보내기"/"Excel 내보내기"` + **no-op callback seam**(빈 핸들러 아닌 명명된 핸들러 — 오류 없이 반환, FR-017). 안내 토스트 등 추가 UI 없음(spec Assumption).

## R-9. 가변 fixture repository (FR-013·015·016·021)

- **Decision**: module-scope 배열 + 구독 콜백 집합. 인터페이스:
  ```
  listReports(): IntegratedReport[]
  getReportById(id): IntegratedReport | null
  createReport(draft): IntegratedReport      // id·author·createdAt·본문 생성 후 목록 앞에 추가
  updateReport(id, draft): IntegratedReport | null   // 메타만 갱신, 본문 유지(spec Assumption)
  removeReport(id): void
  subscribe(listener): () => void            // useSyncExternalStore용
  ```
- 페이지는 `useSyncExternalStore(reportRepository.subscribe, reportRepository.listReports)`로 구독 — 생성/수정/삭제가 목록·미리보기에 즉시 반영. **React Query queryFn·Promise 흉내·지연 없음**(동기, 011 R-6과 동일 논리). API 전환 시 이 인터페이스를 async+TanStack Query로 바꾸는 것은 그 시점의 변경.
- `listReports()`가 매번 같은 배열 참조를 반환하도록 스냅샷 캐시(useSyncExternalStore getSnapshot 안정성 요건).
- 새 보고서 본문: createReport는 **개요·자원현황·일별·차트 fixture 템플릿**을 draft(기간·대상)로부터 생성(간단 결정적 생성 — 난수 금지, 대상별 카드가 draft.targetIds를 따르게). includeCharts=false면 resourceUsageSeries 빈 배열 → 05 섹션 빈 상태.

## R-10. 검증 모델 (FR-012)

- `reportValidation.ts`: `validateDraft(draft): { valid: boolean; errors: Partial<Record<field, string>> }` — 7필드 필수 + targetIds ≥ 1 + `start <= end`.
- UX(010 마법사 패턴): 제출 시도 전에는 오류 미표시(showErrors flag), 제출 시 필드별 오류 문구(색+텍스트 — FR-020) 표시하고 생성 차단. Figma에 없는 형식 규칙(길이·문자) 추가 금지.
- 기간: DateField isRange는 시작>종료 선택이 UI상 어려움(011 확인) — 방어 로직은 코드 경로로 유지.
- 주기·차트 라디오는 기본값 없이 시작(placeholder 상태가 없으므로 **미선택(null) 허용 Draft** — 필수 검증 대상). Figma 표본은 선택된 상태지만 초기값을 임의 지정하지 않음... 단, RadioGroupButton은 미선택 렌더 가능(010 검증). 초기 미선택 → 필수 오류 경로 검증 가능.

## R-11. 목록·선택 상태

- 선택 = URL(`:reportId`) 단일 소스 — 카드 클릭 시 `navigate('/report/integrated/'+id)`, 활성 카드는 reportId 비교(URL State 규칙).
- 검색어는 페이지 로컬 state(011과 동일하게 세션 내 UX 편의 — URL 반영은 명세에 없어 추가하지 않음). 선택 카드가 검색으로 목록에서 사라져도 미리보기는 URL 기준 유지(spec Edge Case).
- 존재하지 않는 reportId: 우측 미리보기를 오류 상태(ReportEmptyState 변형 문구 "존재하지 않는 보고서입니다..." + 빈 상태 아이콘)로 렌더 — 목록은 정상 유지(FR-010의 '미리보기 오류 상태' 채택; 전용 Not Found 페이지보다 마스터-디테일 구조에 부합).
- 삭제 시 선택 중이던 보고서면 `navigate('/report/integrated')` → 빈 상태 전환(FR-016).
- 생성/수정 저장 시 `navigate('/report/integrated/'+id)` (FR-013).
- 좌우 독립 스크롤: 좌측 카드 목록만 `overflow-y-auto`, 우측 문서 영역 별도 `overflow-y-auto`(FR-005).

## R-12. 접근성 (FR-018~020)

- 카드: `<button>` 요소(전체 카드) 또는 role/tabIndex — **카드 컨테이너를 button으로 하면 내부 ⋮ 버튼 중첩 불가** → 카드 div + 제목 영역 클릭/Enter 처리 대신, 카드 자체를 `role="button" tabIndex={0}` + onKeyDown(Enter/Space)으로 하고 ⋮는 stopPropagation(중첩 인터랙티브 회피 위해 ⋮는 별도 button). 활성 카드는 파란 테두리 + `aria-current="true"`(색상 외 구분은 aria + 테두리 두께).
- DropdownMenu·Tree·AlertDialog는 innogrid 내장 키보드 지원 사용.
- PDF/Excel/⋮ 버튼 aria-label 필수.
- 검증 오류: 필드 아래 red-500 텍스트(색+문구).

## 최종 판정 (2026-09-02 구현 완료 후 확정)

- **R-8 PDF/Excel asset**: Figma MCP `download_assets`가 두 아이콘 노드에서 전체 노드 svg export를 반환하지 않음(export null — 목록 노드 인스턴스는 hidden이라 png도 빈 이미지). 조치: **Excel은 011의 검증된 원본 excel.svg 복사**(동일 컴포넌트), **PDF는 design context가 반환한 구조 그대로 DOM 조합**(CSS 크롬 + Figma glyph svg `pdf-glyph.svg` + 'PDF' 텍스트 뱃지 — Figma 원본도 rect+text 구조라 벡터 직접 작성 아님). 카드 ⋮ 아이콘은 Figma 원본 `more.svg` export 사용.
- **Tree(설치본 0.0.54) 실검증**: `checkable`+controlled `checked`(leaf id만 전달)로 부모 부분선택(indeterminate)이 자동 계산됨 — Figma 표본과 시각 일치. **기본값으로 검색창이 렌더**되므로 Figma에 없는 이번 화면은 `config.searchable: false` 필요. `config.nodeHeight: 30` + `customSize`로 박스 크기 지정.
- **LineChart**: `showLegend` 기본 true — 내장 범례가 커스텀 범례 박스(Figma graph_components)와 중복되어 `showLegend={false}` 필요.
- **차트 계열명**: Figma 표본의 중복 범례(avg_usage×2)는 LineChart 데이터 키 충돌로 재현 불가 → 3번째 계열을 max_usage로 정정(R-9 주석).
- **updateReport와 차트 포함 여부**: 본문 유지 원칙에 예외 1건 — includeCharts 변경 시 resourceUsageSeries 유무를 맞춤(꺼짐→빈 배열, 켜짐+비어 있음→템플릿 생성). 메타(차트 표시 여부)와 05 섹션 표시의 모순 방지.
- **브라우저 검증 완료**(quickstart US1~US6 전체): 목록/검색/빈 상태, 카드 선택·URL 직접 접근·미존재 ID 오류 상태, 섹션 5종(빈 상태 포함)·평균 행 하이라이트, 생성(빈 제출 차단→7필드 오류→생성→상세 이동), 수정(프리필→메타 갱신·본문 유지), 삭제(다이얼로그→취소/확정→빈 상태 전환), PDF/Excel(클릭 오류 0), 새로고침 초기화, Tab→Enter 카드 선택. lint·build 통과, 콘솔 오류 0.
