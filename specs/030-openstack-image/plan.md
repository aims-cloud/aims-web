# Implementation Plan: Openstack 컴퓨트 > 이미지 UI

**Branch**: `030-openstack-image` | **Date**: 2026-10-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/030-openstack-image/spec.md`(clarify 세션 2026-10-02 반영). plan 지시 9건은 아래 「사용자 요구 → 설계 매핑」과 [research.md](./research.md) R-01~R-18에 반영했다. API 미연동 상태에서 서버 작업이 완료된 것처럼 표시하는 동작은 어디에도 포함하지 않는다.

## 사용자 요구 → 설계 매핑

| # | 요구 | 설계 | 상세 |
|---|---|---|---|
| 1 | `/openstack/compute/image` 미구현 화면을 목록으로 교체 | Openstack 전용 라우트 맵에 element·handle 추가 | D-1, R-11, ui-contract §1 |
| 2 | 안정적인 이미지 ID로 별도 상세 경로 구성 | `:imageId` = 결정적 UUID(`-8001-` 세그먼트), `getImage(id)` 조회, 목록 상태 비의존 | D-7, R-13, data-model §7, ui-contract §8 |
| 3 | 목록·하단 상세·별도 상세가 하나의 화면 모델 공유 | `selectImageScreenModel` + 단일 포맷 모듈 + 단일 `ImageStatusBadge` | D-9, R-14, data-model §6 |
| 4 | 플랫폼 표시·활성 메뉴·breadcrumb 유지 | `AppRouteHandle`만 사용, LNB 접두어 매칭, 페이지 내 제목 중복 없음 | R-16, ui-contract §9 |
| 5 | innogrid 테이블·검색·버튼·상태 표시·페이지네이션 + 기존 상세 정보 패턴 재사용 | 028·029 검증 컴포넌트 세트 + `Badge`, `KeyValueTable`·`ContentCard` | Constitution I, R-12 |
| 6 | 검색·정렬·페이지 이동 후 선택 행과 상세 정보 관계 명확화 | ID 기준 선택 유지, 필터 결과 이탈·검색·새로고침 시만 해제, 순수 함수로 분리 | D-11, R-15, ui-contract §7 |
| 7 | 검색 결과 없음·잘못된 상세 ID·긴 이미지명 처리 | `EMPTY_SEARCH`·`OpenstackImageUnavailable`·`truncate + title` | D-6, D-12, R-10, ui-contract §10 |
| 8 | fixture 공급부 분리·API 연동 지점 명확화 | repository 인터페이스 + 페이지 1줄 주입, 크기 단위 변환 책임을 repository에 | repository-contract C-5·C-8, R-14 |
| 9 | Figma 세 화면 상태를 스크린샷 기준 시각 검증 | quickstart 「Figma 대조 체크」 3영역 | R-17 |

## Summary

`/openstack/compute/image`의 미구현 안내를 이미지 목록 화면으로 교체하고 `/openstack/compute/image/:imageId` 상세 페이지를 추가한다. 029 Openstack 사양과 **같은 골격**(툴바 + 고정 높이 Table + 하단 비제어 Tabs 패널, 읽기 전용 repository + 결정적 fixture, Openstack 전용 라우트 맵, 선택 규칙 순수 함수)을 따르되 도메인은 이미지 1종, 목록 7컬럼(상태 Badge 포함), 하단 탭은 "상세" 1개, 상세 페이지는 편집·삭제·액션(비활성) + 카드만이다. 행위 이력은 Figma에 없으므로 UI·타입·repository 메서드 어느 것도 만들지 않는다. 결과 화면이 없는 생성·편집·삭제·액션·엑셀은 비활성 + 안내이며 쓰기 경로를 만들지 않는다.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 / Vite (기존 `package.json`)
**Primary Dependencies**: `@innogrid/ui` 0.0.54 — Button·IconButton(`excel`·`refresh`)·SearchInput·Table(`useTableSort`·`useTablePagination`·`useTableSelection`·`useClientPagination`)·Tabs·Badge(`color: 'important' | 'neutral'`, 028 설치본 검증), `react-router-dom`. TanStack Query·Zustand 미사용(서버 상태·전역 상태 없음)
**Storage**: 없음. 모듈 상수 fixture
**Testing**: `npm test` = `node --test "tests/**/*.test.ts"`(순수 함수). 화면은 `npm run dev` + 브라우저(quickstart)
**Target Platform**: 데스크톱 브라우저 SPA, Figma 1920 기준
**Project Type**: 프론트엔드 feature 모듈 추가
**Performance Goals**: fixture 27건 클라이언트 필터·정렬·페이징 즉시 렌더(SC-001)
**Constraints**: HTTP 요청 0건(SC-006), 신규 패키지 금지, feature 간 import 금지(028·029 모듈 포함), CMP·028·029 코드 불변(SC-008), 가짜 성공 금지, 행위 이력 미생성
**Scale/Scope**: 화면 2개, 탭 1종, 표 1종, fixture 엔티티 1종

**미해결 항목**: 없음. clarify 5건 확정, R-01~R-18 결정 완료. 디스크 포맷 추가 값·크기 MB 단위는 [제안]으로 API 연동 시 재검토(spec DIFF-008).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | MCP `list_components` 46종 + 028·029에서 설치본 검증된 Button·IconButton·SearchInput·Table·Tabs·Badge 사용. 상태 표시는 innogrid `Badge`(직접 구현 금지). 2열 정의 리스트·카드·안내 영역은 innogrid 부재가 확인된 `shared/components` 재사용. 신규 Tailwind는 레이아웃(flex·grid·높이·절대 배치·truncate)만 |
| II. Spec-Driven | PASS | spec.md(Figma 3프레임 인벤토리 + Clarification 15건 + DIFF 8건) 기준. 결과 화면 없는 동작·행위 이력·액션 메뉴 항목·shared/community 가시성을 추측하지 않음(R-05·R-07). 충돌(라벨 "상세"·보호됨 "공용"·ID "-"·breadcrumb 단계)은 spec DIFF 표에 명시 |
| III. Reuse Before Creation | PASS | 029 페이지 구조·`refreshKey`/`pageResetKey`/`setRowSelectionKeepingCurrent`·repository 패턴·라우트 맵·선택 규칙 순수 함수, 028 Badge 색 매핑, `KeyValueTable`·`ContentCard`, `AppRouteHandle` 재사용. 신규 패키지·추상화 없음. 029 컴포넌트는 feature 간 import 금지로 이미지 feature 내 재작성(R-12) |
| IV. Type Safety·Error Handling | PASS | `OsImage`·`OsImageStatus`·`OsImageVisibility`·`OsImageDiskFormat` 유니온 명시, fixture `satisfies`, 미존재 ID 명시 분기. 비동기·catch 경로 없음 |
| V. Minimal Scope | PASS | 변경: `router.tsx`(맵 항목 1 + 상세 라우트 1), `specs/002/contracts/routes.md`(이미지 행 갱신), 신규 `features/openstack-image/*`·`pages/openstack/OpenstackImage*Page.tsx`·`tests/openstack-image/*`. `openstackMenuTree`·028·029·CMP 수정 없음 |

**Post-design 재검토(Phase 1 후)**: 판정 유지. repository는 029와 동일 형태라 Complexity Tracking 대상 아님. 선택 규칙 순수 함수의 세 번째 복제(R-12)는 029·028 파일 불변 요구를 지키기 위한 최소 범위 선택이며 「남은 문제」에 승격 후보로 기록한다.

## Project Structure

### Documentation (this feature)

```text
specs/030-openstack-image/
├── spec.md
├── plan.md                      # 이 파일
├── research.md                  # Phase 0 — R-01~R-18
├── data-model.md                # Phase 1 — OsImage·상세 항목 순서·fixture 분포·상태 모델·ID 계약
├── quickstart.md                # Phase 1 — 브라우저 검증 V-01~V-25 + Figma 대조 체크
├── contracts/
│   ├── ui-contract.md           # 라우트·화면 구성·컬럼·상태 전이·비활성 버튼·문구·긴 이름
│   └── repository-contract.md   # 읽기 전용 데이터 경계 C-1~C-8
├── figma-screens/               # 스크린샷 3장
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                   # openstackPageElements/Handles에 image 추가 + 상세 라우트 1건
├── features/
│   └── openstack-image/                             # 신규 — 028·029·CMP import 금지
│       ├── types/openstackImage.ts                  # OsImage·OsImageStatus·OsImageVisibility·OsImageDiskFormat·OsImageDetailTabId
│       ├── repository/
│       │   ├── openstackImageRepository.ts          # 인터페이스 2메서드 (contracts/repository-contract.md)
│       │   └── fixtureOpenstackImageRepository.ts   # fixture 구현 (Map 1회 생성)
│       ├── mocks/openstackImageFixtures.ts          # 이미지 27건
│       ├── model/
│       │   ├── openstackImageSearch.ts              # normalizeKeyword·matchesImageSearch(name)
│       │   ├── openstackImagePresentation.ts        # formatSize·visibilityLabel·yesNo·statusBadgeColor·고정 문구·DISABLED_TITLE
│       │   ├── imageDetailItems.ts                  # buildImageDetailItems(image) → KeyValueItem[8]
│       │   ├── imageScreenModel.ts                  # selectImageScreenModel(repo, id) → {image, detailItems} | null
│       │   ├── imageSelection.ts                    # selectedIdOf·reconcileSelection·keepCurrentIfEmpty (029 동일 규칙)
│       │   └── detailTabs.ts                        # LIST_PANEL_TABS(1: 상세)
│       └── components/
│           ├── ImageStatusBadge.tsx                 # Badge color=statusBadgeColor — 목록 셀·상세 항목 공용
│           ├── OpenstackImageToolbar.tsx            # 생성·편집·삭제·액션(비활성) + 검색 + 엑셀(비활성)·새로고침
│           ├── OpenstackImageTable.tsx              # 7컬럼, 단일 선택, 이름 셀 truncate+title
│           ├── ImageDetailTab.tsx                   # KeyValueTable 래퍼
│           ├── OpenstackImageDetailPanel.tsx        # Tabs 1개 + 우측 "상세 보기"
│           └── OpenstackImageUnavailable.tsx        # "존재하지 않는 이미지입니다." + 목록 링크, OPENSTACK_IMAGE_PATH export
└── pages/openstack/
    ├── OpenstackImagePage.tsx                       # 목록 + 하단 패널 (선택 상태 소유)
    └── OpenstackImageDetailPage.tsx                 # 편집·삭제·액션(비활성) + 상세 정보 카드

tests/openstack-image/
├── openstackImageSearch.test.ts                     # 이미지명 부분 일치·공백·대소문자·타 컬럼 미검색
├── openstackImagePresentation.test.ts               # formatSize(12→"12 MB", 1536→"1536 MB", 2048→"2 GB"), visibilityLabel, statusBadgeColor
├── fixtureIntegrity.test.ts                         # data-model §4 규칙 + ID 형식·유일성 + Figma 행 미복사
├── imageScreenModel.test.ts                         # 미존재 → null, detailItems 8개 순서·라벨 "상태", 목록 포맷과 동일 값, A→B 잔존 없음
├── imageSelection.test.ts                           # reconcileSelection·keepCurrentIfEmpty·selectedIdOf
└── platformSeparation.test.ts                       # 이미지 모듈이 028·029·CMP 모듈을 import하지 않음, 028 fixture image 문자열 미참조
```

**Structure Decision**: 029와 동일한 feature 구조. 디렉터리 `openstack-image`, 타입 접두어 `OsImage*`. 페이지는 기존 `pages/openstack/`에 추가. 행위 이력 관련 파일(TabToolbar·TabTable·useTabTableState·HistoryTab)은 만들지 않는다.

## 핵심 설계 결정 (요약 — 상세는 research.md·contracts/)

| # | 결정 | 근거 |
|---|---|---|
| D-1 | 라우트는 Openstack 전용 맵에 항목 추가 + 상세 라우트 1건(029 상세 라우트 뒤). `openstackMenuTree` 불변 | R-11, 002 SC-012 |
| D-2 | 선택 상태 소유자는 목록 페이지. 패널(Tabs)은 선택 변경 시 재마운트하지 않고 탭 콘텐츠만 `key={imageId}` | R-01, 029 D-2 |
| D-3 | 검색은 이미지명 단일 컬럼·Enter 적용·1페이지·선택 해제 | R-03(clarify) |
| D-4 | 새로고침 = `refreshKey` 재마운트 + 검색어·선택 초기화. 탭 새로고침 없음 | R-04(clarify) |
| D-5 | 생성·편집·삭제·액션·엑셀 비활성 + `title` 안내. DropdownMenu·AlertDialog·Modal·토스트 미사용. repository 쓰기 메서드 없음 | R-05(clarify) |
| D-6 | 행위 이력: 탭·표·타입·repository 메서드 모두 없음. 상세 페이지는 카드로 끝 | spec DIFF-005, C-7 |
| D-7 | "상세 보기" → `navigate('/openstack/compute/image/{id}')`. 상세 handle `['OPENSTACK','컴퓨트','이미지','상세']` / "이미지 상세". 미존재 ID → 안내 + 목록 링크 | R-02 |
| D-8 | 상태는 `ImageStatusBadge`(Active → `important`, 그 외 → `neutral`), 가시성 "공용"/"비공용", 보호됨 "예"/"아니오", 크기 MB 저장·`formatSize` 표시, 정렬은 원시 값 | R-07·R-08 |
| D-9 | 하단 패널·상세 페이지는 `selectImageScreenModel`이 만든 하나의 화면 모델만 받고, 목록 셀과 상세 항목은 같은 포맷 모듈·같은 Badge 컴포넌트를 쓴다. 상세 라벨은 "상태"(Figma "상세" 미채택) | R-06·R-14, FR-030~032 |
| D-10 | 002 `contracts/routes.md` 이미지 행을 "구현 — specs/030"으로 갱신 | FR-005 |
| D-11 | 선택은 ID 기준으로 정렬·페이지 이동에서 유지, 검색·새로고침·필터 결과 이탈 시만 해제. 규칙은 순수 함수 `imageSelection.ts`로 분리해 node 테스트 | R-15 |
| D-12 | 긴 이미지명은 목록 셀·상세 항목 모두 `truncate` + `title={name}`. 컬럼 폭·행 높이 불변. fixture에 60자 초과 1건 | R-10 |
| D-13 | 상세 경로 파라미터는 fixture UUID 원문(`-8001-` 세그먼트로 029와 구분). 직접 진입·새로고침은 목록 상태 없이 동일 화면 | R-13 |
| D-14 | API 연동 시 교체 지점: 페이지의 repository 주입 1줄 + `fixtureOpenstackImageRepository` → Query 기반 구현. 크기 바이트→MB 변환은 repository 구현 책임 | C-5·C-8 |

## 구현 순서 (tasks 입력)

1. 타입·fixture·repository·포맷·검색·화면 모델 셀렉터·선택 규칙 + 단위 테스트(`npm test` 통과).
2. 라우터 등록(목록·상세) + 002 routes.md 갱신 → 미구현 안내가 사라지는지 확인.
3. 목록: `ImageStatusBadge` → 툴바 → 표 → 페이지(선택·검색·새로고침 상태).
4. 하단 패널: 상세 탭(1개) → "상세 보기" 연결.
5. 상세 페이지: 툴바(편집·삭제·액션 비활성) → 카드 → 미존재 ID 안내.
6. 품질 게이트(build·lint·test) → quickstart V-01~V-25 + Figma 대조 체크 3영역.

## 배치·높이 검증 기준 (Figma 대조)

| 영역 | Figma 수치 | 구현 기준 | 검증 |
|---|---|---|---|
| 목록 Table | 헤더 42 + 행 42×10 + 페이징 32 ≈ 504 | 029와 동일 `grid h-[520px] shrink-0` | V-02: 10행 노출, 내부 스크롤 없음 |
| 하단 상세 탭 | 탭 32 + 4행 × 42 = 168 | 자연 높이, 페이지 `overflow-y-auto` | V-03 |
| 상세 페이지 카드 | 헤더 44 + 본문 패딩 20 + 4행 168 | `ContentCard` + `KeyValueTable` | V-06 |
| 이미지명 셀 | 232px 컬럼 | `truncate` + `title` | V-15 |

## 남은 문제·후속 후보

- 선택 규칙 순수 함수(`selectedIdOf`·`reconcileSelection`·`keepCurrentIfEmpty`)가 028·029·030에 세 번 복제된다. 다음 Openstack 메뉴(키페어 등) 착수 시 `shared/`로 승격을 별도 증분으로 검토한다(이번 범위에서는 028·029 불변 요구로 보류).
- 크기 단위(MB)·디스크 포맷 추가 값은 Swagger 확인 후 재검토(spec DIFF-008, [제안]).

## Complexity Tracking

위반 없음 — 작성 불필요.
