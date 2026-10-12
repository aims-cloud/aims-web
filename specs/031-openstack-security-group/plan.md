# Implementation Plan: Openstack 네트워크 > 보안 그룹 UI

**Branch**: `031-openstack-security-group` | **Date**: 2026-10-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/031-openstack-security-group/spec.md`(clarify 세션 2026-10-12 반영, 3건 확정). plan 지시 11건은 아래 「사용자 요구 → 설계 매핑」과 [research.md](./research.md) R-01~R-18에 반영했다. API 미연동 상태에서 보안 그룹·규칙이 서버에 적용된 것처럼 표시하는 동작은 어디에도 포함하지 않는다.

## 사용자 요구 → 설계 매핑

| # | 요구 | 설계 | 상세 |
|---|---|---|---|
| 1 | `/openstack/network/security-groups` 미구현 화면을 목록으로 교체 | Openstack 전용 라우트 맵에 element·handle 추가 | D-1, R-11, ui-contract §1 |
| 2 | 직접 진입·새로고침 가능한 안정적인 상세 경로 | `:securityGroupId` = 결정적 UUID(`-8002-`), `getSecurityGroup(id)` 조회, 목록 상태 비의존 | D-7, R-13, data-model §8, ui-contract §10 |
| 3 | 플랫폼 표시·활성 메뉴·breadcrumb 유지 | `AppRouteHandle`만 사용, LNB 접두어 매칭(네트워크 그룹 펼침), 페이지 내 제목 중복 없음 | R-16, ui-contract §11 |
| 4 | 목록·하단 상세·별도 상세가 하나의 화면 모델 공유 | `selectSecurityGroupScreenModel` → `{group, detailItems, rules, histories}` | D-9, R-14, data-model §7 |
| 5 | 규칙·행위 이력을 보안 그룹 ID 종속 fixture로 분리 | 상수 배열 3개 + `securityGroupId`/`targetId` 참조, repository `listRules(id)`·`listHistories(id)`, 참조 무결성 테스트 | D-8, data-model §1·§5, repository-contract C-3·C-8 |
| 6 | innogrid 테이블·검색·버튼·탭·페이지네이션 + 기존 상세 정보 컴포넌트 우선 | 028~030 검증 컴포넌트 세트 + `KeyValueTable`·`ContentCard` | Constitution I, R-12 |
| 7 | 목록과 규칙 테이블의 검색·정렬·페이지 상태 분리 | 목록 상태는 페이지 소유, 규칙·이력 탭 상태는 탭 컴포넌트 로컬(`useTabTableState` + Table 로컬 sorting/pagination) | D-3, R-15, ui-contract §6 |
| 8 | 다른 보안 그룹 선택 시 하단 규칙·이력이 새 대상 데이터로 전환 | 패널 비재마운트(활성 탭 유지) + 탭 콘텐츠 `key={securityGroupId}`(탭 상태 초기화) + 셀렉터가 ID로 규칙·이력 조회 | D-2, R-01 |
| 9 | 빈 목록·규칙 0건·이력 0건·잘못된 상세 ID 처리 | Table `emptyMessage` 4종 + `OpenstackSecurityGroupUnavailable` | D-6, ui-contract §8 |
| 10 | 화면 모델과 데이터 공급부 분리(API 교체 대비) | repository 인터페이스 4메서드 + 페이지 1줄 주입, Neutron 매핑 책임을 repository에 | D-14, repository-contract C-5·C-7 |
| 11 | Figma 목록·하단 3개 상태·별도 상세를 각각 시각 검증 | quickstart 「Figma 대조 체크」 5영역 | R-17 |

## Summary

`/openstack/network/security-groups`의 미구현 안내를 보안 그룹 목록 화면으로 교체하고 `/openstack/network/security-groups/:securityGroupId` 상세 페이지를 추가한다. 029 Openstack 사양·030 이미지와 **같은 골격**(툴바 + 고정 높이 Table + 하단 비제어 Tabs 패널, 읽기 전용 repository + 결정적 fixture, Openstack 전용 라우트 맵, 선택 규칙 순수 함수)을 따르되, 도메인은 보안 그룹·규칙·행위 이력 3종, 목록 3컬럼(Badge 없음), 하단 탭 3개(상세·보안 그룹 규칙·행위 이력), 상세 페이지는 삭제(비활성) + 카드 + 탭 2개다. 규칙 탭은 자체 툴바(생성·삭제 비활성·검색·새로고침)와 7컬럼 표를 가진 두 번째 데이터 표이며, 규칙·이력은 보안 그룹 ID에 종속된 fixture에서 셀렉터가 묶는다. 결과 화면이 없는 생성·삭제·규칙 생성·삭제·엑셀은 비활성 + 안내이며 쓰기 경로를 만들지 않는다.

## Technical Context

**Language/Version**: TypeScript 5 / React 19 / Vite (기존 `package.json`)
**Primary Dependencies**: `@innogrid/ui`(028~030과 동일 설치본) — Button·IconButton(`excel`·`refresh`)·SearchInput·Table(`useTableSort`·`useTablePagination`·`useTableSelection`·`useClientPagination`)·Tabs, `react-router-dom`. Badge 미사용(상태 컬럼 없음). TanStack Query·Zustand 미사용(서버 상태·전역 상태 없음)
**Storage**: 없음. 모듈 상수 fixture 3배열
**Testing**: `npm test` = `node --test "tests/**/*.test.ts"`(순수 함수). 화면은 `npm run dev` + 브라우저(quickstart)
**Target Platform**: 데스크톱 브라우저 SPA, Figma 1920 기준
**Project Type**: 프론트엔드 feature 모듈 추가
**Performance Goals**: fixture 26건 + 규칙 45건 + 이력 12건 클라이언트 필터·정렬·페이징 즉시 렌더(SC-001)
**Constraints**: HTTP 요청 0건(SC-006), 신규 패키지 금지, feature 간 import 금지(028~030 모듈 포함), CMP·028~030 코드 불변(SC-008), 가짜 성공·정책 변경 표현 금지, 행위 이력은 샘플임이 드러나는 값만
**Scale/Scope**: 화면 2개, 탭 3종, 표 3종, fixture 엔티티 3종

**미해결 항목**: 없음. clarify 3건 확정, R-01~R-18 결정 완료. 규칙 값 집합·Remote 상호 배타는 확정됐으나 API 연동 시 Swagger enum 기준 재검토(spec SG-DIFF-009).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | MCP `list_components` 46종 + 028~030에서 설치본 검증된 Button·IconButton·SearchInput·Table·Tabs 사용. 2열 정의 리스트·카드·안내 영역은 innogrid 부재가 확인된 `shared/components` 재사용. 신규 Tailwind는 레이아웃(flex·grid·높이·절대 배치·truncate)만. 규칙 탭 툴바의 좌측 버튼 슬롯도 innogrid Button 조합 |
| II. Spec-Driven | PASS | spec.md(Figma 5프레임 인벤토리 + Clarification 13건 + SG-DIFF 9건) 기준. 결과 화면 없는 동작·규칙 선택 UI·행위 이력 상세보기 결과를 추측하지 않음(R-06). 충돌("배포 영역" 표기·hidden 체크박스·breadcrumb·상세 페이지 "상세 보기"·규칙 생성 버튼 색·이력 0건)은 spec SG-DIFF 표에 명시 |
| III. Reuse Before Creation | PASS | 029 페이지 구조·`refreshKey`/`pageResetKey`/`setRowSelectionKeepingCurrent`·repository 패턴·라우트 맵·선택 규칙·탭 표/툴바/`useTabTableState`·`HISTORY_COLUMN_LABELS`, `KeyValueTable`·`ContentCard`, `AppRouteHandle` 재사용. 신규 패키지·추상화 없음. 029·030 컴포넌트는 feature 간 import 금지로 보안 그룹 feature 내 재작성(R-12) |
| IV. Type Safety·Error Handling | PASS | `OsSecurityGroup`·`OsSecurityGroupRule`(유니온·null 명시)·`OsSecurityGroupRuleView`·`OsSecurityGroupHistory` 명시, fixture `satisfies`, 미존재 ID 명시 분기. 비동기·catch 경로 없음 |
| V. Minimal Scope | PASS | 변경: `router.tsx`(맵 항목 1 + 상세 라우트 1), `specs/002/contracts/routes.md`(네트워크 그룹·리프 행 갱신), 신규 `features/openstack-security-group/*`·`pages/openstack/OpenstackSecurityGroup*Page.tsx`·`tests/openstack-security-group/*`. `openstackMenuTree`·028~030·CMP 수정 없음 |

**Post-design 재검토(Phase 1 후)**: 판정 유지. repository는 029와 동일 형태(메서드 4개)라 Complexity Tracking 대상 아님. 선택 규칙 순수 함수의 네 번째 복제(R-12)와 탭 표/툴바/`useTabTableState`의 두 번째 복제는 028~030 파일 불변 요구를 지키기 위한 최소 범위 선택이며 「남은 문제」에 승격 후보로 기록한다.

## Project Structure

### Documentation (this feature)

```text
specs/031-openstack-security-group/
├── spec.md
├── plan.md                      # 이 파일
├── research.md                  # Phase 0 — R-01~R-18
├── data-model.md                # Phase 1 — 엔티티 4종·규칙 표시 변환·fixture 분포·무결성·화면 상태·ID 계약
├── quickstart.md                # Phase 1 — 브라우저 검증 V-01~V-35 + Figma 대조 체크 5영역
├── contracts/
│   ├── ui-contract.md           # 라우트·화면 구성·컬럼·탭·상태 전이·비활성 버튼·문구
│   └── repository-contract.md   # 읽기 전용 데이터 경계 C-1~C-8
├── figma-screens/               # 스크린샷 5장
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                                            # openstackPageElements/Handles에 security-groups 추가 + 상세 라우트 1건
├── features/
│   └── openstack-security-group/                             # 신규 — 028~030·CMP import 금지
│       ├── types/openstackSecurityGroup.ts                   # OsSecurityGroup·OsSecurityGroupRule·OsSecurityGroupRuleView·OsSecurityGroupHistory·OsHistoryResult·OsSecurityGroupDetailTabId
│       ├── repository/
│       │   ├── openstackSecurityGroupRepository.ts           # 인터페이스 4메서드 (contracts/repository-contract.md)
│       │   └── fixtureOpenstackSecurityGroupRepository.ts    # fixture 구현 (Map 3개 1회 생성, EMPTY 공유 배열)
│       ├── mocks/openstackSecurityGroupFixtures.ts           # 보안 그룹 26 · 규칙 ~45 · 이력 ~12
│       ├── model/
│       │   ├── openstackSecurityGroupSearch.ts               # normalizeKeyword·matchesByFields(row, keyword, pick: string[])·matchesSecurityGroupSearch(name)
│       │   ├── openstackSecurityGroupPresentation.ts         # textOrDash·formatIpProtocol·formatPortRange·고정 문구·DISABLED_TITLE
│       │   ├── securityGroupRuleView.ts                      # toRuleView(rule, group)·RULE_SEARCH_FIELDS
│       │   ├── securityGroupDetailItems.ts                   # buildSecurityGroupDetailItems(group) → KeyValueItem[4]
│       │   ├── securityGroupScreenModel.ts                   # selectSecurityGroupScreenModel(repo, id) → {group, detailItems, rules, histories} | null
│       │   ├── securityGroupSelection.ts                     # selectedIdOf·reconcileSelection·keepCurrentIfEmpty (029 동일 규칙)
│       │   └── detailTabs.ts                                 # LIST_PANEL_TABS(3)·DETAIL_PAGE_TABS(2)·RULE_COLUMN_LABELS·HISTORY_COLUMN_LABELS
│       └── components/
│           ├── OpenstackSecurityGroupToolbar.tsx             # 생성·삭제(비활성) + 검색 + 엑셀(비활성)·새로고침
│           ├── OpenstackSecurityGroupTable.tsx               # 3컬럼, 단일 선택, 이름·설명 truncate+title
│           ├── SecurityGroupDetailTab.tsx                    # KeyValueTable 래퍼
│           ├── SecurityGroupTabToolbar.tsx                   # leading?: ReactNode + 검색 260 + 새로고침 (규칙·이력 탭 공용)
│           ├── SecurityGroupTabTable.tsx                     # grid h-[300px] Table 래퍼 (029 TabTable 동일)
│           ├── SecurityGroupRulesTab.tsx                     # 생성·삭제(비활성) 슬롯 + 7컬럼 RuleView 표
│           ├── SecurityGroupHistoryTab.tsx                   # 9컬럼, 상세보기 셀 비활성 버튼
│           ├── tabs/useTabTableState.ts                      # keyword·pageResetKey·refreshKey, pick → string[]
│           ├── OpenstackSecurityGroupDetailPanel.tsx         # Tabs 3개 + 우측 "상세 보기"
│           └── OpenstackSecurityGroupUnavailable.tsx         # "존재하지 않는 보안 그룹입니다." + 목록 링크, OPENSTACK_SECURITY_GROUP_PATH export
└── pages/openstack/
    ├── OpenstackSecurityGroupPage.tsx                        # 목록 + 하단 패널 (선택 상태 소유)
    └── OpenstackSecurityGroupDetailPage.tsx                  # 삭제(비활성) + 카드 + Tabs 2개

tests/openstack-security-group/
├── openstackSecurityGroupSearch.test.ts                      # 목록: 이름 부분 일치·공백·대소문자·타 컬럼 미검색 / 규칙: 6컬럼 일치·배포영역 미검색·"전체"·"-" 검색 가능
├── securityGroupRuleView.test.ts                             # toRuleView: 전체/단일/범위, 프로토콜 대문자, Remote "-", 배포영역 상속
├── fixtureIntegrity.test.ts                                  # data-model §5 규칙 전부(ID 형식·유일성·참조 무결성·분포·샘플 값 규칙·Figma 행 미복사)
├── securityGroupScreenModel.test.ts                          # 미존재 → null, detailItems 4개 순서, rules/histories가 ID로만 묶임, A→B 잔존 없음, 규칙 0건·이력 0건 빈 배열
├── securityGroupSelection.test.ts                            # reconcileSelection·keepCurrentIfEmpty·selectedIdOf
└── platformSeparation.test.ts                                # 보안 그룹 모듈이 028~030·CMP 모듈을 import하지 않음
```

**Structure Decision**: 029·030과 동일한 feature 구조. 디렉터리 `openstack-security-group`, 타입 접두어 `OsSecurityGroup*`. 페이지는 기존 `pages/openstack/`에 추가. 029의 탭 표/툴바/`useTabTableState`/HistoryTab 구조를 가져오되 툴바에 좌측 슬롯, 상태 훅에 다중 컬럼 검색을 더한다. model 계층은 `.ts`만 두고 JSX 렌더는 components에 둔다(메모리 030 노트).

## 핵심 설계 결정 (요약 — 상세는 research.md·contracts/)

| # | 결정 | 근거 |
|---|---|---|
| D-1 | 라우트는 Openstack 전용 맵에 항목 추가 + 상세 라우트 1건(030 상세 라우트 뒤). 경로 세그먼트는 메뉴 트리의 `security-groups`. `openstackMenuTree` 불변 | R-11, 002 SC-012 |
| D-2 | 선택 상태 소유자는 목록 페이지. 패널(Tabs)은 선택 변경 시 재마운트하지 않아 활성 탭 유지. 탭 콘텐츠 3개는 `key={securityGroupId}`로 재마운트해 규칙·이력 탭의 검색어·정렬·페이지가 새 대상 기준으로 초기화 | R-01, 029 D-2, 사용자 지시 8 |
| D-3 | 목록 상태(검색·선택·정렬·페이지)는 페이지·목록 Table 소유, 규칙·이력 탭 상태는 각 탭 컴포넌트 로컬. 탭 조작은 목록 선택·정렬·페이지에 영향 없음 | R-15, 사용자 지시 7 |
| D-4 | 목록 검색은 보안 그룹명 단일 컬럼, 규칙 검색은 표시 문자열 6컬럼(배포영역 제외), 이력 검색은 사용자. 모두 Enter 적용·1페이지. `matchesByFields(row, keyword, pick: string[])` 하나로 구현 | R-03·R-04(clarify) |
| D-5 | 새로고침: 목록은 전체 초기화(`refreshKey` 재마운트), 탭은 그 탭만 초기화하고 선택 유지 | R-05 |
| D-6 | 생성·삭제(목록·상세)·규칙 생성·삭제(탭)·엑셀·이력 상세보기 셀 비활성 + `title` 안내. 규칙 탭 생성 버튼도 비활성(SG-DIFF-007). 모달·토스트·쓰기 메서드 없음 | R-06(clarify) |
| D-7 | "상세 보기" → `navigate('/openstack/network/security-groups/{id}')`. 상세 handle `['OPENSTACK','네트워크','보안 그룹','상세']` / "보안 그룹 상세". 상세 페이지 탭은 규칙·이력 2개(기본 규칙), "상세 보기" 없음(SG-DIFF-006). 미존재 ID → 안내 + 목록 링크 | R-02·R-10 |
| D-8 | 규칙은 저장 형식(`ipProtocol`·`portRangeMin/Max`·`remoteIpPrefix`·`remoteSecurityGroupName` null 허용)으로 fixture에 두고, `toRuleView(rule, group)`가 "전체"·"22"·"80 - 443"·"-"·배포영역을 가진 표시 행을 만든다. Table·정렬·검색은 표시 행 기준 | R-08(clarify), SG-DIFF-009 |
| D-9 | 하단 패널·상세 페이지는 `selectSecurityGroupScreenModel`이 만든 하나의 화면 모델만 받는다. 규칙·이력은 셀렉터가 `listRules(id)`·`listHistories(id)`로 조회해 묶으므로 다른 보안 그룹의 데이터가 섞일 지점이 없다 | R-14, FR-071 |
| D-10 | 002 `contracts/routes.md`의 네트워크 그룹 행("빈 그룹")과 리프 표를 실제 메뉴 트리(보안 그룹 = 구현 specs/031, 유동 IP = 미구현)에 맞게 갱신 | FR-005 |
| D-11 | 선택은 ID 기준으로 정렬·페이지 이동에서 유지, 검색·새로고침·필터 결과 이탈 시만 해제. 순수 함수 `securityGroupSelection.ts` | R-15 |
| D-12 | 행위 이력 fixture는 보안 그룹당 0~3건의 명시적 샘플(`fixture-user-NN`, RFC 5737 IP, 화면 용어 작업명). 029와 달리 repository가 실제 필터 결과를 반환 | R-07(clarify), SG-DIFF-008 |
| D-13 | ID 세그먼트: 보안 그룹 `-8002-`, 규칙 `-8012-`, 이력 `-8022-`. 무결성 테스트가 형식·유일성·참조 무결성을 검증 | R-13 |
| D-14 | API 연동 시 교체 지점: 페이지의 repository 주입 1줄 + `fixtureOpenstackSecurityGroupRepository` → Query 기반 구현. Neutron 응답 → 저장 형식 매핑(`remote_group_id` → 이름 포함)은 repository 구현 책임 | C-5·C-7 |
| D-15 | Badge·상태 색 미사용(목록에 상태 컬럼 없음). `HistoryTable`(shared, CMP 8컬럼) 미사용 — Figma 9컬럼과 불일치 | R-12 |

## 구현 순서 (tasks 입력)

1. 타입·fixture(3배열)·repository·포맷·검색·규칙 표시 변환·화면 모델 셀렉터·선택 규칙 + 단위 테스트(`npm test` 통과).
2. 라우터 등록(목록·상세) + 002 routes.md 갱신 → 미구현 안내가 사라지는지 확인.
3. 목록: 툴바 → 표 → 페이지(선택·검색·새로고침 상태) → 안내 영역.
4. 탭 공용부: `useTabTableState` → `SecurityGroupTabToolbar`(leading 슬롯) → `SecurityGroupTabTable`.
5. 하단 패널: 상세 탭 → 규칙 탭 → 이력 탭 → Tabs 3개 + "상세 보기" 연결 → 보안 그룹 전환 시 탭 상태 초기화 확인.
6. 상세 페이지: 삭제(비활성) → 카드 → Tabs 2개(같은 탭 컴포넌트) → 미존재 ID 안내.
7. 품질 게이트(build·lint·test) → quickstart V-01~V-35 + Figma 대조 체크 5영역.

## 배치·높이 검증 기준 (Figma 대조)

| 영역 | Figma 수치 | 구현 기준 | 검증 |
|---|---|---|---|
| 목록 Table | 헤더 42 + 행 42×10 + 페이징 32 ≈ 504 | 029와 동일 `grid h-[520px] shrink-0` | V-02: 10행 노출, 내부 스크롤 없음 |
| 하단 상세 탭 | 탭 32 + 2행 × 42 = 116 | 자연 높이, 페이지 `overflow-y-auto` | V-03 |
| 규칙·이력 탭 표 | 툴바 32 + 헤더 42 + 본문 210 + 페이징 32 | `grid h-[300px]`(029 TabTable 동일) | V-04·V-11 |
| 상세 페이지 카드 | 헤더 44 + 본문 패딩 20 + 2행 84 | `ContentCard` + `KeyValueTable` | V-15 |
| 규칙 표 컬럼 | 232px × 7 균등 | `ColDef.size` 미지정(설치본 미반영) | V-04 |

## 남은 문제·후속 후보

- 선택 규칙 순수 함수(`selectedIdOf`·`reconcileSelection`·`keepCurrentIfEmpty`)가 028~031에 네 번, 탭 표/툴바/`useTabTableState`가 029·031에 두 번 복제된다. 다음 Openstack 메뉴(유동 IP·볼륨 등) 착수 시 `shared/`로 승격을 별도 증분으로 검토한다(이번 범위에서는 028~030 불변 요구로 보류).
- 규칙 값 집합(ipProtocol 4종·etherType 2종)·Remote 상호 배타·`remote_group_id` 이름 변환은 Swagger 확인 후 재검토(spec SG-DIFF-009).
- 행위 이력 샘플 행은 API 연동 시 전량 제거되고 대상 ID 조회 엔드포인트로 교체된다(SG-DIFF-008).

- (구현 중 추가, 2026-10-12) T013의 "model이 `components/TruncatedText.tsx`를 import"는 node 테스트 러너가 .tsx를 로드하지 못해 030과 같이 `createElement`로 대체했다. `TruncatedText.tsx`는 목록 표 셀 전용. 경로 상수 `OPENSTACK_SECURITY_GROUP_PATH`는 `OpenstackSecurityGroupUnavailable.tsx` 단일 출처(030 선례, `model/paths.ts` 미생성).
- V-29(1280 폭)는 최대화 창 resize 무효로 미실측.

## Complexity Tracking

위반 없음 — 작성 불필요.
