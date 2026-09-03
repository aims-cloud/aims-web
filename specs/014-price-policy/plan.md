# Implementation Plan: 가격 정책 UI

**Branch**: `014-price-policy` | **Date**: 2026-09-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/014-price-policy/spec.md`

## Summary

미터링/빌링 > 가격 정책(`/billing/price-policy`, 기존 menuTree 리프)을 구현한다. 목록(7컬럼, 타입 기준 정렬, 이름 검색 사전 필터, useClientPagination) + Row 단일 선택 시 하단 상세 패널(탭 '상세' + 상세 보기 버튼, KeyValueTable 기본 정보 + semantic 가격 표 2개) + 생성/수정 공용 Modal(width 720, DateField 단일 + **NumberField(unit '원', size small)** 6개, 유효성 → buttonDisabled) + AlertDialog(type 'error') 삭제 + 상세 페이지(`/billing/price-policy/:policyId`, 수동 라우트). 데이터는 **012 integrated-report 선례의 가변 fixture repository**(module state + subscribe + useSyncExternalStore)로 세션 내 CRUD를 반영하고, 생성 시 이름을 "가격 정책 YYYY-MM-DD"로 임시 생성한다. Excel은 no-op seam.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (Vite)

**Primary Dependencies**: @innogrid/ui@0.0.54 — Button, SearchInput, IconButton(refresh), Table(+useTableSort/useTablePagination/useTableSelection, useClientPagination), Modal, DateField(단일 date), **NumberField(unit — MCP 명세+설치본 검증, R-2)**, AlertDialog(type 'error'), Tabs. 신규 패키지 없음

**Storage**: 가변 fixture repository(동기 + subscribe/useSyncExternalStore — 012 선례). 새로고침 영속화 없음

**Testing**: `npm run lint`, `npm run build`(tsc -b 포함), quickstart.md 브라우저 검증 (테스트 러너 부재 — R-6)

**Target Platform**: 데스크톱 브라우저(1920 기준)

**Project Type**: React SPA — 기존 app/pages/features/shared 구조

**Performance Goals**: fixture 수십 건 — 특이 목표 없음. filtered 배열 useMemo(tanstack pageIndex 리셋 방지 — R-3)

**Constraints**: 네트워크·polling·queryFn·XLSX·신규 패키지 금지, Figma 코드 복사 금지, 미검증 innogrid API 금지, 표시 문자열 정렬 금지, Figma에 없는 이름 입력 금지

**Scale/Scope**: 페이지 2(목록+상세) + Modal 1 + 라우트 2(리프 1 기존, :policyId 1 신규), 컴포넌트 ~11, 자원 3종·카탈로그 3종 고정

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 전 구성요소 MCP 검증(R-2). 가격 입력은 NumberField(unit '원') — Input+래퍼 폴백 불필요. 직접 구현은 소형 정적/편집 가격 표의 semantic table뿐(R-4 — Table 부적합 확인, Complexity Tracking 기록)과 Excel asset 버튼(011~013 확립 선례) |
| II. Spec-Driven | PASS | FR-001~024 + Clarifications 5건 기준. **예외 1건(경미)**: Figma 샘플의 적용일 datetime 표기 vs Modal date 입력 — 더미 데이터로 판단, `YYYY-MM-DD` 저장·표시로 확정(R-1d), 완료 보고에 명시 |
| III. Reuse | PASS | 012 가변 repository·삭제 다이얼로그, 011 사전 필터·pageResetKey·Excel seam, 013 선택 유지·해제, 005 FormModal·하단 패널·상세 페이지, shared KeyValueTable·ContentCard 재사용 |
| IV. Type Safety | PASS | resourceType union, Draft 가격 `number \| null`, 순수 검증 함수 `isValidPrice`(정수·0 이상·유한), Repository 인터페이스 타입으로만 소비 |
| V. Minimal Scope | PASS | menuTree 무수정(기존 리프), router.tsx 3줄(pageElements/pageHandles/상세 라우트), 기존 feature 무수정 |

**Post-design 재평가**: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/014-price-policy/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contract.md
└── tasks.md              # /speckit-tasks 산출
```

### Source Code (repository root)

