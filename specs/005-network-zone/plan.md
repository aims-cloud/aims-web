# Implementation Plan: 네트워크 구역 관리 UI

**Branch**: `005-network-zone` | **Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-network-zone/spec.md`

## Summary

네트워크 > 네트워크 구역 목록·생성 모달·상세 화면 UI를 Figma 3개 노드를 기준으로 구현한다. 백엔드 미연동 단계로, 화면 표시용 ViewModel 타입 + mock fixture를 사용하고 생성·편집·삭제는 UI 흐름까지만 구현한다(데이터 불변). 모든 UI 요소는 innogrid-ui 컴포넌트를 우선 사용하며, 대응 컴포넌트가 없음이 확인된 3종(key-value 상세 테이블, 컨텐츠 헤더 카드, IP 이용률 셀 라벨)만 Tailwind로 직접 구성한다. 기술적 접근은 기존 `features/network-topology`(툴바+테이블+모달) 패턴을 그대로 따른다.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2.8

**Primary Dependencies**: @innogrid/ui 0.0.54(로컬 tgz), react-router-dom 7.18.2, Tailwind CSS 4.3.3. TanStack Query 5.102.6·Zustand 5.0.15는 설치돼 있으나 이 기능에서는 미사용(서버 상태 없음, 전역 상태 불필요 — 전부 페이지 지역 상태)

**Storage**: N/A (mock fixture 상수, 런타임 변경 없음 — clarification Q1=B)

**Testing**: 테스트 러너 미도입 프로젝트. 검증은 `npm run lint` + `npm run build`(tsc -b 포함) + quickstart.md의 수동 시각·상호작용 검증

**Target Platform**: 데스크톱 웹 브라우저 (1920px 기준 디자인)

**Project Type**: SPA 프론트엔드 (Vite)

**Performance Goals**: 모든 조작 1초 이내 반응(SC-002). mock 데이터라 병목 없음. Table 가상 스크롤은 컴포넌트 내장

**Constraints**: innogrid-ui 미문서화 API 사용 금지(constitution I). Figma 임시 asset URL을 코드에 남기지 않음(research.md R-10). API 계약 추측 금지 — ViewModel만 정의

**Scale/Scope**: 화면 2개(목록, 상세) + 모달 2개(생성/편집 공용, 삭제 확인) + 신규 feature 디렉터리 1개. fixture 네트워크 구역 12건, 서브넷 5건 수준

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 모든 Figma 요소를 MCP 문서 + 설치본 타입으로 검증 완료(research.md R-3~R-8 매핑표). 직접 구현 3건은 대응 컴포넌트 부재를 MCP `list_components` 46종 + 설치본 export 전수 대조로 확인·명시함 |
| II. Spec-Driven Development | PASS | spec.md(FR-001~026) 기반. API·권한·검증 정책 추측 없음 — ViewModel만 정의(FR-026). Figma 미정의 요소는 clarification으로 해소됨 |
| III. Reuse Before Creation | PASS | `features/network-topology` 패턴(툴바/테이블/모달/훅 구조), AppLayout 라우트 handle 패턴, 기존 라우터 등록 방식 재사용. 신규 패키지 0건 |
| IV. Type Safety & Explicit Errors | PASS | ViewModel 명시 타입(data-model.md). Table `cell` 콜백 파라미터 타입 명시(`{ row: TableRow<T> }`) — 기존 선례의 알려진 제약. 빈 catch 없음(예외 경로 자체가 없는 정적 데이터) |
| V. Minimal Change Scope | PASS | 기존 파일 변경은 `src/app/router.tsx` 한 곳(라우트 등록). 나머지는 전부 신규 파일 |

**Post-Phase-1 재평가**: PASS 유지 — Phase 1 설계에서 신규 위반 없음. Complexity Tracking 해당 없음.

## Project Structure

### Documentation (this feature)

```text
specs/005-network-zone/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0 — Figma·MCP·설치본 조사 결과와 결정
├── data-model.md        # Phase 1 — ViewModel·화면 상태·fixture 규칙
├── quickstart.md        # Phase 1 — 시각 비교·상호작용 검증 가이드
├── contracts/
│   └── ui-contract.md   # Phase 1 — 라우트·컴포넌트 경계 계약
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                          # [수정] pageElements/pageHandles에 /network/zone 등록 + 상세 동적 라우트 1건 추가
├── pages/
│   ├── NetworkZonePage.tsx                 # [신규] 목록 페이지 — feature 조합 + 지역 UI 상태만
│   └── NetworkZoneDetailPage.tsx           # [신규] 상세 페이지
└── features/
    └── network-zone/
        ├── components/
        │   ├── NetworkZoneToolbar.tsx      # 생성/편집/삭제 + 검색 컬럼 Select + SearchInput + refresh IconButton
        │   ├── NetworkZoneTable.tsx        # Table 래핑(4컬럼, 정렬, 단일 선택, 클라이언트 페이징)
        │   ├── NetworkZoneBottomPanel.tsx  # 행 선택 시 하단 패널(탭 4종 + 상세 보기 버튼)
        │   ├── KeyValueTable.tsx           # [직접 구현] Figma 테이블_좌우 — 2열 라벨-값
        │   ├── ContentCard.tsx             # [직접 구현] Figma 컨텐츠_헤더 카드
        │   ├── NetworkZoneFormModal.tsx    # 생성/편집 공용 Modal(mode prop, 이름 필수 검증)
        │   ├── NetworkZoneDeleteDialog.tsx # AlertDialog 래핑 삭제 확인
        │   ├── SubnetToolbar.tsx           # 상세-서브넷 탭 툴바(버튼 + excel/refresh IconButton)
        │   ├── SubnetTable.tsx             # 7컬럼 테이블, IP 이용률 셀(Progress + 라벨)
        │   └── EmptyTabContent.tsx         # 내용 미정의 탭의 빈 상태 안내
        ├── model/
        │   └── fixtures.ts                 # NETWORK_ZONE_FIXTURES, SUBNET_FIXTURES
        └── types/
            └── networkZone.ts              # NetworkZoneViewModel, SubnetViewModel, 화면 상태 타입
