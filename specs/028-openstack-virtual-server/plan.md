# Implementation Plan: Openstack 컴퓨트 > 가상서버 UI

**Branch**: `028-openstack-virtual-server` | **Date**: 2026-10-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/028-openstack-virtual-server/spec.md`

## Summary

`/openstack/compute/virtual-server`의 미구현 안내를 실제 목록 화면으로 교체하고 `/openstack/compute/virtual-server/:serverId` 상세 페이지를 추가한다. 라우터는 Openstack 전용 element·handle 맵을 새로 두어 CMP `pageElements`·`pageHandles`를 건드리지 않는다. 데이터는 읽기 전용 repository 인터페이스 뒤의 결정적 fixture(020 physical-assets 패턴)에서 오고, 화면은 022 가상서버 그룹의 "툴바 + 고정 높이 Table + 하단 Tabs 패널" 구조를 그대로 따른다. 목록 선택 ID 하나가 하단 패널 9개 탭과 상세 페이지의 유일한 조회 키다. 결과 화면이 없는 모든 동작 버튼은 비활성 + 안내이며 쓰기 경로를 만들지 않는다.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 / Vite (기존 `package.json`)
**Primary Dependencies**: `@innogrid/ui` 0.0.54 (Button·IconButton·SearchInput·Table + `useTableSort`·`useTablePagination`·`useTableSelection`·Tabs·Badge·HeaderCheckbox·CellCheckbox·Tooltip), `react-router-dom`. TanStack Query·Zustand는 이 단계에서 사용하지 않음(서버 상태 없음, 전역 상태 없음)
**Storage**: 없음. 세션 메모리 fixture(모듈 상수), 저장·변경 없음
**Testing**: `npm test` = `node --test "tests/**/*.test.ts"` (순수 함수 단위 테스트). 화면 검증은 `npm run dev` + 브라우저(quickstart). vitest·playwright 없음
**Target Platform**: 데스크톱 브라우저 SPA, Figma 1920 기준
**Project Type**: 프론트엔드 SPA feature 모듈 추가
**Performance Goals**: fixture 수십 건을 클라이언트 필터·정렬·페이징으로 즉시 렌더(SC-001 1초)
**Constraints**: HTTP 요청 0건(SC-006), 신규 패키지 금지, feature 간 import 금지, CMP 라우트·컴포넌트 불변(SC-007), 기존 `VirtualServer`·`Vm*` 타입명 충돌 금지(FR-004)
**Scale/Scope**: 화면 2개(목록+하단 패널, 상세 페이지), 탭 9종, 표 7종(목록 1 + 탭 6), fixture 엔티티 7종

**미해결 → research.md**: R-01 Openstack 라우트 예외 매핑 방식, R-02 Tabs `type`·제어 방식(활성 탭 유지), R-03 Table 고정 높이·스크롤 수치, R-04 비활성 버튼 안내 수단, R-05 fixture 분포 설계, R-06 상태 Badge 색 규칙 재사용 여부. NEEDS CLARIFICATION 없음(clarify 3건 반영 완료).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | spec 매핑 표: MCP `list_components`·`get_component_props`(Table·Tabs·Badge·Pagination·DropdownMenu·SearchInput·IconButton) + 설치본 `.d.ts`로 Badge color 7종·IconButton icon(`excel`·`refresh`)·TableProps·TabsProps 확인. 2열 정의 리스트·카드·탭 빈 콘텐츠는 innogrid 부재가 이미 확인된 `shared/components` 재사용(011 R-8). 콘솔 안내 패널만 Tailwind 레이아웃(버튼은 `Button`) — 보고 시 명시 |
| II. Spec-Driven | PASS | spec.md(Figma 10프레임 인벤토리 + Clarification 11건) 기준. API 명세는 이 단계에서 참조하지 않으며 쓰기·전원·콘솔을 추측 구현하지 않음(FR-018·042·051·063). Figma 오류 추정 6건은 spec에 기록 |
| III. Reuse Before Creation | PASS | 022 페이지 구조(툴바·고정 높이 Table·하단 Tabs·`setRowSelectionKeepingCurrent`·`pageResetKey`·`refreshKey`), 020 repository 패턴, `KeyValueTable`·`EmptyTabContent`·`ContentCard`, `AppRouteHandle` 재사용. 신규 패키지 없음 |
| IV. Type Safety·Error Handling | PASS | 상태·전원 상태·탭 ID는 유니온 타입, fixture는 `satisfies` 검증, 선택 ID 미존재는 명시 분기(상세 페이지 "찾을 수 없음"). 빈 catch 없음(비동기 경로 자체가 없음) |
| V. Minimal Scope | PASS | 변경: `router.tsx`(Openstack 맵 추가 + 라우트 2건), `specs/002/contracts/routes.md`(예외 기록), 신규 `features/openstack-virtual-server/*`, `pages/openstack/*`. CMP 코드·`openstackMenuTree`·`NotImplementedPage` 수정 없음 |

**Post-design 재검토(Phase 1 후)**: 판정 유지. repository 인터페이스는 020·015 선례와 동일 형태(읽기 전용, `subscribe` 생략)라 Complexity Tracking 대상 아님.

## Project Structure

### Documentation (this feature)

```text
specs/028-openstack-virtual-server/
├── spec.md
├── plan.md                      # 이 파일
├── research.md                  # Phase 0 — R-01~R-06
├── data-model.md                # Phase 1 — 엔티티·fixture 분포·선택 상태 모델
├── quickstart.md                # Phase 1 — 브라우저 검증 시나리오·Figma 대조
├── contracts/
│   ├── ui-contract.md           # 라우트·화면 구성·탭별 Figma↔fixture↔인터랙션 매핑·상태 전이
│   └── repository-contract.md   # 읽기 전용 데이터 경계
├── figma-screens/               # 스크린샷 10장 (specify 단계)
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                   # openstackPageElements·openstackPageHandles 맵 + 상세 라우트 1건
├── features/
│   └── openstack-virtual-server/                    # 신규 — 다른 feature import 금지
│       ├── types/
│       │   └── openstackServer.ts                   # OsServer·OsServerStatus·OsPowerState·OsServerVolume·… ·OsDetailTabId
│       ├── repository/
│       │   ├── openstackServerRepository.ts         # 읽기 전용 인터페이스 (contracts/repository-contract.md)
│       │   └── fixtureOpenstackServerRepository.ts  # 결정적 fixture 구현 + 무결성 검사
│       ├── mocks/
│       │   └── openstackServerFixtures.ts           # 시드 데이터(서버 23건 + 하위 7종)
│       ├── model/
│       │   ├── openstackServerSearch.ts             # matchesServerSearch(name·alias·ip) + 탭별 matches*
│       │   ├── openstackServerPresentation.ts       # 상태·전원·볼륨 상태 Badge 색/라벨, textOrDash, 용량 포맷
│       │   └── detailTabs.ts                        # 탭 ID·라벨·정의 여부·순서(목록용 9개 / 상세 페이지용 8개)
│       └── components/
│           ├── OpenstackServerToolbar.tsx           # 생성·편집·삭제·액션(비활성) + 검색 + 엑셀·새로고침
│           ├── OpenstackServerTable.tsx             # 12컬럼, 단일 선택, 모니터링 상세보기 비활성 버튼
│           ├── OpenstackServerDetailPanel.tsx       # Tabs 9개 + 우측 "상세 보기" (목록 하단)
│           ├── OpenstackServerDetailItems.tsx       # KeyValueTable items 빌더(상세 탭·상세 카드 공용)
│           ├── OpenstackServerTabToolbar.tsx        # 탭 공용 툴바(비활성 버튼 목록 + 검색 + 새로고침)
│           ├── OpenstackServerTabTable.tsx          # 탭 공용 표 래퍼(정렬·클라이언트 페이징·빈 상태·고정 높이)
│           ├── tabs/
│           │   ├── VolumeTab.tsx · PartitionTab.tsx · ActionLogTab.tsx
│           │   ├── AlarmTab.tsx · TagTab.tsx · HistoryTab.tsx
│           │   ├── LogTab.tsx                       # 안내만
│           │   └── ConsoleTab.tsx                   # Figma 문구 + 비활성 연결
│           └── OpenstackServerUnavailable.tsx       # 상세 페이지 "찾을 수 없음" + 목록 링크
└── pages/openstack/
    ├── OpenstackVirtualServerPage.tsx               # 목록 + 하단 패널 (선택 상태 소유)
    └── OpenstackVirtualServerDetailPage.tsx         # 상세 정보 카드 + 탭 8개

tests/openstack-virtual-server/
├── openstackServerSearch.test.ts                    # 검색 규칙(공백·대소문자·3컬럼)
├── fixtureIntegrity.test.ts                         # 하위 fixture의 serverId·volumeId 참조 무결성, 분포(FR-061·062)
└── detailTabs.test.ts                               # 탭 순서·정의 여부·상세 페이지 8개 파생
```

**Structure Decision**: 기존 feature 구조(`types/repository/mocks/model/components` + `pages/`)를 따른다. 디렉터리명 `openstack-virtual-server`와 타입 접두어 `Os*`로 CMP `virtual-server-group`·`virtual-assets`와 분리한다(FR-004). 페이지 디렉터리는 라우트 접두어에 맞춰 `pages/openstack/`을 신설한다.

## 핵심 설계 결정 (요약 — 상세는 research.md·contracts/)

| # | 결정 | 근거 |
|---|---|---|
| D-1 | 라우터에 `openstackPageElements`·`openstackPageHandles` 맵을 신설하고 `openstackLeafRoutes`가 이를 조회(없으면 `NotImplementedPage`). CMP `pageElements`는 조회하지 않음 | 002 SC-012(CMP 페이지가 Openstack에 연결 금지) 유지. research R-01 |
| D-2 | 선택 상태의 단일 소유자는 목록 페이지. `selectedServerId`를 하단 패널에 props로 내리고, **패널(Tabs)은 선택이 바뀌어도 재마운트하지 않는다**(022는 `key={id}` 재마운트라 탭이 초기화됨). Tabs는 비제어로 두어 활성 탭이 자연히 유지되고, 선택이 해제돼 안내 상태가 되면 패널이 언마운트되어 다음 선택은 상세 탭부터 시작 | FR-021·022. 설치본 Tabs는 automatic 모드에서 내부 인덱스가 항상 0으로 시작해 `value` 제어로는 초기 탭을 맞출 수 없음(research R-02) |
| D-3 | 탭 내부 표의 검색어·정렬·페이지 상태는 탭 컴포넌트 로컬이며 `key={serverId}`로 탭 컴포넌트만 재마운트 | FR-022 후반(탭 내부 상태 초기화)과 FR-045(탭 새로고침은 탭만)를 한 메커니즘으로 충족 |
| D-4 | 목록 필터는 Table 밖 `useMemo`(`matchesServerSearch`), 정렬·페이징은 Table 내장(`useClientPagination`). 필터 결과에 선택 ID가 없으면 `useEffect`로 선택 해제 | 022·013 선례(참조 고정 안 하면 pageIndex 리셋). FR-014·023 |
| D-5 | 새로고침 = `refreshKey` 증가로 툴바·Table 재마운트 + 검색어·선택 초기화. fixture는 모듈 상수라 "다시 읽기"는 `repository.list()` 재호출 | FR-017, clarify Q3. 가짜 지연 없음 |
| D-6 | 비활성 버튼 안내는 `Button title`(네이티브 툴팁) 통일. innogrid `Tooltip` 래핑은 비활성 요소에 포커스가 가지 않아 미사용 | 022 "동작" 버튼 선례. research R-04 |
| D-7 | repository는 읽기 전용 7개 `get*` 메서드, `subscribe` 없음 | FR-063(쓰기 금지), 018·013 읽기 전용 선례. API 연동 시 TanStack Query 훅으로 교체하고 컴포넌트 props 형태 유지 |
| D-8 | 상태 Badge: `Active`/`Running`/`In Use` → `important`, `Shutoff`/`Shutdown` → `neutral`. 라벨은 Figma 영문 그대로 | spec FR-012·044. 022 `statusBadgeColor` 규칙과 동일하나 타입이 달라 feature 내 재정의(feature 간 import 금지) |
| D-9 | 상세 페이지는 `useParams().serverId` → `repository.getServer(id)`; `undefined`면 `OpenstackServerUnavailable`. 카드 아래 탭은 `detailTabs.ts`에서 상세 탭을 제외한 8개로 파생, 기본 볼륨, "상세 보기" 버튼 없음 | FR-055~058, 022 상세 페이지 `GroupUnavailable` 패턴 |
| D-10 | 002 `contracts/routes.md` Openstack 리프 표의 가상서버 행을 "구현(028)"으로 갱신하고 라우터 규칙 절에 예외 문장을 추가. `openstackMenuTree.ts`·`NotImplementedPage`는 수정하지 않음 | FR-005, 헌장 V |

## 배치·높이·스크롤 검증 기준 (Figma 스크린샷 대조)

| 영역 | Figma 수치(1920 기준) | 구현 기준 | 검증 방법 |
|---|---|---|---|
| 목록 Table | 헤더 42 + 행 42×10 + 페이징 32(+여백) ≈ 504~520 | 022와 동일 `grid h-[520px] shrink-0` 래퍼(가상 스크롤 필수) | quickstart V-02: 10행 모두 보이고 내부 스크롤 없음 |
| 하단 패널 | 탭 32 + 콘텐츠. 상세 탭 15행×42 = 630 | 패널은 높이 고정 없이 자연 높이, 페이지 컨테이너 `overflow-y-auto`가 세로 스크롤 담당 | quickstart V-03: 상세 탭 15행 전부 보이고 페이지 스크롤로 도달 |
| 탭 표 | 헤더 42 + 본문 ≈ 210 + 페이징 | `grid h-[300px]` 고정(헤더+5행+페이징) — 022 하단 표 `h-[260px]`보다 페이징 32 추가 | quickstart V-04: 볼륨 1행·0행·3행에서 높이 일정 |
| 콘솔 패널 | 회색 패널 높이 ≈ 450 | `min-h-[450px]` 회색 배경, 중앙 정렬 | quickstart V-06 |
| 상세 페이지 카드 | 카드 헤더 44 + 15행 | `ContentCard` + `KeyValueTable fullWidthLastRow` | quickstart V-07 |

## Complexity Tracking

위반 없음 — 작성 불필요.
