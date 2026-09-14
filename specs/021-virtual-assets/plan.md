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

---

# Phase 2: API 연동 계획 (2026-09-14)

**Spec**: [spec.md](./spec.md) Phase 2 · **계약**: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · **차이**: [api-ui-differences.md](./api-ui-differences.md) · **판단 근거**: [research.md](./research.md) R-5~R-9

## Summary

가상화 자산 화면(`/asset/virtual`)의 데이터 원천을 fixture repository에서 실서버 2단 조회로 전환한다. 호스트 목록은 `GET /api/v1/assets/virtual/hosts`(파라미터 없는 **전체 목록**)를 1회 조회해 클라이언트에서 검색·정렬·페이지네이션하고, 하위 가상서버는 **펼친 호스트에 한해** `GET /api/v1/assets/virtual/hosts/{hostId}/vms`를 조회한다. 공통 API Client(023)·TanStack Query·기존 INNOGRID UI(Table·Select·SearchInput·IconButton·ExpandCellButton)와 Phase 1 단일 펼침 패턴을 그대로 재사용하고, Figma 13:165788의 시각 구성은 변경하지 않는다. **조회 전용이라 mutation·토스트는 추가하지 않는다.**

## Technical Context

**Language/Version**: TypeScript ~6.0, React 19.2, Vite 8
**Primary Dependencies**: `@innogrid/ui` 0.0.54, **@tanstack/react-query 5**(신규 사용), `src/shared/api`(공통 client·인증·오류), react-router-dom 7, Tailwind 4(레이아웃만)
**Storage**: 서버(OpenStack Nova 직접 연동, 별도 DB 없음). 클라이언트 영속화 없음 — Query 캐시가 단일 출처
**Testing**: 테스트 러너 미구성 — `npm run lint`, `npm run build`, [quickstart.md](./quickstart.md) §B 수동 시나리오
**Target Platform**: 데스크톱 브라우저 1920x1080
**Project Type**: 웹 SPA 프론트엔드
**Performance Goals**: 실측 호스트 7건 / VM 합계 71건(최대 28건). 진입 요청 1건 + 펼침당 최대 1건. 필터 결과 `useMemo` 참조 고정
**Constraints**: feature 전용 fetch·axios·base URL·인증 헤더 금지(공통 client만), 자동 polling·focus 재조회 금지, fixture fallback 금지, 신규 패키지 금지, 메모리 컬럼·상세 화면 추가 금지, Figma에 없는 UI 추가 금지
**Scale/Scope**: 화면 1개, 신규 파일 5개, 수정 파일 7개, 삭제 파일 2개

**미해결 항목**: 없음 — Phase 2 조사(R-5)와 Clarify 2026-09-14로 전부 해소. 잔여 관측 항목은 R-8a~e(구현을 막지 않음).

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | UI 구성은 Phase 1 그대로(Table·Select·SearchInput·IconButton·ExpandCellButton·Badge). 신규 UI는 펼침 영역의 **오류 + 다시 시도 버튼**뿐이며 innogrid `Button`을 사용한다. HTML 직접 구현은 기존 3건(구분선·패널 래퍼·색 토큰)에서 늘어나지 않는다 |
| II. Spec-Driven | PASS | 모든 요청이 Swagger 재조회 + 실측 계약에 근거(api-contract). 추측 파라미터·추측 오류 스키마 없음. Figma 무변경 확인(R-5a). 차이 19건은 근거·결정·제한을 기록 |
| III. Reuse Before Creation | PASS | 공통 client·인증·오류(023), TanStack Query 조회 패턴(007·017 선례: `api/*Api·*Mapper·*Queries` + `hooks/use*Queries`), Phase 1 단일 펼침·필터·컬럼 구조 재사용. 신규 추상화·패키지 없음 |
| IV. Type Safety | PASS | DTO(서버 키)와 도메인 모델을 분리하고 mapper가 런타임 검증(`MappingError`). `null`·빈 배열 의미를 타입에 보존. `any`·단언 계획 없음 |
| V. Minimal Change Scope | PASS | 라우트·메뉴·레이아웃·컬럼 구성 무변경. 타입·컴포넌트 **이름을 유지**하고 필드·데이터 흐름만 교체. 다른 feature 무수정 |

**Post-Phase 1 재평가**: 설계 산출물(data-model Phase 2·contracts/api-query-contract·quickstart §B) 작성 후 위반 없음. Complexity Tracking 해당 없음.

## Project Structure (Phase 2)