```

**Structure Decision**: 기존 feature 구조(`features/<domain>/{components,model,types}`)를 그대로 따른다. `hooks/`는 만들지 않는다 — Q1=B(데이터 불변) 결정으로 토폴로지의 `useTopologyList` 같은 목록 변이 훅이 불필요하고, 선택·검색·모달 상태는 페이지 지역 상태(`useState`)로 충분하다(constitution IV 상태 배치 원칙). `api/`도 만들지 않는다(API 범위 외).

## Figma → innogrid-ui 매핑표 (요약)

상세 근거(MCP 문서 인용, 설치본 타입 대조)는 [research.md](./research.md) R-3~R-8 참조.

| Figma 요소 (node) | innogrid-ui | 핵심 Props | 직접 구현 |
|---|---|---|---|
| 브레드크럼·페이지 타이틀 (1:40465, 1:40467) | 기존 AppLayout 슬롯 (BreadCrumb) | 라우트 `handle: AppRouteHandle` | — |
| 생성/편집/삭제/상세 보기 버튼 (1:40472~74, 1:46547) | Button | size medium(32px), primary/secondary/tertiary, disabled | — |
| 검색 컬럼 드롭다운 (1:41363) | Select | 단일 선택, `customSize={{width:140}}`, placeholder "선택해주세요." | — |
| 검색창 (1:41364) | SearchInput | `customSize={{width:260}}`, onSearch, placeholder "검색어를 입력해주세요." | — |
| 새로고침·내보내기 아이콘 (1:40478, 1:44327) | IconButton | `icon="refresh"` / `icon="excel"` (설치본 union 확인) | — |
| 목록 테이블 (1:40479) | Table + useTableSort + useTablePagination | 4컬럼 ColDef, `useClientPagination`, `totalCount`, `getRowId` | — |
| 행 단일 선택 하이라이트 (10:110316) | Table | `rowSelection`/`setRowSelection`(단일 모드, `useMultiSelect` 미설정) | — |
| 페이징 (1:40548) | Table 내장 | `usePagination`(기본 true) | — |
| 빈 상태/검색 결과 없음 | Table 내장 | `emptyMessage`, `emptySearchMessage` | — |
| 하단 패널·상세 탭 (1:46544, 1:44314) | Tabs | `labels`, `components`, `value`/`onValueChange` | 탭바 우측 버튼 슬롯 없음 → 래퍼 레이아웃 |
| 생성/편집 모달 (3:56096) | Modal + Input + Textarea | `size={{width:480}}`, `action`, `buttonTitle`, `buttonDisabled`, `subButton` | 필수 별 라벨 행은 선례대로 직접 |
| 삭제 확인 다이얼로그 (Figma 없음, Q3=B) | AlertDialog | `isOpen`, `onClickClose`, `onClickConfirm`, `title`, `confirmButtonText`, `cancelButtonText` | — |
| key-value 상세 테이블 (1:46548, 1:47994) | 대응 없음 | — | **KeyValueTable** (Tailwind) |
| 컨텐츠 헤더 카드 (1:44271) | 대응 없음 | — | **ContentCard** (Tailwind) |
| IP 이용률 셀 (1:48076) | Progress | `value`, `color:'#0066FF'`, `customSize={{height:4}}` | "사용/전체 · %" 라벨 행 직접 |

## 핵심 동작 명세

### Table (목록)

- 컬럼: 이름(name) / 설명(description, null→"-") / 생성 일시(createdAt) / 수정 일시(updatedAt) — 전 컬럼 `useSorting: true`
- 페이징: `useClientPagination`, 초기 `{ pageIndex: 0, pageSize: 10 }`
- 선택: 단일 선택(`rowSelection` 1건). 선택 행 id로 하단 패널 데이터 조회. 검색·새로고침으로 선택 행이 필터 결과에서 사라지면 선택 해제(페이지 컴포넌트에서 파생 검사)
- 검색: `globalFilter`에 확정된 검색어. 검색 컬럼이 선택된 경우 `globalFilterFn`으로 해당 컬럼만 매칭(설치본 `globalFilterFn?: FilterFnOption<T>` 확인). 미선택 시 기본 전체 텍스트 매칭
- 빈 상태: `emptyMessage`(데이터 없음) / `emptySearchMessage`(검색 결과 없음) 구분

### 필터(검색 컬럼 Select)

- 옵션: `[{value:'name',label:'이름'},{value:'description',label:'설명'}]`, null 허용(전체 검색)
- 검색어 확정(onSearch) 시점에만 필터 적용 — 입력 중 실시간 필터링 없음(SearchInput onSearch 계약)

### Modal 상태 (생성/편집 공용 NetworkZoneFormModal)

- `mode: 'create' | 'edit'`, edit 시 `initialValue`로 이름·설명 프리필
- 이름 trim 후 빈 문자열이면 `buttonDisabled: true` (FR-016, US6-2)
- `action`(확정) → `onClose()`만 호출. 데이터 불변, 완료 메시지 없음 (FR-018)
- 취소(`subButton`)·닫기(X, `onRequestClose`) → 입력 상태 폐기. 재오픈 시 초기화(모달 unmount 방식 — `isOpen && <Modal/>` 또는 key 리셋)

### 삭제 확인 (NetworkZoneDeleteDialog)

- AlertDialog 직접 렌더(Provider 훅 대신 — 배선 여부 무관하게 동작 보장). 본문에 대상 구역 이름 포함, `onClickConfirm` → 닫기만

### 상세 라우트

- `/network/zone/:zoneId` — menuTree 리프가 아니므로 `router.tsx`의 children에 leafRoutes와 별도로 1건 추가. `handle: { breadcrumb: ['CMP','네트워크','네트워크 구역','상세'], title: '네트워크 구역 상세' }`
- fixture에서 `zoneId`로 조회, 없으면 목록으로 안내(빈 상세 대신 명시적 미존재 안내)
- **리스크(R-11)**: LNB 활성 상태가 `/network/zone/:zoneId`에서 유지되는지 `useMenuActivation` 매칭 방식 확인 필요 — 구현 시작 시 확인하고 prefix 매칭이 아니면 최소 수정 검토

## Complexity Tracking

위반 없음 — 해당 없음.
