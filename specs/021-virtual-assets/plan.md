# Implementation Plan: 가상화 자산 UI

**Branch**: `021-virtual-assets` | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/021-virtual-assets/spec.md`

## Summary

자산 관리 > 가상화 자산(`/asset/virtual`) 목록 화면을 fixture 기반으로 구현한다. 툴바(분류 Select · 검색 대상 Select · SearchInput · 새로고침) + 확장 전용 컬럼을 가진 8컬럼 상위 Table + 단일 펼침 중첩 6컬럼 Table + 클라이언트 페이지네이션. 020 물리 자산의 Table 확장 패턴(`customState.expanded` 제어 + `ExpandCellButton.onClick`), repository 주입 패턴, refreshKey/pageResetKey 초기화 패턴을 그대로 승계하고, 선택·CRUD·모달은 제외한다. 상세 결정은 [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript ~6.0, React 19.2, Vite 8
**Primary Dependencies**: `@innogrid/ui` 0.0.54 (Table·ExpandCellButton·useTableSort·useTablePagination·Select·SearchInput·IconButton·Badge), react-router-dom 7, Tailwind CSS 4 (레이아웃·간격만)
**Storage**: N/A — 메모리 fixture, repository 인터페이스 뒤
**Testing**: 테스트 러너 미구성 — `npm run lint`, `npm run build`, [quickstart.md](./quickstart.md) 수동 시나리오
**Target Platform**: 데스크톱 브라우저 1920x1080 (Figma 기준)
**Project Type**: 웹 SPA 프론트엔드 (`src/app | features | pages | shared`)
**Performance Goals**: 12건 fixture — 즉시 렌더. 필터 결과 useMemo 참조 고정(tanstack pageIndex 리셋 방지)
**Constraints**: fetch/axios/localStorage/서버 URL 금지, Math.random/Date 금지, 신규 패키지 금지, innogrid-ui 우선
**Scale/Scope**: 화면 1개, 신규 파일 9개, 수정 파일 1개(router.tsx)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | Table/Select/SearchInput/IconButton/ExpandCellButton/Badge 모두 MCP 문서 + dist 타입으로 검증(research R-2). HTML/CSS 직접 구현은 세로 구분선 1px div(innogrid Divider 부재, 020 선례), 펼침 패널 배경 래퍼, 가상서버명 색 토큰 3건만 — 대응 컴포넌트 부재 확인 후 허용. |
| II. Spec-Driven | PASS | spec + Clarifications 5건 기준. Figma-spec 충돌 2건(중첩 표 정렬 아이콘, 가상서버명 링크 색)은 research R-1e에 명시하고 판정 기록. API 없음 → Swagger 대조 대상 없음. |
| III. Reuse Before Creation | PASS | 020 Table 확장·repository·초기화 패턴 승계. 신규 라이브러리·추상화 없음. 상태 Badge 컴포넌트 분리 없이 columns cell에서 직접 렌더(단일 사용처). |
| IV. Type Safety | PASS | 모든 엔티티·Props 명시 타입. `virtualServerCount`는 length 파생으로 불일치 원천 제거. any/assertion 계획 없음. |
| V. Minimal Scope | PASS | router.tsx 3줄(import·pageElements·pageHandles)만 수정. menuTree 무수정. 020 코드 무수정(cross-feature import 금지 → 분류 Select 등은 021 내부에 작성). |

**Post-Phase 1 재평가**: 설계 산출물(data-model·contracts) 작성 후 위반 없음. Complexity Tracking 해당 없음.

## Project Structure

### Documentation (this feature)

```text
specs/021-virtual-assets/
├── plan.md                                  # 이 문서
├── research.md                              # Figma 판독·innogrid 검증·결정 D-1~D-12
├── data-model.md                            # 타입·조회 상태·fixture 규칙
├── quickstart.md                            # 수동 검증 시나리오 S1~S7
├── contracts/
│   ├── virtual-asset-repository.md          # list/subscribe 계약·주입 규약
│   └── ui-contract.md                       # 라우트·툴바·표·중첩 표·검색 규칙·시각 체크리스트
├── checklists/requirements.md
└── tasks.md                                 # 23 태스크 (US1 4 · US2 3 · US3 2 · US4 2)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                            [수정] '/asset/virtual' pageElements·pageHandles 추가 (Placeholder 대체)
├── pages/
│   └── VirtualAssetPage.tsx                                  [신규] repository 주입, 조회 상태(category/searchField/keyword/pageResetKey/refreshKey), useMemo 필터, 툴바+표 조합
└── features/virtual-assets/
    ├── types/
    │   └── virtualAsset.ts                                   [신규] VirtualizationAssetCategory, VirtualServerSystemStatus, VirtualServer, VirtualizationAsset
    ├── model/
    │   ├── virtualAssetColumns.tsx                           [신규] VIRTUAL_ASSET_COLUMNS(8), VIRTUAL_SERVER_COLUMNS(6), STATUS_LABELS/COLORS, CATEGORY_LABELS
    │   └── virtualAssetFilters.ts                            [신규] SearchField, SEARCH_FIELD_OPTIONS, CategoryFilter, categoryOptions(), filterVirtualAssets()
    ├── repository/
    │   ├── virtualAssetRepository.ts                         [신규] interface { list, subscribe }
    │   └── fixtureVirtualAssetRepository.ts                  [신규] 결정적 fixture 12건, no-op subscribe
    └── components/
        ├── VirtualAssetToolbar.tsx                           [신규] 분류 Select · 구분선 · 검색 대상 Select · SearchInput · 새로고침 IconButton
        ├── VirtualAssetTable.tsx                             [신규] 확장 컬럼 조합, useTableSort/useTablePagination, expandedId 단일 펼침, pageResetKey 처리
        └── VirtualServerSubTable.tsx                         [신규] gray-10 패널 + 중첩 Table(6컬럼, usePagination false)
