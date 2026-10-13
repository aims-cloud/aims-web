# Implementation Plan: Openstack 네트워크 > 유동 IP UI

**Branch**: `032-openstack-floating-ip` | **Date**: 2026-10-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/032-openstack-floating-ip/spec.md`(clarify 세션 2026-10-12 반영, 3건 확정). plan 지시 11건은 아래 「사용자 요구 → 설계 매핑」과 [research.md](./research.md) R-01~R-19에 반영했다. API 미연동 상태에서 유동 IP 할당·해제·네트워크 변경이 서버에 적용된 것처럼 표시하는 동작은 어디에도 포함하지 않는다.

## 사용자 요구 → 설계 매핑

| # | 요구 | 설계 | 상세 |
|---|---|---|---|
| 1 | `/openstack/network/floating-ips` 미구현 화면을 목록으로 교체 | Openstack 전용 라우트 맵에 element·handle 추가 | D-1, R-12, ui-contract §1 |
| 2 | 안정적인 유동 IP ID로 별도 상세 경로 | `:floatingIpId` = 결정적 UUID(`-8003-`), IP 주소가 아닌 ID로 조회(`getFloatingIp(id)`), 목록 상태 비의존 | D-7, R-14, data-model §8, ui-contract §9 |
| 3 | 플랫폼 표시·활성 메뉴·breadcrumb 유지 | `AppRouteHandle`만 사용, LNB 접두어 매칭(네트워크 그룹 펼침), 페이지 내 제목 중복 없음 | R-17, ui-contract §10 |
| 4 | 목록·하단 상세·별도 상세가 같은 유동 IP 화면 모델 공유 | `selectFloatingIpScreenModel(repo, id, renderStatus)` → `{floatingIp, detailItems, histories}`; 목록 셀과 상세 항목이 같은 `textOrDash`·`FloatingIpStatusBadge` 사용 | D-9, R-15, data-model §7 |
| 5 | 행위 이력 fixture를 선택 유동 IP ID에 종속 | 상수 배열 + `targetId` 참조, repository `listHistories(id)`, 참조 무결성 테스트 | D-12, data-model §1.2·§5, repository-contract C-3·C-8 |
| 6 | innogrid 테이블·검색·버튼·탭·상태 표시·페이지네이션 + 기존 상세 정보 패턴 | 030·031 검증 컴포넌트 세트(Button·IconButton·SearchInput·Table·Tabs·**Badge**) + `KeyValueTable(fullWidthLastRow)`·`ContentCard` | Constitution I, R-13 |
| 7 | 목록과 행위 이력의 검색·페이지 상태 분리 | 목록 상태는 페이지 소유, 이력 탭 상태는 탭 컴포넌트 로컬(`useTabTableState` + Table 로컬 sorting/pagination) | D-3, R-16, ui-contract §5 |
| 8 | 다른 행 선택 시 이전 유동 IP의 상세·이력이 남지 않게 | 패널 비재마운트(활성 탭 유지) + 탭 콘텐츠 `key={floatingIpId}`(탭 상태 초기화·상세 항목 교체) + 셀렉터가 ID로 이력 조회 | D-2, R-01 |
| 9 | 빈 목록·이력 0건·미할당 상태·잘못된 상세 ID 처리 | Table `emptyMessage` 3종 + Fixed "-"/Down Badge(Active ↔ Fixed 불변식) + `OpenstackFloatingIpUnavailable` | D-6, R-09, ui-contract §7 |
| 10 | 화면 모델과 데이터 공급부 분리(API 교체 대비) | repository 인터페이스 3메서드 + 페이지 1줄 주입, Neutron 매핑 책임을 repository에 | D-14, repository-contract C-5·C-7 |
| 11 | Figma 목록·하단 2개 상태·별도 상세를 시각 검증 | quickstart 「Figma 대조 체크」 4영역 | R-18 |

## Summary

`/openstack/network/floating-ips`의 미구현 안내를 유동 IP 목록 화면으로 교체하고 `/openstack/network/floating-ips/:floatingIpId` 상세 페이지를 추가한다. 031 보안 그룹·030 이미지와 **같은 골격**(툴바 + 고정 높이 Table + 하단 비제어 Tabs 패널, 읽기 전용 repository + 결정적 fixture, Openstack 전용 라우트 맵, 선택 규칙 순수 함수, 탭 표/툴바/`useTabTableState`)을 따르되, 도메인은 유동 IP·행위 이력 2종, 목록 5컬럼(상태 Badge 포함), 하단 탭 2개(상세·행위 이력), 상세 정보 7항목(설명 행 전폭), 상세 페이지는 "액션"(비활성) + 카드 + 행위 이력 탭 1개다. 결과 화면이 없는 "프로젝트에 IP 할당"·"액션"(펼침 항목 없음)·엑셀·이력 상세보기는 비활성 + 안내이며 쓰기 경로를 만들지 않는다. Active ↔ Fixed 주소 불변식과 IP 주소 유일성을 fixture 무결성 테스트로 고정한다.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 / Vite (기존 `package.json`)
**Primary Dependencies**: `@innogrid/ui` 0.0.54(028~031과 동일 설치본) — Button(`iconNext`)·IconButton(`excel`·`refresh`)·SearchInput·Table(`useTableSort`·`useTablePagination`·`useTableSelection`·`useClientPagination`)·Tabs·**Badge**(`important`·`neutral`), `react-router-dom`. TanStack Query·Zustand 미사용(서버 상태·전역 상태 없음). DropdownMenu 미사용(액션 항목 미정의)
**Storage**: 없음. 모듈 상수 fixture 2배열
**Testing**: `npm test` = `node --test "tests/**/*.test.ts"`(순수 함수). 화면은 `npm run dev` + 브라우저(quickstart)
**Target Platform**: 데스크톱 브라우저 SPA, Figma 1920 기준
**Project Type**: 프론트엔드 feature 모듈 추가
**Performance Goals**: fixture 27건 + 이력 12건 클라이언트 필터·정렬·페이징 즉시 렌더(SC-001)
**Constraints**: HTTP 요청 0건(SC-006), 신규 패키지 금지, feature 간 import 금지(028~031 모듈 포함), CMP·028~031 코드 불변(SC-008), 가짜 할당·해제·성공 표현 금지, 행위 이력은 샘플임이 드러나는 값만
**Scale/Scope**: 화면 2개, 탭 2종, 표 2종, fixture 엔티티 2종

**미해결 항목**: 없음. clarify 3건 확정, R-01~R-19 결정 완료. 상태 집합(Active·Down·Error)·Pool 이름·Neutron 필드 매핑은 API 연동 시 Swagger 기준 재검토(spec FIP-DIFF-004, repository-contract C-7).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | MCP `list_components` 46종 + 028~031에서 설치본 검증된 Button·IconButton·SearchInput·Table·Tabs·Badge 사용(Badge color 유니온 d.ts 재확인). 2열 정의 리스트·카드·안내 영역은 innogrid 부재가 확인된 `shared/components` 재사용. 신규 Tailwind는 레이아웃(flex·grid·높이·절대 배치·truncate)만. "액션" 드롭다운은 항목이 미정의라 DropdownMenu 대신 030과 같은 비활성 `Button variant="iconNext"` — 디자인 시스템 회피가 아니라 결과 화면 부재에 따른 비활성 처리(R-06) |
| II. Spec-Driven | PASS | spec.md(Figma 4프레임 인벤토리 + Clarification 15건 + FIP-DIFF 12건) 기준. 할당 폼·액션 항목·행위 이력 상세보기 결과를 추측하지 않음(R-06). 충돌(IP 주소 상충·Fixed 라벨·hidden 체크박스·breadcrumb·상세 페이지 "상세 보기"·프레임명 오기·이력 0건)은 spec FIP-DIFF 표에 명시 |
| III. Reuse Before Creation | PASS | 031 페이지 구조·`refreshKey`/`pageResetKey`/`setRowSelectionKeepingCurrent`·repository 패턴·라우트 맵·선택 규칙·탭 표/툴바/`useTabTableState`·`HISTORY_COLUMN_LABELS`, 030 Badge 렌더 주입, `KeyValueTable`·`ContentCard`, `AppRouteHandle` 재사용. 신규 패키지·추상화 없음. 030·031 컴포넌트는 feature 간 import 금지로 유동 IP feature 내 재작성(R-13) |
| IV. Type Safety·Error Handling | PASS | `OsFloatingIp`(status 유니온·null 명시)·`OsFloatingIpHistory` 명시, fixture `satisfies`, 미존재 ID 명시 분기. 비동기·catch 경로 없음 |
| V. Minimal Scope | PASS | 변경: `router.tsx`(맵 항목 1 + 상세 라우트 1), `specs/002/contracts/routes.md`(유동 IP 행 갱신), 신규 `features/openstack-floating-ip/*`·`pages/openstack/OpenstackFloatingIp*Page.tsx`·`tests/openstack-floating-ip/*`. `openstackMenuTree`·028~031·CMP 수정 없음 |

**Post-design 재검토(Phase 1 후)**: 판정 유지. repository는 031과 동일 형태(메서드 3개)라 Complexity Tracking 대상 아님. 선택 규칙 순수 함수의 다섯 번째 복제(R-13)와 탭 표/툴바/`useTabTableState`의 세 번째 복제는 028~031 파일 불변 요구를 지키기 위한 최소 범위 선택이며 「남은 문제」에 승격 후보로 기록한다.

## Project Structure

### Documentation (this feature)

```text
specs/032-openstack-floating-ip/
├── spec.md
├── plan.md                      # 이 파일
├── research.md                  # Phase 0 — R-01~R-19
├── data-model.md                # Phase 1 — 엔티티 2종·Badge 매핑·fixture 분포·무결성·화면 상태·ID 계약
├── quickstart.md                # Phase 1 — 브라우저 검증 V-01~V-33 + Figma 대조 체크 4영역
├── contracts/
│   ├── ui-contract.md           # 라우트·화면 구성·컬럼·탭·상태 전이·비활성 버튼·문구
│   └── repository-contract.md   # 읽기 전용 데이터 경계 C-1~C-8
├── figma-screens/               # 스크린샷 4장
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                            # openstackPageElements/Handles에 floating-ips 추가 + 상세 라우트 1건
├── features/
│   └── openstack-floating-ip/                                # 신규 — 028~031·CMP import 금지
│       ├── types/openstackFloatingIp.ts                      # OsFloatingIp·OsFloatingIpStatus·OsFloatingIpHistory·OsHistoryResult·OsFloatingIpDetailTabId
│       ├── repository/
│       │   ├── openstackFloatingIpRepository.ts              # 인터페이스 3메서드 (contracts/repository-contract.md)
│       │   └── fixtureOpenstackFloatingIpRepository.ts       # fixture 구현 (Map 2개 1회 생성, EMPTY_HISTORIES 공유)
│       ├── mocks/openstackFloatingIpFixtures.ts              # 유동 IP 27 · 이력 ~12
│       ├── model/
│       │   ├── openstackFloatingIpSearch.ts                  # normalizeKeyword·matchesByFields·matchesFloatingIpSearch(ipAddress)
│       │   ├── openstackFloatingIpPresentation.ts            # textOrDash·statusBadgeColor·고정 문구·DISABLED_TITLE
│       │   ├── floatingIpDetailItems.ts                      # buildFloatingIpDetailItems(fip, renderStatus) → KeyValueItem[7], FLOATING_IP_DETAIL_LABELS
│       │   ├── floatingIpScreenModel.ts                      # selectFloatingIpScreenModel(repo, id, renderStatus) → {floatingIp, detailItems, histories} | null
│       │   ├── floatingIpSelection.ts                        # selectedIdOf·reconcileSelection·keepCurrentIfEmpty (031 동일 규칙)
│       │   └── detailTabs.ts                                 # LIST_PANEL_TABS(2)·DETAIL_PAGE_TABS(1)·FLOATING_IP_COLUMN_LABELS·HISTORY_COLUMN_LABELS
│       └── components/
│           ├── OpenstackFloatingIpToolbar.tsx                # 프로젝트에 IP 할당·액션(비활성) + 검색 + 엑셀(비활성)·새로고침
│           ├── OpenstackFloatingIpTable.tsx                  # 5컬럼, 단일 선택, 상태 Badge 셀
│           ├── FloatingIpStatusBadge.tsx                     # Badge + renderFloatingIpStatus (030 패턴)
│           ├── FloatingIpDetailTab.tsx                       # KeyValueTable fullWidthLastRow 래퍼
│           ├── FloatingIpTabToolbar.tsx                      # leading?: ReactNode + 검색 260 + 새로고침 (031 서명 유지)
│           ├── FloatingIpTabTable.tsx                        # grid h-[300px] Table 래퍼
│           ├── FloatingIpHistoryTab.tsx                      # 9컬럼, 상세보기 셀 비활성 버튼
│           ├── tabs/useTabTableState.ts                      # keyword·pageResetKey·refreshKey, pick → string[]
│           ├── OpenstackFloatingIpDetailPanel.tsx            # Tabs 2개 + 우측 "상세 보기"
│           └── OpenstackFloatingIpUnavailable.tsx            # "존재하지 않는 유동 IP입니다." + 목록 링크, OPENSTACK_FLOATING_IP_PATH export
└── pages/openstack/
    ├── OpenstackFloatingIpPage.tsx                           # 목록 + 하단 패널 (선택 상태 소유)
    └── OpenstackFloatingIpDetailPage.tsx                     # 액션(비활성) + 카드 + Tabs 1개

tests/openstack-floating-ip/
├── openstackFloatingIpSearch.test.ts                         # IP 주소 부분 일치·앞부분·"." 단순 포함·공백·대소문자·Pool/상태/Fixed 미검색
├── openstackFloatingIpPresentation.test.ts                   # textOrDash·statusBadgeColor(Active=important, Down/Error=neutral)
├── fixtureIntegrity.test.ts                                  # data-model §5 규칙 전부(ID 형식·유일성·IP 유일·RFC 5737·Active↔Fixed·참조 무결성·분포·샘플 값·Figma IP 미복사)
├── floatingIpScreenModel.test.ts                             # 미존재 → null, detailItems 7개 순서·라벨, histories가 ID로만 묶임, A→B 잔존 없음, 이력 0건 빈 배열
├── floatingIpSelection.test.ts                               # reconcileSelection·keepCurrentIfEmpty·selectedIdOf
└── platformSeparation.test.ts                                # 유동 IP 모듈이 028~031·CMP 모듈을 import하지 않음
```

**Structure Decision**: 030·031과 동일한 feature 구조. 디렉터리 `openstack-floating-ip`, 타입 접두어 `OsFloatingIp*`. 페이지는 기존 `pages/openstack/`에 추가. 031의 탭 표/툴바/`useTabTableState`/HistoryTab/선택 규칙 구조와 030의 Badge 렌더 주입 구조를 가져온다. model 계층은 `.ts`만 두고 JSX 렌더(Badge·TruncatedText)는 components에 둔다(메모리 030 노트). 상세 항목의 span은 `createElement`로 만든다(031 R-16 보완 동일).

## 핵심 설계 결정 (요약 — 상세는 research.md·contracts/)

| # | 결정 | 근거 |
|---|---|---|
| D-1 | 라우트는 Openstack 전용 맵에 항목 추가 + 상세 라우트 1건(031 상세 라우트 뒤). 경로 세그먼트는 메뉴 트리의 `floating-ips`. `openstackMenuTree` 불변 | R-12, 002 SC-012 |
| D-2 | 선택 상태 소유자는 목록 페이지. 패널(Tabs)은 선택 변경 시 재마운트하지 않아 활성 탭 유지. 탭 콘텐츠 2개는 `key={floatingIpId}`로 재마운트해 상세 항목 교체·이력 탭 검색어·정렬·페이지가 새 대상 기준으로 초기화 | R-01, 031 D-2, 사용자 지시 8 |
| D-3 | 목록 상태(검색·선택·정렬·페이지)는 페이지·목록 Table 소유, 이력 탭 상태는 탭 컴포넌트 로컬. 탭 조작은 목록 선택·정렬·페이지에 영향 없음 | R-16, 사용자 지시 7 |
| D-4 | 목록 검색은 IP 주소 단일 컬럼("." 단순 포함), 이력 검색은 사용자. 모두 Enter 적용·1페이지. `matchesByFields(keyword, fields)` 하나로 구현 | R-03(clarify)·R-04 |
| D-5 | 새로고침: 목록은 전체 초기화(`refreshKey` 재마운트), 이력 탭은 그 탭만 초기화하고 선택 유지 | R-05 |
| D-6 | "프로젝트에 IP 할당"(primary)·"액션"(secondary iconNext, 목록·상세)·엑셀·이력 상세보기 셀 비활성 + `title` 안내. 액션 펼침 항목 없음(Figma 미정의). 모달·토스트·DropdownMenu·쓰기 메서드 없음 | R-06(clarify), FIP-DIFF-010 |
| D-7 | "상세 보기" → `navigate('/openstack/network/floating-ips/{id}')`. 상세 handle `['OPENSTACK','네트워크','유동 IP','상세']` / "유동 IP 상세". 상세 페이지 탭은 행위 이력 1개, "상세 보기" 없음(FIP-DIFF-008). 미존재 ID → 안내 + 목록 링크 | R-02·R-11 |
| D-8 | 상태는 `'Active' \| 'Down' \| 'Error'` 저장·원문 표시, `statusBadgeColor` Active → `important`, 그 외 `neutral`. `FloatingIpStatusBadge` 1개를 목록 셀·상세 항목이 공유(`renderFloatingIpStatus` 주입) | R-08(clarify), FIP-DIFF-004, 030 D-8·D-9 |
| D-9 | 하단 패널·상세 페이지는 `selectFloatingIpScreenModel`이 만든 하나의 화면 모델만 받는다. 이력은 셀렉터가 `listHistories(id)`로 조회해 묶으므로 다른 유동 IP의 데이터가 섞일 지점이 없다 | R-15, FR-061 |
| D-10 | 002 `contracts/routes.md` 리프 표 8행(유동 IP)을 구현 상태(목록·상세 경로·handle·specs/032)로 갱신 | FR-005 |
| D-11 | 선택은 ID 기준으로 정렬·페이지 이동에서 유지, 검색·새로고침·필터 결과 이탈 시만 해제. 순수 함수 `floatingIpSelection.ts` | R-16 |
| D-12 | 행위 이력 fixture는 유동 IP당 0~3건의 명시적 샘플(`fixture-user-NN`, RFC 5737 IP, 화면 용어 작업명). 현재 상태·Fixed 주소와의 인과를 암시하는 문구 금지. repository가 실제 필터 결과를 반환 | R-07, FIP-DIFF-012 |
| D-13 | ID 세그먼트: 유동 IP `-8003-`, 이력 `-8023-`. IP 주소는 RFC 5737 대역·fixture 내 유일. 무결성 테스트가 형식·유일성·참조 무결성·Active ↔ Fixed 불변식을 검증 | R-09·R-14 |
| D-14 | API 연동 시 교체 지점: 페이지의 repository 주입 1줄 + `fixtureOpenstackFloatingIpRepository` → Query 기반 구현. Neutron 응답 → `OsFloatingIp` 매핑(`floating_network_id` → Pool 이름, status 표기 변환)은 repository 구현 책임 | C-5·C-7 |
| D-15 | 상세 정보 7항목은 `KeyValueTable fullWidthLastRow`로 4행째 설명을 전폭 표시(Figma 611:25251·611:26683). 목록 "Fixed 주소"·상세 "Fixed IP"는 각 화면 Figma 원문 라벨, 같은 필드·같은 `textOrDash` | R-10, FIP-DIFF-003(clarify) |
| D-16 | `HistoryTable`(shared, CMP 8컬럼)·`EmptyTabContent` 미사용 — Figma 9컬럼·Table `emptyMessage` 사용 | R-13 |

## 구현 순서 (tasks 입력)

1. 타입·fixture(2배열)·repository·포맷(`textOrDash`·`statusBadgeColor`)·검색·상세 항목 빌더·화면 모델 셀렉터·선택 규칙 + 단위 테스트(`npm test` 통과).
2. 라우터 등록(목록·상세) + 002 routes.md 갱신 → 미구현 안내가 사라지는지 확인.
3. 목록: `FloatingIpStatusBadge` → 툴바 → 표(5컬럼) → 페이지(선택·검색·새로고침 상태) → 안내 영역.
4. 탭 공용부: `useTabTableState` → `FloatingIpTabToolbar` → `FloatingIpTabTable`.
5. 하단 패널: 상세 탭(`fullWidthLastRow`) → 이력 탭 → Tabs 2개 + "상세 보기" 연결 → 유동 IP 전환 시 상세·이력 잔존 없음 확인.
6. 상세 페이지: 액션(비활성) → 카드 → Tabs 1개(같은 이력 탭 컴포넌트) → 미존재 ID 안내.
7. 품질 게이트(build·lint·test) → quickstart V-01~V-33 + Figma 대조 체크 4영역.

## 배치·높이 검증 기준 (Figma 대조)

| 영역 | Figma 수치 | 구현 기준 | 검증 |
|---|---|---|---|
| 목록 Table | 헤더 42 + 행 42×10 + 페이징 32 ≈ 504 | 031과 동일 `grid h-[520px] shrink-0` | V-02: 10행 노출, 내부 스크롤 없음 |
| 하단 상세 탭 | 탭 32 + 4행 × 42 = 200 | 자연 높이, 페이지 `overflow-y-auto`, 설명 행 전폭 | V-03 |
| 이력 탭 표 | 툴바 32 + 헤더 42 + 본문 210 + 페이징 32 | `grid h-[300px]`(031 TabTable 동일) | V-06 |
| 상세 페이지 카드 | 헤더 44 + 본문 패딩 20 + 4행 168 | `ContentCard` + `KeyValueTable fullWidthLastRow` | V-13 |
| 목록 컬럼 | 5컬럼 균등(≈325) | `ColDef.size` 미지정(설치본 미반영) | V-02 |

## 남은 문제·후속 후보

- 선택 규칙 순수 함수(`selectedIdOf`·`reconcileSelection`·`keepCurrentIfEmpty`)가 028~032에 다섯 번, 탭 표/툴바/`useTabTableState`가 029·031·032에 세 번, 상태 Badge 렌더 주입이 030·032에 두 번 복제된다. 다음 Openstack 메뉴(볼륨 등) 착수 전 `shared/`로 승격을 별도 증분으로 검토한다(이번 범위에서는 028~031 불변 요구로 보류).
- 상태 집합(Active·Down·Error)·Badge 색·Pool 이름 출처(`floating_network_id` → 이름)·Neutron 필드명은 Swagger 확인 후 재검토(spec FIP-DIFF-004, repository-contract C-7).
- 행위 이력 샘플 행은 API 연동 시 전량 제거되고 대상 ID 조회 엔드포인트로 교체된다(FIP-DIFF-012).
- "액션" 드롭다운 항목·"프로젝트에 IP 할당" 폼이 Figma에 추가되면 별도 증분으로 DropdownMenu·폼을 설계한다(FIP-DIFF-010). 그 전까지 fixture만으로 할당·해제가 완료된 것처럼 보이는 경로는 두지 않는다.
- V-27(1280 폭)은 최대화 창 resize 무효(030·031 선례)로 미실측.
- (구현 중 추가, 2026-10-12) `platformSeparation` 테스트의 금지 토큰(`DropdownMenu`)은 JSDoc 주석에도 걸리므로 주석에는 "드롭다운"으로 쓴다. 경로 상수 `OPENSTACK_FLOATING_IP_PATH`는 `OpenstackFloatingIpUnavailable.tsx` 단일 출처(030·031 선례).

## Complexity Tracking

위반 없음 — 작성 불필요.