```text
src/
├── pages/asset/
│   └── VirtualAssetPage.tsx                    [수정] repository·useSyncExternalStore 제거 → useVirtualHostsQuery,
│                                                      provider 필터 상태, 새로고침(조건 초기화 + VM 캐시 폐기 + refetch)
└── features/virtual-assets/
    ├── api/
    │   ├── virtualAssetApi.ts                  [신규] HostSummaryDto·HostVmDto, fetchVirtualHosts, fetchHostVms
    │   ├── virtualAssetMapper.ts               [신규] MappingError, mapHosts, mapVms(null·빈 배열 보존, rowKey 전략)
    │   └── virtualAssetQueries.ts              [신규] virtualAssetKeys, shouldRetry, classifyVirtualAssetError, virtualAssetErrorMessage
    ├── hooks/
    │   └── useVirtualAssetQueries.ts           [신규] useVirtualHostsQuery(), useHostVmsQuery(hostId)
    ├── model/
    │   ├── virtualAssetPresentation.ts         [신규] displayText/displayNumber/displayList, providerLabel, statusTone
    │   ├── virtualAssetFilters.ts              [수정] CategoryFilter→ProviderFilter, providerOptions, null 미매칭
    │   └── virtualAssetColumns.tsx             [수정] 8+6 컬럼 accessor·표시 헬퍼·Badge(statusRaw)
    ├── types/
    │   └── virtualAsset.ts                     [수정] VirtualizationAsset·VirtualServer 필드 재정의(이름 유지)
    ├── components/
    │   ├── VirtualAssetToolbar.tsx             [수정] 분류=provider 옵션, isRefreshing
    │   ├── VirtualAssetTable.tsx               [수정] hosts·isLoading·isError·errorMessage props, 확장 항상 허용,
    │   │                                              renderSubComponent → <VirtualServerSubTable hostId key={hostId} />
    │   └── VirtualServerSubTable.tsx           [수정] props { hostId }, 내부 useHostVmsQuery, loading/empty/error+retry
    └── repository/                             [삭제] virtualAssetRepository.ts · fixtureVirtualAssetRepository.ts
```

**Structure Decision**: 기존 기능 중심 구조를 유지하고 `api/`·`hooks/`만 추가한다(007·017과 동일 배치). 하위 VM 조회 훅은 **`VirtualServerSubTable` 내부에서 호출**한다 — 이 컴포넌트는 확장된 행에서만 마운트되므로 "펼친 호스트만 활성화 / 일괄 선조회 없음"이 구조적으로 보장되고, 부모가 모든 행의 VM 상태를 들고 있을 필요가 없다. `shared/`에는 추가하지 않는다(도메인 전용).

## 구현 순서 (tasks 단계 입력)

1. `types/virtualAsset.ts` 재정의 → 2. `api/virtualAssetApi.ts`(DTO·요청) → 3. `api/virtualAssetMapper.ts` → 4. `api/virtualAssetQueries.ts` → 5. `hooks/useVirtualAssetQueries.ts` → 6. `model/virtualAssetPresentation.ts` → 7. `model/virtualAssetFilters.ts` 개정 → 8. `model/virtualAssetColumns.tsx` 개정 → 9. `components/VirtualServerSubTable.tsx` → 10. `components/VirtualAssetTable.tsx` → 11. `components/VirtualAssetToolbar.tsx` → 12. `pages/asset/VirtualAssetPage.tsx` → 13. `repository/` 삭제 + 잔여 참조 0건 확인 → 14. DIFF 주석 전수 확인 → 15. 문서 갱신 → 16. lint·build·quickstart §B 검증.

## 핵심 구현 규칙 (Phase 2 결정 요약)

- **조회**: 호스트 목록 1건(고정 key, staleTime 0) + 펼친 호스트 VM(key에 `hostId`, staleTime `Infinity`). focus·reconnect·interval 재조회 전부 off (api-query-contract §2·§3).
- **펼침**: 단일 펼침 유지(D-1). `getRowCanExpand`는 **항상 true**(DIFF-010). `renderSubComponent`는 `key={hostId}`로 재마운트해 이전 호스트 VM이 남지 않게 한다.
- **오류 격리**: VM 쿼리 실패는 펼침 패널 안에서만 표시하고 재시도 버튼을 제공한다 — 호스트 목록은 영향받지 않는다(DIFF-015).
- **표시**: `null` → `-`, **`0`은 `0`**, 배열은 `join(', ')`이되 `null`·`[]` 모두 `-`. 모델은 `null`과 `[]`를 구분해 보존한다(FR-028).
- **상태**: `statusRaw` 보존 + 색만 매핑, 미지 값은 원값 라벨 + 중립 색(DIFF-011).
- **분류**: provider 코드로 필터하고 라벨은 표시에서만 변환(DIFF-003).
- **vmCount**: 서버 값 그대로 표시, 하위 목록 길이로 보정하지 않는다(DIFF-009).
- **새로고침**: 조건·펼침 초기화 → `removeQueries(vmsAll)` → `hosts.refetch()` 순서(api-query-contract §5).
- **금지**: fixture fallback, 조회 성공 토스트, CRUD mutation, 메모리 컬럼, 서버 파라미터 추측, `hostName`·index를 조회 키로 사용.

## Complexity Tracking

위반 없음 — 해당 없음.