```

**Structure Decision**: 기존 기능 중심 구조(`features/<domain>/{types,model,repository,components}` + `pages/`)를 020과 동일하게 적용. `shared/`에는 추가하지 않는다(도메인 전용). 020 코드와의 공유는 패턴 복제로 처리하며 cross-feature import는 하지 않는다(프로젝트 관례).

## 구현 순서 (tasks 단계 입력)

1. `types/virtualAsset.ts` → 2. `repository/virtualAssetRepository.ts` + `fixtureVirtualAssetRepository.ts` → 3. `model/virtualAssetFilters.ts` → 4. `model/virtualAssetColumns.tsx` → 5. `components/VirtualServerSubTable.tsx` → 6. `components/VirtualAssetTable.tsx` → 7. `components/VirtualAssetToolbar.tsx` → 8. `pages/VirtualAssetPage.tsx` → 9. `app/router.tsx` → 10. spec Out of Scope 한 줄 정정(중첩 표 "정렬" 제거, research R-3d) → 11. lint/build/quickstart 검증.

## 핵심 구현 규칙 (research 결정 요약)

- 단일 펼침: `VirtualAssetTable` 지역 `expandedId`, `customState={{ expanded }}`, `ExpandCellButton onClick`에서 토글. `pageResetKey` 변경·pageIndex 변경 시 null (D-1, D-10).
- 확장 컬럼 `size: 44`, `header: ''`, `enableSorting: false`, `meta.enableTooltip: false` (D-2).
- 필터는 순수 함수, 상위 필드만, AND, 결과 useMemo (D-3).
- 분류 Select `label="분류"` + 옵션 fixture 도출 + '전체' (D-4).
- 시스템 상태 Badge: active→important, inactive→neutral, error→error (D-5).
- 중첩 표: innogrid Table, `usePagination={false}`, IP·데이터스토어 `size: 360`, 래퍼 `bg-gray-10 p-4` (D-6).
- 가상서버명 `text-status-positive` 정적 텍스트 (D-7).
- Repository `list + subscribe`, 페이지 단일 주입, `useSyncExternalStore` (D-8).
- 새로고침 = refreshKey 재마운트 + 조회 조건 기본값 (D-9).
- empty 문구 삼항 (D-11). fixture 12건·2분류·상태 3종·length 파생 (D-12).

## Complexity Tracking

위반 없음 — 해당 없음.
