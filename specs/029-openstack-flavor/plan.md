# Implementation Plan: Openstack 컴퓨트 > 사양 UI

**Branch**: `029-openstack-flavor` | **Date**: 2026-10-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/029-openstack-flavor/spec.md`. 1차 plan 지시(확인되지 않는 부분 정리)는 [research.md](./research.md) R-01~R-07, 2차 plan 지시(확정 명세 기반 구현 계획 10건)는 R-13~R-17과 아래 「사용자 요구 → 설계 매핑」에 반영했다. API 미연동 상태에서 서버 작업이 완료된 것처럼 표시하는 동작은 어디에도 포함하지 않는다.

## 사용자 요구 → 설계 매핑

| # | 요구 | 설계 | 상세 |
|---|---|---|---|
| 1 | `/openstack/compute/flavor` 미구현 화면을 목록으로 교체 | Openstack 전용 라우트 맵에 element·handle 추가 | D-1, R-10, ui-contract §1 |
| 2 | 상세 직접 진입·새로고침이 가능한 안정 경로와 fixture ID 매핑 | `:flavorId` = 결정적 UUID, `getFlavor(id)` 조회, 목록 상태 비의존 | D-7, R-13, data-model §7, ui-contract §8 |
| 3 | 플랫폼 표시·메뉴 활성·breadcrumb 유지 | `AppRouteHandle`만 사용, LNB 접두어 매칭, 페이지 내 제목 중복 없음 | R-16, ui-contract §9 |
| 4 | 목록·하단 상세·별도 상세가 하나의 화면 모델 공유 | `selectFlavorScreenModel` + 단일 포맷 모듈 | D-9, R-14, data-model §6 |
| 5 | innogrid UI·AppLayout·토큰 재사용 | 028 검증 컴포넌트 세트, Tailwind는 레이아웃·토큰만 | Constitution I, R-16 |
| 6 | 검색·정렬·페이지네이션 후 선택 대상 명확 | ID 기준 선택 유지, 필터 결과 이탈 시만 해제, 패널이 대상 식별 | D-2, R-15, ui-contract §7 |
| 7 | 하단 상세·행위 이력 전환과 별도 상세 이동 연결 | 비제어 Tabs 유지 + `navigate` | D-2, D-7, R-01, R-02 |
| 8 | 행위 이력 0건·검색 0건·미존재 ID 처리 | `EMPTY_HISTORY`·`EMPTY_SEARCH`·`OpenstackFlavorUnavailable` | D-6, R-04, ui-contract §3·§6 |
| 9 | API 연동 시 fixture 공급부 교체 가능 | repository 인터페이스 + 페이지 1줄 주입, 셀렉터 입력만 교체 | repository-contract C-5, R-14 |
| 10 | Figma 스크린샷 기준 검증 | quickstart 「Figma 대조 체크」 4영역 | R-17 |

## Summary

`/openstack/compute/flavor`의 미구현 안내를 사양 목록 화면으로 교체하고 `/openstack/compute/flavor/:flavorId` 상세 페이지를 추가한다. 028 Openstack 가상서버와 **같은 골격**(툴바 + 고정 높이 Table + 하단 비제어 Tabs 패널, 읽기 전용 repository + 결정적 fixture, Openstack 전용 라우트 맵)을 따르되 도메인은 사양 1종, 탭은 상세·행위 이력 2개다. 행위 이력은 UI만 두고 데이터는 항상 0건이다. 결과 화면이 없는 생성·삭제·액션·엑셀은 비활성 + 안내이며 쓰기 경로를 만들지 않는다.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 / Vite (기존 `package.json`)
**Primary Dependencies**: `@innogrid/ui` 0.0.54 — Button·IconButton(`excel`·`refresh`)·SearchInput·Table(`useTableSort`·`useTablePagination`·`useTableSelection`·`useClientPagination`)·Tabs, `react-router-dom`. TanStack Query·Zustand 미사용(서버 상태·전역 상태 없음)
**Storage**: 없음. 모듈 상수 fixture
**Testing**: `npm test` = `node --test "tests/**/*.test.ts"`(순수 함수). 화면은 `npm run dev` + 브라우저(quickstart)
**Target Platform**: 데스크톱 브라우저 SPA, Figma 1920 기준
**Project Type**: 프론트엔드 feature 모듈 추가
**Performance Goals**: fixture 26건 클라이언트 필터·정렬·페이징 즉시 렌더(SC-001)
**Constraints**: HTTP 요청 0건(SC-006), 신규 패키지 금지, feature 간 import 금지(028 모듈 포함), CMP·028 코드 불변(SC-008), 가짜 성공·가짜 이력 금지
**Scale/Scope**: 화면 2개, 탭 2종, 표 2종(목록·행위 이력), fixture 엔티티 1종(+이력 타입만)

**미해결 항목**: 없음. 1차 확인 사항 R-01~R-07, 구현 보조 R-08~R-12, 2차 요구 R-13~R-17 모두 결정 완료.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | MCP `list_components` 46종 + 028에서 설치본 검증된 Button·IconButton·SearchInput·Table·Tabs 사용. 2열 정의 리스트·카드·안내 영역은 innogrid 부재가 확인된 `shared/components` 재사용. 신규 Tailwind는 레이아웃(flex·grid·높이·절대 배치)만 |
| II. Spec-Driven | PASS | spec.md(Figma 4프레임 인벤토리 + Clarification 8건 + DIFF 6건) 기준. 결과 화면 없는 동작·이력 데이터·액션 메뉴 항목을 추측하지 않음(R-04·R-06). 충돌(Figma 수치 상충·LNB 활성·breadcrumb 단계)은 spec DIFF 표에 명시 |
| III. Reuse Before Creation | PASS | 028 페이지 구조·`refreshKey`/`pageResetKey`/`setRowSelectionKeepingCurrent`·repository 패턴·라우트 맵, `KeyValueTable`·`ContentCard`·`EmptyTabContent`, `AppRouteHandle` 재사용. 신규 패키지·추상화 없음. 탭 툴바·탭 표는 028과 같은 형태로 feature 내 재작성(R-11, feature 간 import 금지) |
| IV. Type Safety·Error Handling | PASS | `OsFlavor`·`OsFlavorHistory`·탭 ID 명시 타입, fixture `satisfies`, 미존재 ID 명시 분기. 비동기·catch 경로 없음 |
| V. Minimal Scope | PASS | 변경: `router.tsx`(맵 항목 1 + 상세 라우트 1), `specs/002/contracts/routes.md`(사양 행 갱신), 신규 `features/openstack-flavor/*`·`pages/openstack/OpenstackFlavor*Page.tsx`·`tests/openstack-flavor/*`. `openstackMenuTree`·028·CMP 수정 없음 |

**Post-design 재검토(Phase 1 후)**: 판정 유지. repository는 028과 동일 형태라 Complexity Tracking 대상 아님. 028 탭 공용 컴포넌트를 복제하는 결정(R-11)은 "shared로 승격"이라는 더 큰 변경을 피한 최소 범위 선택이며 두 feature가 서로 import하지 않는다.

## Project Structure

### Documentation (this feature)

```text
specs/029-openstack-flavor/
├── spec.md
├── plan.md                      # 이 파일
├── research.md                  # Phase 0 — R-01~R-07(사용자 확인 사항) + R-08~R-12
├── data-model.md                # Phase 1 — OsFlavor·이력 타입·상세 항목 순서·fixture 분포·상태 모델
├── quickstart.md                # Phase 1 — 브라우저 검증 V-01~V-19
├── contracts/
│   ├── ui-contract.md           # 라우트·화면 구성·컬럼·상태 전이·비활성 버튼·문구
│   └── repository-contract.md   # 읽기 전용 데이터 경계
├── figma-screens/               # 스크린샷 4장
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                   # openstackPageElements/Handles에 flavor 추가 + 상세 라우트 1건
├── features/
│   └── openstack-flavor/                            # 신규 — 028·CMP import 금지
│       ├── types/openstackFlavor.ts                 # OsFlavor·OsFlavorHistory·OsFlavorDetailTabId
│       ├── repository/
│       │   ├── openstackFlavorRepository.ts         # 인터페이스 (contracts/repository-contract.md)
│       │   └── fixtureOpenstackFlavorRepository.ts  # fixture 구현 (listHistories → 빈 상수)
│       ├── mocks/openstackFlavorFixtures.ts         # 사양 26건
│       ├── model/
│       │   ├── openstackFlavorSearch.ts             # normalizeKeyword·matchesFlavorSearch(name)
│       │   ├── openstackFlavorPresentation.ts       # formatMemory·gb·yesNo·고정 문구·DISABLED_TITLE
│       │   ├── flavorDetailItems.ts                 # buildFlavorDetailItems(flavor) → KeyValueItem[10]
│       │   ├── flavorScreenModel.ts                 # selectFlavorScreenModel(repo, id) → {flavor, detailItems, histories} | null (R-14)
│       │   └── detailTabs.ts                        # LIST_PANEL_TABS(2) · DETAIL_PAGE_TABS(1)
│       └── components/
│           ├── OpenstackFlavorToolbar.tsx           # 생성·삭제·액션(비활성) + 검색 + 엑셀(비활성)·새로고침
│           ├── OpenstackFlavorTable.tsx             # 9컬럼, 단일 선택
│           ├── OpenstackFlavorDetailPanel.tsx       # Tabs 2개 + 우측 "상세 보기"
│           ├── OpenstackFlavorTabToolbar.tsx        # 검색 + 새로고침 (028 TabToolbar와 같은 형태, actions 없음)
│           ├── OpenstackFlavorTabTable.tsx          # 고정 높이 표 래퍼
│           ├── FlavorHistoryTab.tsx                 # 9컬럼 정의 + 0건
│           └── OpenstackFlavorUnavailable.tsx       # "존재하지 않는 사양입니다." + 목록 링크
└── pages/openstack/
    ├── OpenstackFlavorPage.tsx                      # 목록 + 하단 패널 (선택 상태 소유)
    └── OpenstackFlavorDetailPage.tsx                # 삭제·액션(비활성) + 상세 정보 카드 + 행위 이력 탭

tests/openstack-flavor/
├── openstackFlavorSearch.test.ts                    # 사양명 부분 일치·공백·대소문자
├── openstackFlavorPresentation.test.ts              # formatMemory(512→"512 MB", 1536→"1536 MB", 2048→"2 GB"), gb(0)
├── fixtureIntegrity.test.ts                         # data-model §4 규칙 + ID 형식·유일성(R-13)
├── flavorScreenModel.test.ts                        # 미존재 → null, detailItems 10개 순서, 목록 포맷과 동일 값(R-14)
└── platformSeparation.test.ts                       # 사양 모듈이 028·CMP 모듈을 import하지 않음
```

**Structure Decision**: 028과 동일한 feature 구조. 디렉터리 `openstack-flavor`, 타입 접두어 `OsFlavor*`. 페이지는 기존 `pages/openstack/`에 추가.

## 핵심 설계 결정 (요약 — 상세는 research.md·contracts/)

| # | 결정 | 근거 |
|---|---|---|
| D-1 | 라우트는 028 D-1의 Openstack 전용 맵에 항목 추가 + 상세 라우트 1건. `openstackMenuTree` 불변 | R-10, 002 SC-012 |
| D-2 | 선택 상태 소유자는 목록 페이지. 패널(Tabs)은 선택 변경 시 재마운트하지 않아 활성 탭 유지. 탭 콘텐츠만 `key={flavorId}` | R-01, 028 D-2·D-3 |
| D-3 | 검색은 사양명 단일 컬럼·Enter 적용·1페이지·선택 해제 | R-05 |
| D-4 | 새로고침 = `refreshKey` 재마운트 + 검색어·선택 초기화. 탭 새로고침은 탭 로컬만 | R-07, 028 D-5 |
| D-5 | 생성·삭제·액션·엑셀 비활성 + `title` 안내. DropdownMenu·AlertDialog 미사용. repository 쓰기 메서드 없음 | R-06, 028 D-6 |
| D-6 | 행위 이력: 컬럼·검색·새로고침·페이지네이션 UI 배치, `listHistories` 항상 빈 배열, `emptyMessage="행위 이력이 없습니다."` | R-04, 사용자 요구 |
| D-7 | "상세 보기" → `navigate('/openstack/compute/flavor/{id}')`. 상세 페이지 handle `['OPENSTACK','컴퓨트','사양','상세']` / "사양 상세". 상세 페이지에 "상세 보기" 없음. 미존재 ID → 안내 + 목록 링크 | R-02·R-03 |
| D-8 | Memory는 MB 저장·`formatMemory` 표시, 디스크는 GB `gb()`, 정렬은 원시 숫자 | R-08·R-09 |
| D-9 | 하단 패널·상세 페이지는 `selectFlavorScreenModel`이 만든 하나의 화면 모델만 받고, 목록 셀과 상세 항목은 같은 포맷 모듈을 쓴다 | R-14, FR-031·032 |
| D-10 | 002 `contracts/routes.md` 사양 행을 "구현 — specs/029"로 갱신 | FR-005 |
| D-11 | 선택은 ID 기준으로 정렬·페이지 이동에서 유지, 검색·새로고침·필터 결과 이탈 시만 해제. 선택 식별 UI는 Figma 하이라이트 + 상세 탭 첫 행으로 충분, 추가하지 않음 | R-15 |
| D-12 | 상세 경로 파라미터는 fixture UUID 원문. 직접 진입·새로고침은 목록 상태 없이 동일 화면. 미존재는 안내 + 목록 링크 | R-13 |

## 구현 순서 (tasks 입력)

1. 타입·fixture·repository·포맷·검색·화면 모델 셀렉터 + 단위 테스트(`npm test` 통과).
2. 라우터 등록(목록·상세) + 002 routes.md 갱신 → 미구현 안내가 사라지는지 확인.
3. 목록: 툴바 → 표 → 페이지(선택·검색·새로고침 상태).
4. 하단 패널: 상세 탭 → 행위 이력 탭(툴바·표·0건) → "상세 보기" 연결.
5. 상세 페이지: 툴바(비활성) → 카드 → 행위 이력 탭 → 미존재 ID 안내.
6. 품질 게이트(build·lint·test) → quickstart V-01~V-25 + Figma 대조 체크.

## 배치·높이 검증 기준 (Figma 대조)

| 영역 | Figma 수치 | 구현 기준 | 검증 |
|---|---|---|---|
| 목록 Table | 헤더 42 + 행 42×10 + 페이징 32 ≈ 504 | 028과 동일 `grid h-[520px] shrink-0` | V-02: 10행 노출, 내부 스크롤 없음 |
| 하단 상세 탭 | 5행 × 42 = 210 | 자연 높이, 페이지 `overflow-y-auto` | V-03 |
| 행위 이력 표 | 헤더 42 + 본문 210 + 페이징 32 | 028 `OpenstackServerTabTable`과 동일 `grid h-[300px]` | V-04 |
| 상세 페이지 카드 | 헤더 44 + 5행 | `ContentCard` + `KeyValueTable` | V-07 |

## Complexity Tracking

위반 없음 — 작성 불필요.
