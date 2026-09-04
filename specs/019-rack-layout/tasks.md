# Tasks: 랙실장도 UI (019-rack-layout)

**Input**: `specs/019-rack-layout/` — spec.md, plan.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 자동화 테스트 없음 — quickstart.md 브라우저 시나리오 + build/lint 검증(기존 011~018 방식).

**Organization**: User Story별 Phase. `[P]` = 다른 파일·의존 없음(동일 파일 수정 task는 [P] 금지). 3D·drag-and-drop·PDF 생성 task 없음(Out of Scope).

## Format: `- [ ] T0xx [P?] [USn?] 설명 in 파일경로 (의존: ...)`

---

## Phase 1: Setup — 조사 (plan 단계에서 완료)

- [X] T001 Figma 상위/하위 노드 판독 — 전체 13:128594·개별 랙 13:148416 스크린샷+design context(장비 색 #1dd1a2/#58bbf8/#d6a8ff·프레임 #f2f2f2/#cfcfcf 추출), 더미 판정 4건 → research.md R-1 (완료)
- [X] T002 INNOGRID UI 설치 타입 조사 — Select(label 인라인)·SearchInput·IconButton(edit/pdf/refresh 존재)·**Tabs per-tab disabled 부재 확정**·Loading·Empty 부재 → research.md R-2 (완료)
- [X] T003 기존 패턴 조사 — ResourceUsageToolbar(다중 Select)·OptimizationEmptyState·013/016/018 읽기 전용 repo·menuTree `/asset/rack-layout` 존재 확인 → research.md R-3 (완료)

---

## Phase 2: Foundational — 타입·모델·저장소 (모든 US 차단)

- [X] T004 RackLayout·RackDevice 타입 정의 in src/features/rack-layout/types/rackLayout.ts — RackDeviceColorKey union('green'|'blue'|'purple')·RackDevice(startUnit=1이 최하단 주석)·RackLayout(data-model §1~§2). 검증: tsc 통과, raw color 필드 없음
- [X] T005 [P] 42U 좌표계·장비 높이 계산 함수 작성 in src/features/rack-layout/model/rackLayoutGeometry.ts — 치수 상수(RACK_WIDTH 220·RACK_GAP 32·UNIT_HEIGHT 13·UNIT_GAP 2·RAIL_WIDTH 14) + `buildRackSegments(totalUnits, devices)`(상단→하단, 장비는 점유 최상단에서 1회 — 점유 범위 empty 미생성) + `deviceBlockHeight(unitSize)`(unitSize×13+(unitSize−1)×2) — React 밖 순수 함수(data-model §4) (의존: T004). 검증: 세그먼트 U 합 = totalUnits
- [X] T006 [P] 중첩/범위 초과 검증 함수 작성 in src/features/rack-layout/model/rackLayoutValidation.ts — `sanitizeRackDevices(totalUnits, devices)`: 범위 위반 제외 + 점유 U 교집합(겹침) 후행 장비 제외 — 렌더 전 방어 순수 함수(data-model §5) (의존: T004)
- [X] T007 [P] colorKey 색 매핑 상수 작성 in src/features/rack-layout/model/rackPresentation.ts — `DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string>`(green #1dd1a2·blue #58bbf8·purple #d6a8ff — Figma 추출, 단일 관리 이 파일뿐) (의존: T004)
- [X] T008 [P] 필터 규칙 작성 in src/features/rack-layout/model/rackLayoutFilters.ts — RackFilter 타입·LOCATION_FILTER_ORDER·`applyLocationChange`(상위 변경 시 하위 전부 초기화 — 단일 관리)·`classificationOptions`/`locationOptionsFor`(repository 데이터 파생)·`matchesRackFilter`(필터 AND + 랙 이름/장비명 검색)(data-model §3) (의존: T004). 검증: 종속 초기화가 이 모듈에만 존재
- [X] T009 [P] RackLayoutRepository interface 작성 in src/features/rack-layout/repository/rackLayoutRepository.ts — `listRacks(): RackLayout[]` 읽기 전용·subscribe 없음(013/016/018 선례) (의존: T004)
- [X] T010 최소 7개 rack fixture 작성(1U·다중 U 구성) in src/features/rack-layout/repository/fixtureRackLayoutRepository.ts — 랙 8개(고유 id·이름 "[DCOJ]…" 형식, 장소 2곳·분류 2종·층/구역/열/위치 조합), 랙별 상이한 결정적 장비 배치(대형 9U·중형 3~5U·1U 혼합, 색 3종 전부, innogrid/host_00x, host_008은 특정 랙에만 — 검색 검증용), 겹침·범위 초과 없음, totalUnits 42, Math.random/현재 시각 금지(data-model §8) (의존: T004, T009). 검증: 전 랙 sanitize 후 장비 수 불변(위반 0)

**Checkpoint**: `npx tsc --noEmit -p tsconfig.app.json` 통과

---

## Phase 3: User Story 1 — 진입·탭 (P1)

**Goal**: 2D 활성·3D disabled semantic tablist

- [X] T011 [US1] 2D/disabled 3D tablist 구현 in src/features/rack-layout/components/RackLayoutTabs.tsx — 직접 구현(Tabs per-tab disabled 부재 — plan Complexity Tracking): role="tablist"/"tab", 2D aria-selected·카드형 활성 시각(흰 배경·상단 라운드·테두리), 3D disabled+aria-disabled(#f2f2f2 회색), 클릭 무반응·패널 전환 없음(FR-002, ui-contract §2). 검증: 3D 클릭 시 상태 변화 없음, "준비 중" 콘텐츠 없음

**Checkpoint**: tsc 통과 — 브라우저 검증은 Phase 6

---

## Phase 4: User Story 2 + 3 + 7 — 툴바 (P1/P2)

**Goal**: 종속 필터 6종 + 검색 + 편집/PDF/새로고침 seam

- [X] T012 [US2] [US3] [US7] RackLayoutToolbar 구현 in src/features/rack-layout/components/RackLayoutToolbar.tsx — Select 6종(label 인라인 '분류'~'위치', placeholder '선택해주세요.', customSize 분류 160·나머지 150, 옵션은 props로 수신), 종속 변경은 부모 콜백(applyLocationChange는 페이지/filters 모듈 소관), SearchInput(280, '검색어를 입력해주세요.', Enter 확정), 우측 IconButton 3종(icon="edit" tooltip '편집' no-op seam · icon="pdf" tooltip 'PDF 내보내기' no-op seam · icon="refresh" tooltip '새로고침')(ui-contract §3, ResourceUsageToolbar 선례) (의존: T008). 검증: seam 함수는 명시 주석(FR-017), 컴포넌트에 fixture import 없음

**Checkpoint**: tsc 통과

---

## Phase 5: User Story 4 + 5 + 6 — 랙 렌더 (P1)

**Goal**: 42U 랙 프레임·장비 블록·가로 스크롤 뷰포트

- [X] T013 [P] [US6] RackDeviceBlock 구현 in src/features/rack-layout/components/RackDeviceBlock.tsx — DEVICE_COLOR_CLASSES[colorKey] 배경, 높이 deviceBlockHeight(unitSize) — 종류 무관 단일 배치 공식, unitSize≥2면 중앙 흰색 장비명(truncate)·1U는 텍스트 숨김, 클릭/hover/tooltip 없음(FR-013~015) (의존: T005, T007)
- [X] T014 [P] [US5] RackUnitGrid 구현 in src/features/rack-layout/components/RackUnitGrid.tsx — buildRackSegments 결과 렌더(빈 슬롯 #f2f2f2+#cfcfcf 테두리·13px 행·2px 간격, 장비는 RackDeviceBlock) — sanitize된 장비만 수신(FR-010~012) (의존: T005, T006, T013 — RackDeviceBlock 사용으로 T013 후)
- [X] T015 [US4] [US5] RackFrame 구현 in src/features/rack-layout/components/RackFrame.tsx — 헤더(~36px #f9f9f9·이름 중앙)+좌우 레일(14px·U별 나사홀)+RackUnitGrid+푸터(~20px), 폭 220 고정(ui-contract §5, Figma 13:148416) (의존: T014)
- [X] T016 [US4] RackViewport + empty state 구현 in src/features/rack-layout/components/RackViewport.tsx·src/features/rack-layout/components/RackLayoutEmptyState.tsx — overflow-x-auto flex gap-8(32px) 줄바꿈 없음·랙 축소 없음, 0건이면 랙 프레임 없이 RackLayoutEmptyState('조건에 맞는 랙이 없습니다.' 중앙 — OptimizationEmptyState 선례)(FR-007/008) (의존: T015)

**Checkpoint**: tsc 통과

---

## Phase 6: 페이지 조합·라우팅 (US1~US7 통합) 🎯 MVP

- [X] T017 [US1] RackLayoutPage 조합 in src/pages/RackLayoutPage.tsx — 저장소 단일 주입 1줄(+주석), filter·keyword·refreshKey 상태(조합만 — 계산은 model 순수 함수), filteredRacks useMemo(matchesRackFilter), applyLocationChange로 종속 초기화, 새로고침=필터·검색 초기화+toolbarKey/viewportKey 재마운트(스크롤 복원 — FR-018), RackLayoutTabs+RackLayoutToolbar+RackViewport 조합, Loading seam (의존: T010, T011, T012, T016)
- [X] T018 [US1] 라우트 연결 in src/app/router.tsx — pageElements `/asset/rack-layout`→RackLayoutPage 1줄 + pageHandles breadcrumb `['CMP','자산 관리','랙실장도']`/title '랙실장도' 1줄(ui-contract §1, 자식 라우트 없음) (의존: T017)

**Checkpoint(S1~S7)**: quickstart S1(탭)·S2(종속 필터)·S3(검색 AND·empty)·S4(가로 스크롤·고유 이름)·S5(42U·중복 없음)·S6(색 3종·1U 텍스트)·S7(seam·새로고침) 브라우저 통과

---

## Phase 7: Polish & 최종 검증

- [X] T019 키보드·접근성 검증 — 탭 tablist(aria-selected/aria-disabled), Select/SearchInput/IconButton 키보드 조작, 아이콘 tooltip/aria-label(FR-019). 대상: RackLayoutTabs.tsx·RackLayoutToolbar.tsx
- [X] T020 Figma 1920×1080 시각 비교 — ui-contract §9 체크리스트(탭·필터 폭·아이콘 순서·랙 220/32·레일·슬롯·장비 색/텍스트)(SC-002)
- [X] T021 금지 사항 grep 검사 — src/features/rack-layout·src/pages/RackLayoutPage.tsx에 fetch/axios/Math.random/new Date/svg path/three/canvas 없음, fixture 직접 import는 페이지 주입 1줄뿐(FR-021/022)
- [X] T022 `npm run build` 통과 (프로젝트 루트)
- [X] T023 `npm run lint` 통과 (프로젝트 루트)

---

## Dependencies & Execution Order

```text
Phase 2: T004 → T005·T006·T007·T008·T009[P] → T010
US1 탭: T011 (T004 후)
툴바: T012 (T008 후)
랙: T013[P] → T014 → T015 → T016
통합: T017(T010+T011+T012+T016) → T018 ✅ S1~S7
Polish: T019~T023
```

- 동일 파일 수정 없음(각 task 1파일) — router.tsx는 T018 1회.
- 단일 페이지 조합형이라 브라우저 checkpoint는 Phase 6에 통합 배치(018과 동일 구조).

## Implementation Strategy

- **MVP**: Phase 2~6 전체(T004~T018) — 단일 화면이므로 통합 시점에 S1~S7 일괄 검증.
- Polish에서 접근성·Figma 대조·grep·build·lint.