```text
src/
├── app/router.tsx                          # pageElements/pageHandles 1줄씩 + :policyId 상세 라우트(수정)
├── pages/
│   ├── PricePolicyPage.tsx                 # 선택·Modal·삭제 상태 리프트, useSyncExternalStore 구독, 상하단 조립
│   └── PricePolicyDetailPage.tsx           # :policyId 조회, Not Found 안내, 편집/삭제 버튼
└── features/price-policy/
    ├── components/
    │   ├── PricePolicyToolbar.tsx          # 생성/편집/삭제 + SearchInput + Excel seam·refresh
    │   ├── PricePolicyTable.tsx            # innogrid Table + 내부 정렬/페이징 훅 + 컬럼 정의(원 포맷·타입 정렬)
    │   ├── PricePolicyBottomPanel.tsx      # Tabs('상세') + absolute 상세 보기 버튼 + DetailContent
    │   ├── PricePolicyFormModal.tsx        # create/edit 공용 Modal(적용일 + 에디터 2개, buttonDisabled)
    │   ├── PriceInput.tsx                  # NumberField(size small·unit 원·min 0·width 140) 얇은 래퍼 + 오류 표시
    │   ├── ResourcePriceEditor.tsx         # 자원 3행 semantic 편집 표(구분·단위·PriceInput)
    │   ├── CatalogPriceEditor.tsx          # 카탈로그 3행 semantic 편집 표(이름·PriceInput)
    │   ├── PricePolicyDetailContent.tsx    # KeyValueTable 기본 정보 + 가격 표 2개(패널·상세 공용)
    │   ├── ResourcePriceTable.tsx          # 자원 가격 조회 표(semantic, 3컬럼)
    │   ├── CatalogPriceTable.tsx           # 카탈로그 가격 조회 표(semantic, 2컬럼)
    │   └── PricePolicyDeleteDialog.tsx     # AlertDialog type 'error'(012 선례)
    ├── model/
    │   ├── pricePolicyValidation.ts        # isValidPrice·isDraftSubmittable 순수 함수
    │   ├── pricePolicyPresentation.ts      # formatKrw(천 단위)·"-" 표시·날짜 표시
    │   └── pricePolicySearch.ts            # 이름 부분 일치(대소문자 무시) 사전 필터
    ├── repository/
    │   ├── pricePolicyRepository.ts        # 인터페이스(list/get/create/update/remove/subscribe)
    │   └── fixturePricePolicyRepository.ts # module state + emitChange + 임시 이름 생성(012 패턴)
    ├── mocks/
    │   ├── pricePolicies.ts                # 초기 정책 fixture(값 다양·"-" 케이스 포함)
    │   └── priceItems.ts                   # 자원 3종·카탈로그 3종 항목 배열(FR-024 — API 교체 대비 분리)
    ├── assets/
    │   └── excel.svg                       # 011 원본 복사(Excel seam)
    └── types/
        └── pricePolicy.ts                  # PricePolicy·ResourcePrice·CatalogPrice·Draft·Repository 타입
```

**Structure Decision**: 사용자 권장 구조를 그대로 채택(assets/excel.svg만 추가). 목록 컬럼 정의는 PricePolicyTable 내부 useMemo(005 선례 — 013처럼 kind 분기가 없어 별도 columns 파일 불필요). 정렬·페이징 훅은 Table 렌더 컴포넌트 내부(011 교훈), 검색은 페이지 레벨 사전 필터 + pageResetKey. 하단 패널·상세 페이지는 PricePolicyDetailContent 공용(Figma 구성 동일 — R-1c). 생성/수정은 `{mode:'create'} | {mode:'edit'; target}` 조건 마운트로 상태 폐기(005 선례).

## 상태 설계

- **정책 목록**: `useSyncExternalStore(repo.subscribe, repo.listPolicies)`(012 선례) — 생성·수정·삭제가 목록·하단 패널·상세 페이지에 즉시 반영(FR-017/SC-004). listPolicies는 변경 간 참조 안정 유지.
- **선택**: 페이지 로컬 `useTableSelection` 단일 선택 + `setRowSelectionKeepingCurrent`(재클릭 유지 — FR-006, 013 선례). 검색 제외·삭제 시 useEffect 해제(FR-009). 선택 파생 `selectedPolicy`로 편집·삭제 활성/하단 패널 렌더.
- **검색**: 페이지 로컬 keyword → `matchesPricePolicySearch` 사전 필터(useMemo) → 적용·초기화 시 pageResetKey 증가로 1페이지(FR-005).
- **Modal/삭제 다이얼로그**: `FormModalState | null`, `deleteTarget: PricePolicy | null` — 조건 마운트.
- **새로고침**: 검색·정렬·페이지·선택 초기화 = toolbarKey/tableKey 재마운트 + `setRowSelection({})`(FR-020, 011 패턴).
- **상세 페이지**: `useParams().policyId` → `useSyncExternalStore` 구독 후 `getPolicyById` — 세션 내 수정 즉시 반영(Edge Case), 미존재 시 안내 문구 + 목록 링크(FR-015). 삭제 확정 시 `navigate('/billing/price-policy')`(FR-019).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 가격 표 4곳(편집 2·조회 2) semantic table 직접 구현 | innogrid Table은 가상 스크롤로 고정 높이 래퍼 필수 + totalCount/페이지네이션 기계 부착 — Modal·상세의 내용 높이 3행 표와 충돌(R-4 검증). 편집 표는 셀이 NumberField인 폼 그리드로 정렬·선택·가상화 불필요 | Table(usePagination=false)은 고정 높이 제약과 입력 셀 가상화 재렌더 문제로 부적합. shared KeyValueTable이 동일 성격의 확립된 semantic 선례. 입력 셀은 NumberField 유지(HTML input 신규 제작 없음) |
| Excel asset `<button>` 직접 구현 | IconButton icon 'excel'이 존재하나 011~013이 Figma 원본 asset 버튼으로 확립 — 시각 일관성 | 기존 3개 feature와 다른 모양이 되는 IconButton 교체는 일관성 위반. 확립 선례 유지 |
