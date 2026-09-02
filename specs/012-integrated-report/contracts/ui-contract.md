# UI Contract: 통합 보고서

## C-1. Repository 경계 (FR-021)

- 인터페이스는 data-model.md의 `ReportRepository` — 페이지는 인터페이스 타입으로만 소비하고 구현은 단일 주입 지점 한 줄로 교체 가능해야 한다.
- 동기 함수 + `subscribe`(useSyncExternalStore). 가짜 Promise·지연·네트워크 흉내 금지. React Query queryFn 금지.
- 생성/수정/삭제는 module-scope 상태만 변경(세션 내 유지, 새로고침 시 초기화).

## C-2. 페이지 계약

### IntegratedReportPage (`/report/integrated`, `/report/integrated/:reportId`)

- 상단 "보고서 생성" Button(primary) → navigate `/report/integrated/new`.
- 좌측 ReportListPanel(380px): 헤더 '보고서 목록' + SearchInput(placeholder '보고서 검색', 제목 부분 일치·대소문자 무시) + 카드 목록(독립 `overflow-y-auto`).
  - 카드: 제목/유형(`[주기] 유형라벨`)/조회 기간/생성 일시. 선택 카드 활성(파란 테두리 + aria-current). 클릭·Enter/Space → navigate `:reportId`.
  - ⋮ DropdownMenu(aria-label '보고서 메뉴'): 수정 → `/:reportId/edit`, 삭제(negative) → ReportDeleteDialog.
  - 전체 0건: '보고서가 없습니다.' 빈 상태. 검색 0건: '검색 결과가 없습니다.'(전체 없음과 문구 구분).
- 우측 ReportPreview: 헤더 '보고서' + (선택 시) PDF·Excel asset 버튼(aria-label, no-op seam).
  - reportId 없음 → 빈 상태 "새 보고서를 생성하거나 기존 보고서를 선택해주세요."
  - reportId 미존재 → 오류 상태 "존재하지 않는 보고서입니다. 목록에서 보고서를 선택해주세요."
  - 존재 → 문서 렌더(회색 배경 + 흰 종이 960px): ReportHeader → 01 개요 → 02 서버정보 → 03 자원 현황 → 04 일별 사용 현황 → 05 개별 리소스 사용 현황. 각 섹션 데이터 없으면 섹션별 빈 상태(02 '서버 정보가 없습니다.' 등). 우측 영역 독립 스크롤.
- 삭제 확정: repository.removeReport → 선택 중이던 보고서면 navigate `/report/integrated`.

### IntegratedReportFormPage (`/report/integrated/new`, `/report/integrated/:reportId/edit`)

- mode: URL로 판별. edit는 getReportById 프리필(미존재 시 안내 + 목록 복귀 동선).
- ReportForm 필드 순서·구성은 research R-1c. 검증은 validateDraft — 제출 시도 후 필드별 오류 문구(red-500 텍스트) 표시, 통과 전 저장 불가.
- 푸터: 취소(secondary) → 뒤로(목록 또는 이전 선택), 생성/수정(primary) → create/updateReport 후 navigate `/report/integrated/:id`.
- 페이지 타이틀·breadcrumb: 생성 '통합 보고서 생성' / 수정 '통합 보고서 수정'.

## C-3. 라우팅

| 경로 | 방식 | breadcrumb |
|------|------|-----------|
| `/report/integrated` | pageElements/pageHandles(menuTree 리프) | CMP > 보고서 > 통합 보고서 |
| `/report/integrated/new` | children | … > 통합 보고서 생성 |
| `/report/integrated/:reportId` | children — IntegratedReportPage 재사용 | CMP > 보고서 > 통합 보고서 |
| `/report/integrated/:reportId/edit` | children | … > 통합 보고서 수정 |

- `new`를 `:reportId`보다 먼저 선언. 모든 하위 경로에서 LNB '통합 보고서' 활성 유지(useMenuActivation prefix).

## C-4. 접근성 (FR-018~020)

- 카드 `role="button"` + `tabIndex=0` + Enter/Space, ⋮/PDF/Excel 버튼 aria-label, 활성 카드 aria-current.
- 폼 라벨-입력 연결, 오류는 색+텍스트. 대상 Tree·DropdownMenu·AlertDialog는 innogrid 내장 키보드 동작.

## C-5. 금지 사항

- 네트워크 요청·polling·실제 파일 생성·외부 PDF/Excel 라이브러리·새 패키지.
- Figma 생성 코드 복사, innogrid 미검증 API 추측, 전체 건수·카드 수 하드코딩.
- 기존 feature·공통 컴포넌트·Navigation 수정(라우터 추가 제외).
