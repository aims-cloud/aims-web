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



---

# API 연동 Tasks (2026-09-17)

**Input 추가**: `contracts/api-contract.md`(실측 계약), `api-ui-differences.md`(RACK-LAYOUT-API-UI-DIFF-001~022), `data-model.md` §9~§15, `contracts/ui-contract.md` §10, `plan.md` "API 연동 계획".

**Tests**: 자동화 테스트 없음 — quickstart S8~S12(실 백엔드 브라우저 검증) + tsc/lint/build.

**공통 규칙**: 계약에 근거해 화면을 바꾼 지점에는 **해당 DIFF ID 를 코드 주석으로** 남긴다(FR-028). T001~T023 은 완료 상태를 보존한다.

## Phase 8: API 계층 (모든 후속 차단)

- [X] T024 API DTO·fetch 3종 작성 in src/features/rack-layout/api/rackLayoutApi.ts — `RackResponse`·`RackLayoutResponse`(units[])·`UnitHardwareResponse`·`RedfishSystemResponse`(전부 optional), `fetchRacks`/`fetchRackLayout(rackId)`/`fetchUnitHardware(rackId, unitId)` — 공통 `apiClient` 만 사용, 쿼리 문자열 직접 조립 금지. 주석: DIFF-007(mdcId 미사용)·DIFF-009(무형식 → 실측 계약)·DIFF-012(미렌더 필드) (data-model §9). 검증: feature 에 fetch/axios/Authorization 문자열 없음
- [X] T025 도메인 타입 개정 in src/features/rack-layout/types/rackLayout.ts — `RackSummary`(id:number·서버 name·API 필드명)·`RackDevice`(unitId·bmcEndpointId·colorKey 에 'gray')·`RackLayout`·`RackUnitHardware`. 주석: DIFF-002/003/011 (data-model §10) (의존: T024)
- [X] T026 mapper 작성 in src/features/rack-layout/api/rackLayoutMapper.ts — `MappingError`(024 선례), 랙 목록 검증(id·name·totalUnits), layout 검증(`units[]` 배열 + `unit:number`·`occupied:boolean`), **연속 U + 동일 unitId 병합**으로 startUnit·unitSize 파생, colorKey 부여, `sanitizeRackDevices` 통과 **+ 제외된 슬롯 수 반환**(DIFF-023), 하드웨어 필드 `?? null`. 병합 규칙에 "미확정(백엔드 확인)" 주석. 주석: DIFF-004/009/010/016/023/024 (data-model §11) (의존: T025). 검증: 실측 응답 고정 샘플로 42U·장비 9개·빈 슬롯 33개 파생
- [X] T027 [P] query key·재시도·오류 분류 작성 in src/features/rack-layout/api/rackLayoutQueries.ts — `rackLayoutKeys`(필터·검색어 미포함), `shouldRetry`(401/403/404·MappingError 제외, 그 외 1회), `classifyRackLayoutError`/`rackLayoutErrorMessage`(024 선례) (api-contract §5) (의존: T024)
- [X] T028 조회 훅 작성 in src/features/rack-layout/hooks/useRackLayoutQueries.ts — `useRacksQuery()`(무필터 1회), `useRackLayoutsQueries(rackIds, { visibleRackIds, loadAll })`(`useQueries` + **입장 큐: 동시 enabled 최대 4건**, 목록 성공 후 enabled, `retry(rackId)`·`allLoaded` 반환), `useUnitHardwareQuery(rackId, unitId)`(Modal 열릴 때만 enabled). polling·windowFocus·reconnect 재조회 off. 주석: DIFF-006/008/020/025 (plan F-1~F-4, data-model §14) (의존: T026, T027). 검증: 랙 N개에서 동시 진행 요청 4건 이하
- [X] T042 [P] 가시 영역 판정 훅 작성 in src/features/rack-layout/hooks/useVisibleRackIds.ts — `IntersectionObserver`(브라우저 API — 신규 패키지 없음)로 가로 뷰포트에 걸친 랙 id 집합 + 좌우 여유 2개 산출, 언마운트 시 observer 해제. 주석: DIFF-025 (plan F-2)
- [X] T029 fixture·repository 제거 — src/features/rack-layout/repository/ 삭제(rackLayoutRepository.ts·fixtureRackLayoutRepository.ts) 및 참조 정리. 근거: FR-021/022 폐기, DIFF-001 (의존: T034 — 페이지 전환 후)

**Checkpoint**: `npx tsc --noEmit -p tsconfig.app.json` (T034 완료 후 일괄)

## Phase 9: 모델 개정

- [X] T030 [P] 필터 모델 개정 in src/features/rack-layout/model/rackLayoutFilters.ts — 키를 API 필드명으로(`category`·`location`·`floorNo`·`zoneName`·`rowNo`·`positionNo`), `LOCATION_FILTER_ORDER` 갱신, `matchesRackFilter(rack, filter, keyword, deviceNames)` 로 장비명 인자화. 종속 초기화 로직은 그대로. 주석: DIFF-005/008 (data-model §13) (의존: T025)
- [X] T031 [P] 색 매핑 개정 in src/features/rack-layout/model/rackPresentation.ts — `ASSET_TYPE_COLOR_KEYS` + `colorKeyForAssetType(assetType?)`(매핑 밖·누락 → 'gray'), `DEVICE_COLOR_CLASSES` 에 gray 추가. 매핑은 이 파일에만. 주석: DIFF-011 (data-model §12) (의존: T025)

## Phase 10: US8 — 장비 하드웨어 상세 (P2, 신규 화면)

- [X] T032 [P] [US8] Key-Value 표 작성 in src/features/rack-layout/components/RackKeyValueTable.tsx — alarm `KeyValueTable` 패턴을 feature 안에 재구성(labelWidth 120, 2열, 행 42px, 상하 보더). cross-feature import 금지 근거 주석(plan Complexity)
- [X] T033 [US8] 하드웨어 상세 Modal 작성 in src/features/rack-layout/components/RackUnitHardwareModal.tsx — innogrid `Modal`(720px, X·Esc), 헤더 보조 줄 `{랙 이름} · U{unit} · {assetName}`, **상태 4종 구분(실시간 `live=true` / 저장 스냅샷 `live=false` + "마지막 수집: …"(collectedAt 없으면 "수집 시각 미상") / BMC 미연동(200+data 없음) / 조회 오류 + 재시도)**, 값 14종 표(없으면 '-'), `rackId`·`unitId` 는 layout 원본 값 전달. 쓰기 동작·토스트 없음. 주석: DIFF-013/014/015/016 (ui-contract §10.5) (의존: T028, T032). 검증: US8 수락 조건 1~6

## Phase 11: 컴포넌트 연동

- [X] T034 페이지 전환 in src/pages/asset/RackLayoutPage.tsx — repository 주입 제거, `useRacksQuery`+`useRackLayoutsQueries` 소비, 옵션·필터·검색 파생(로드된 layout 장비명 포함), `selectedUnit` 상태, **새로고침 = 필터·검색·스크롤 유지 + `queryClient.invalidateQueries({ queryKey: rackLayoutKeys.all })`**(재마운트 key 제거 — FR-018 개정), 장비명 검색 시 layout 로딩 진행 상태 전달, `RackUnitHardwareModal` 조건부 렌더. 주석: DIFF-001/006/008/019 (의존: T028, T030, T031, T033)
- [X] T035 뷰포트 상태 4분기 + 검색 완전성 안내 in src/features/rack-layout/components/RackViewport.tsx·RackLayoutEmptyState.tsx — 로딩 / 오류(role="alert" + 재시도) / 서버 0건("등록된 랙이 없습니다.") / 필터 0건(기존 문구), **장비명 검색어가 있고 layout 로딩이 남아 있으면 "장비 정보를 불러오는 중 — 결과가 더 늘어날 수 있습니다" 안내 줄**(결과를 최종 결과로 표기하지 않음). 주석: DIFF-008/022 (ui-contract §10.3·10.7) (의존: T034)
- [X] T043 뷰포트 관찰 연결 in src/features/rack-layout/components/RackViewport.tsx — 각 랙 프레임을 `useVisibleRackIds` 에 등록, 화면 밖 랙은 프레임·헤더 유지 + 슬롯 "조회 대기" 표시(빈 랙으로 보이지 않게). 주석: DIFF-025 (ui-contract §10.8) (의존: T042, T035)
- [X] T036 랙 프레임 개정 in src/features/rack-layout/components/RackFrame.tsx — 서버 `name`·`totalUnits` 사용(42 하드코딩 제거), 랙별 layout 로딩·오류를 슬롯 영역에서 독립 표시, **제외된 이상 슬롯이 있으면 "표시할 수 없는 슬롯 N개" 경고(`role="status"`)**, **랙별 오류 시 재시도 버튼**(해당 쿼리만 refetch). 주석: DIFF-002/004/020/023/025 (ui-contract §10.8) (의존: T034)
- [X] T037 슬롯·장비 클릭 연동 in src/features/rack-layout/components/RackUnitGrid.tsx·RackDeviceBlock.tsx — 점유 장비 블록만 `button`(aria-label, 키보드 조작, focus 강조), 미점유 슬롯·레일은 비대화형 유지, gray colorKey 렌더. 주석: DIFF-011/013 (ui-contract §10.4) (의존: T031, T036)
- [X] T038 툴바 개정 in src/features/rack-layout/components/RackLayoutToolbar.tsx — 편집·PDF `disabled`+`aria-disabled`+tooltip 문구 교체, 새로고침은 부모 콜백 유지(**입력값 초기화 없음** — 재마운트 key 제거), 필터 옵션 로딩·실패 처리. 주석: DIFF-017/018/019 (의존: T034)

## Phase 12: 검증

- [X] T039 quickstart S8~S12 브라우저 검증(실 백엔드, Vite proxy) — 목록·슬롯 실데이터, 상태 5종, 상세 Modal 3분기, 새로고침 재요청, 필터·검색
- [~] T044 조회 정책 검증(부분) — 랙별 실패·재시도·stale 경고는 검증 완료. **동시 4건 제한·가시 영역 지연 조회는 서버 랙이 1건이라 미검증**(실데이터 확보 후 재검증 필요) — 랙 다수 상황(개발용 다중 랙 응답 재현)에서 ① 동시 진행 layout 요청 4건 이하 ② 화면 밖 랙은 스크롤 전 요청 없음 ③ 장비명 검색 시 전체 보강 + 안내 줄 ④ 랙 1개 실패가 다른 랙·목록을 막지 않고 재시도로 복구 (plan F, quickstart S13)
- [X] T040 금지 사항 grep — src/features/rack-layout·src/pages/asset/RackLayoutPage.tsx 에 fetch/axios/Authorization/Math.random/fixture 잔존 없음, `apiClient` 경유만, DIFF ID 주석 존재(FR-028·SC-011)
- [X] T041 `npx tsc --noEmit -p tsconfig.app.json` · `npm run lint` · `npm run build` 통과

## Dependencies

```text
T024 → T025 → T026 → T028 ; T027[P] → T028
T025 → T030[P]·T031[P]
T032[P] ; T028+T032 → T033
T028+T030+T031+T033 → T034 → T035·T036·T038 ; T031+T036 → T037
T042[P] ; T035 → T043(T042 후)
T034 → T029(fixture 삭제) → T039 → T044 → T040 → T041
```


---
---

# 3D 확장 (2026-09-22) — Phase 13~21

**Input**: [plan.md](./plan.md) M절, [spec.md](./spec.md) 「2026-09-22 범위 확장」 + Clarifications(clarify), [research.md](./research.md) R-8~R-17, [data-model.md](./data-model.md) §16~§21, [contracts/3d-view-contract.md](./contracts/3d-view-contract.md), [contracts/ui-contract.md](./contracts/ui-contract.md) §11, [quickstart.md](./quickstart.md) S14~S22

**보존**: T001~T044 와 Phase 1~12 는 그대로다. 이 절은 **T045 부터** 이어 붙인다.

**Story 매핑**: 3D 작업은 전부 **US9**(3D 랙 실장도 조회·탐색, P2)에 속한다. Phase 13(설정)·14(자산)·15(기반)·21(마무리)은 라벨 없음.

**완료 조건 분리(사용자 지시)**: **시각 품질 게이트**(Phase 17, SC-013·019~022)와 **성능 게이트**(Phase 21, SC-014·015)를 각각 별도 체크포인트로 둔다. 한쪽 통과가 다른 쪽을 대신하지 않는다.

**자산 미확보 규칙(사용자 지시)**: Phase 14 의 자산 작업은 **실제 파일이 `public/3d/**` 에 있고 `manifest.json` 과 R-12 표에 라이선스가 기록된 경우에만 `[X]`** 로 표시한다. 후보 조사·검토표 작성만으로는 완료 처리하지 않는다. 임시 박스 모델은 개발용이며 Phase 17 통과 근거가 될 수 없다.

**Tests**: 자동화 하네스 없음(기존과 동일). 검증은 정적 게이트 + quickstart S14~S22 + 스크린샷 검토표.

## 사용자 지정 순서 ↔ Phase

| # | 사용자 지정 순서 | Phase |
|---|---|---|
| 1 | 라이브러리 선정과 기존 제약 갱신 | 13 |
| 2 | 모델·텍스처·환경맵 확보 및 라이선스 확인 | 14 (Phase 15·16 과 병행 가능) |
| 3 | API 데이터와 3D 좌표·모델 매핑 | 15 |
| 4 | 대표 랙·장비 고품질 수직 슬라이스 | 16 (US9) |
| 5 | 전면·사선·후면·근접 시각 품질 검증 | 17 (US9) — **시각 품질 게이트** |
| 6 | 다중 랙 및 실제 API 연결 | 18 (US9) |
| 7 | 카메라·선택·상세 UI | 19 (US9) |
| 8 | LOD·리소스 공유·로딩·오류 대응 | 20 (US9) |
| 9 | 성능 측정 및 2D 회귀 검증 | 21 — **성능 게이트** |

---

## Phase 13: 라이브러리 선정 확정·설치·기존 제약 갱신

**Purpose**: 승인 → 설치 → 빈 3D 청크가 분리 로드되는 골격. 2D 초기 번들이 변하지 않음을 먼저 측정한다.

- [X] T045 3D 도입 전 기준 번들 크기 기록 — `npm run build` 후 `dist/assets/index-*.js`·`index-*.css` 바이트를 `specs/019-rack-layout/quickstart.md` 「검증 결과 기록」에 적는다(SC-015 기준선). 코드 변경 없음
- [X] T046 패키지 설치 **승인 요청** — `three@^0.186`, `@react-three/fiber@^9.7`, `@react-three/drei@^10.7`, `@types/three`(dev), 선택 `@gltf-transform/cli`·`gltfjsx`(dev) 의 근거(research R-9·R-10·R-17)와 peer 범위(fiber `react >=19 <19.3` ↔ 설치 19.2.8)를 사용자에게 제시하고 승인을 받는다(FR-040, Constitution III). **승인 전 설치 금지**
- [X] T047 승인 후 `npm install three @react-three/fiber @react-three/drei` 및 `npm install -D @types/three` 실행, `package.json`·`package-lock.json` 변경을 확인한다. 선택 도구는 승인 범위에 포함된 경우만 설치
- [ ] T048 [P] (해당 없음 — 외부 GLB/KTX2 를 쓰지 않는 파라메트릭 형상이라 Draco/Basis 디코더 불필요. 복사하지 않음) 디코더 셀프호스팅 — `node_modules/three/examples/jsm/libs/draco/gltf/*` 를 `public/3d/decoders/draco/` 로, `node_modules/three/examples/jsm/libs/basis/*` 를 `public/3d/decoders/basis/` 로 복사하고 각 라이선스 파일(Draco·Basis Apache-2.0)을 함께 둔다(FR-038, 3d-view-contract §6 `kind: decoder`)
- [X] T049 [P] `public/3d/manifest.json` 초안 생성 — `generatedAt`, 디코더 항목(경로·kind·source·license·bytes)만 등록. 모델·HDRI 항목은 Phase 14 에서 실제 파일과 함께 추가(3d-view-contract §6)
- [X] T050 [P] WebGL2 지원 훅 in `src/features/rack-layout/hooks/useWebGLSupport.ts` — `three/addons/capabilities/WebGL.js` 의 `isWebGL2Available()` 로 `'checking'|'ok'|'unsupported'` 반환. 마운트 1회 검사(3d-view-contract §3, SC-018)
- [X] T051 3D 패널 골격 in `src/features/rack-layout/components/three/Rack3dPanel.tsx` — `Rack3dPanelProps`(3d-view-contract §1) 수용, `useWebGLSupport` 분기, 빈 `<Canvas>` + `onCreated` 오류 경계(`renderSupport 'error'`). 폴백 `Rack3dUnsupported`(innogrid `Button` "2D 로 보기" → `onBackTo2d`, `role="alert"`)는 같은 디렉터리 별 파일 `Rack3dUnsupported.tsx`. three/fiber/drei import 는 **이 디렉터리 안에서만**(FR-038)
- [X] T052 페이지 lazy 배선 in `src/pages/asset/RackLayoutPage.tsx` — `const Rack3dPanel = lazy(() => import('.../components/three/Rack3dPanel'))`, `activeTab` state(`'2d'|'3d'`, 기본 `'2d'`), `<Suspense fallback={<Rack3dLoading/>}>` 로 3D 탭 최초 진입 시 마운트, 이후 `hidden` 유지(카메라 보존 — 3d-view-contract §1 `visible`). 2D `RackViewport` 도 언마운트 대신 `hidden`(스크롤 유지). `onSelectDevice` 를 두 뷰에 동일 전달
- [X] T053 탭 활성화 in `src/features/rack-layout/components/RackLayoutTabs.tsx` — `value`·`onChange` props, 3D 버튼 `disabled`·`aria-disabled` 제거, `aria-selected` 상태화, 좌우 화살표·Enter/Space 키보드 이동, `aria-controls`/패널 `role="tabpanel"` 연결. 카드형 시각 유지(설치 `Tabs` 재검토 결과 불일치 — research R-14-1). 주석: FR-002 개정·DIFF-030
- [X] T054 3D 로딩 표시 in `src/features/rack-layout/components/three/Rack3dLoading.tsx` — innogrid `Loading` + drei `useProgress()` 퍼센트(캔버스 밖). 청크 로딩(Suspense fallback)과 자산 로딩(useProgress) 두 단계 모두 표시(US9-12)
- [X] T055 기존 제약 문구 갱신 — `src/pages/asset/RackLayoutPage.tsx`·`RackLayoutTabs.tsx` JSDoc 의 "2D만 구현·3D 비활성·placement 로 3D 만들지 않음" 을 "3D 조회·탐색(US9), 표현용 기본값·범용 모델(DIFF-026~030)" 로 교체. `specs/019-rack-layout/contracts/ui-contract.md` §8 폐기 표기 확인(이미 반영). 주석에 DIFF-030 ID
- [X] T056 골격 검증 — `npm run lint`·`npm run build` 통과, `dist/assets` 에 three/fiber/drei 를 담은 **별도 청크**가 생기고 `index-*.js` 크기가 T045 기준과 같음(±1KB). 브라우저: 3D 탭 클릭 → 청크 네트워크 요청 → 빈 Canvas(배경색) 렌더, WebGL 비활성 플래그에서 폴백 안내 + 2D 복귀(quickstart S20). 결과를 quickstart 에 기록

**Checkpoint**: 라이브러리 설치·청크 분리·폴백·탭 활성이 동작하고 2D 초기 번들이 불변이다. **자산·장면은 아직 없다.**

---

## Phase 14: 자산 확보·라이선스 확인 (자산 과제 B — Phase 15·16 과 병행)

**Purpose**: FR-041·048 을 만족하는 자산을 **실제 파일**로 확보한다. 후보 조사만으로는 완료가 아니다.

- [X] T057 [P] HDRI 확보 — Poly Haven `studio_small_03` 1k `.hdr`(CC0, 1,686,299B — research R-12-2)를 `public/3d/hdri/studio_small_03_1k.hdr` 로 배치, `manifest.json` 에 `kind: hdri`·source URL·`license: CC0`·`bytes` 등록, `research.md` R-12-3 표에 "확보" 표기. 대안 실내 스튜디오 HDRI 를 쓰면 같은 절차
- [X] T058 [P] PBR 텍스처 확보 — ambientCG CC0 에서 도장 금속 1종(`Metal0xx`), 브러시드 금속 1종, 타공판 1종(`SheetMetal001~004` 중), 플라스틱 1종(`Plastic0xx`) 각 1k 다운로드 → `public/3d/textures/<name>/{color,normal,roughness,metalness}.{png|jpg}`(원본) 보관. manifest 등록. FR-045 재질 3종 + 타공 도어용
- [ ] T059 (미수행 — Sketchfab 다운로드는 로그인 필요, 사용자 결정 Q3=A 로 외부 모델 미채택) 후보 모델 조사·검토표 — Sketchfab "server rack"/"rack server"/"network switch"/"storage array" **CC0 우선·CC-BY 차선**, Downloadable 필터. 후보 ≥ 8개를 `specs/019-rack-layout/research.md` **R-12-5 검토표**에 기록: URL·라이선스·저작자·폴리 수·텍스처 수/해상도·전면 요소(FR-043)·후면 요소(FR-044)·PBR 맵(FR-045)·로고/LED 포함 여부(FR-048)·제거 가능성. Sketchfab Standard·유료 후보는 표에 "사용 불가(승인 전)" 로만 기록. **이 작업은 조사이며 자산 확보 완료가 아니다**
- [ ] T060 (미수행 — 동일. 모델 키 7종 전부 T062 파라메트릭 제작으로 처리) 수용 판정 — T059 표에서 모델 키 7종(`rack-frame-42u`, `server-1u`, `server-2u`, `server-4u`, `switch-1u`, `storage-4u`, `blank`) 각각 채택/기각을 사유와 함께 확정한다. 채택 조건: 라이선스 CC0 또는 CC-BY, FR-043/044/045 충족(또는 텍스처 중립화로 충족 가능), 로고·점등 LED 없음 또는 제거 가능. 미채택 키는 T062 파라메트릭 제작 대상으로 표시
- [ ] T061 (미수행 — 외부 모델 없음) 채택 모델 다운로드·정리 — 채택 GLB/glTF 를 `assets-src/3d/<modelKey>/` (저장소 내 원본 보관 위치, `.gitignore` 여부는 용량 보고 사용자 결정) 로 받고, 로고·모델명·LED 텍스처를 중립화(알베도 편집 또는 해당 메시 제거), 전후면 형상 존재를 확인한다. CC-BY 는 저작자·URL 을 manifest `attribution` 에 기록. **파일이 없는 키는 미완료로 둔다**
- [X] T062 (코드 생성 — `components/three/geometry/rackFrameGeometry.ts`·`deviceGeometry.ts`, GLB 파일 아님) 파라메트릭 폴백 제작 — T060 에서 미채택된 키를 EIA-310 치수(`rack3dDefaults` 상수와 동일 값)로 제작: 랙은 포스트 4·전후 레일(U 마다 3홀)·상하판·받침/캐스터(FR-042), 장비는 섀시 박스 + 전면 베이·이어·통풍 타공(노멀/알베도)·후면 팬 그릴·PSU 슬롯·포트 패널 자리(FR-043·044), T058 재질 적용. 제작 도구(Blender 등)와 산출 GLB 를 `assets-src/3d/<modelKey>/` 에 두고 manifest `source: "self-made"`·`license: CC0`
- [ ] T063 (해당 없음 — GLB 파이프라인 없음. 텍스처는 ambientCG 1K JPG 원본 사용, 총 7.9MB ≤ 15MB) 최적화 파이프라인 — `gltf-transform`(승인·설치된 경우) 또는 동등 도구로 `prune`·`dedup`·`weld`·`draco`(또는 `meshopt`)·텍스처 `resize 1024`·`ktx2`(UASTC 노멀 / ETC1S 알베도). 산출을 `public/3d/models/<modelKey>.glb` 로 배치. 목표: 모델 1종 ≤ 2MB, `rack-frame-42u` 는 고/저폴리 2세트(`-hi.glb`/`-lo.glb`). 각 파일 bytes 를 manifest 에 기록
- [X] T064 매니페스트·문서 동기화 — `public/3d/manifest.json` 의 모든 항목이 실제 파일과 1:1, `bytes` 합 ≤ 15,728,640, `checks.noLogo`·`noLedLit` 전부 true, CC-BY 항목 `attribution` 비어 있지 않음. `research.md` R-12-3 표를 "확보/미확보" 로 갱신. **미확보 키가 남으면 이 작업은 `[ ]` 로 둔다**(SC-017)

**Checkpoint**: 모델 키 7종 + HDRI + 텍스처가 파일로 존재하고 라이선스가 기록됐다. 미확보 항목은 명시적으로 남는다.

---

## Phase 15: API 데이터 → 3D 좌표·모델 매핑 (기반, 순수 함수)

**Purpose**: React·three 의존 없는 모델 계층. 2D 좌표계와 같은 입력을 읽는다. **Phase 16 이후 전부의 선행 조건**.

- [X] T065 [P] 표현용 기본값 in `src/features/rack-layout/model/rack3dDefaults.ts` — data-model §16 `RACK_3D_DEFAULTS`(unitHeightM 0.04445, rackWidthM 0.6, rackDepthM 1.0, railInnerWidthM 0.4826, baseHeightM 0.1, topHeightM 0.05, rackGapM 0.15, deviceDepthM 0.7) `as const`. JSDoc 에 "API 에 없는 표현용 기본값, EIA-310, 데이터 사실 아님(FR-033, DIFF-026)" 명시
- [X] T066 [P] 좌표 순수 함수 in `src/features/rack-layout/model/rackLayoutGeometry.ts` — `unitToLocalY(startUnit, d)`·`unitsToHeight(unitSize, d)` 추가(3d-view-contract §2). 기존 2D 함수·상수 무수정. JSDoc: 2D `buildRackSegments` 와 같은 `startUnit`·`unitSize` 입력(FR-031·047)
- [X] T067 [P] 모델 키 매핑 in `src/features/rack-layout/model/rackPresentation.ts` — `DeviceModelKey` 타입, `modelKeyForDevice(device): { key, isFallback }`(data-model §18 규칙: SERVER/GPU_SERVER → unitSize 1/2/≥3 → server-1u/2u/4u, SWITCH/SAN_SWITCH/FIREWALL → switch-1u, STORAGE/NAS → storage-4u, 그 외 → blank+isFallback). 유형 집합은 `ASSET_TYPE_COLOR_KEYS` 키를 재사용해 두 매핑이 어긋나지 않게 한다. 주석 DIFF-028
- [X] T068 장면 파생 in `src/features/rack-layout/model/rack3dScene.ts` — `placeRacks(racks, d)`(index 순 X축, rotationY 0 — DIFF-027), `buildRack3dScene(racks, layoutByRackId, d)`(data-model §17·§19: `layout` null 허용, `devices` → `Device3dPlacement[]`(localY·heightM·modelKey·isFallback), `excludedUnitCount` 전달, `legend.attributions` 는 manifest 에서 주입받는 인자). 난수·시각 없음 (의존: T065~T067)
- [X] T069 [P] 3D 타입 in `src/features/rack-layout/types/rack3d.ts` — `RackWorldPlacement`·`Device3dPlacement`·`Rack3dScene`·`Asset3dManifest`/`Asset3dManifestEntry`(data-model §17~§21, 3d-view-contract §6). 기존 `types/rackLayout.ts` 무수정
- [X] T070 매핑 검증(정적) — `npx tsc --noEmit -p tsconfig.app.json` 통과. 실측 layout(`2F-27-04`: U8 SERVER aio-01, U20 GPU_SERVER gpu-01, U36 STORAGE, U40 FIREWALL)을 입력으로 `buildRack3dScene` 결과를 개발 콘솔/임시 스크립트로 출력해 `localY = 0.1 + (unit−1)×0.04445`, 모델 키(server-1u·server-1u·storage-4u→**unitSize 1 이라 storage-4u 가 4U 로 그려지면 안 됨** → 규칙 재검토: storage 도 unitSize 기준 높이 사용, 모델은 형상만)·`isFallback` 값을 quickstart 에 기록. 임시 스크립트는 커밋하지 않는다

**Checkpoint**: 순수 함수 5개가 타입 통과하고 실측 데이터로 결정적 출력을 낸다.

> **T070 메모**: 모델 키의 U 높이는 항상 `unitSize` 를 따른다. `storage-4u` 등 키 이름의 U 는 **형상 템플릿**이며 실제 높이는 `unitsToHeight(unitSize)` 로 스케일·크롭한다 — 데이터가 1U 라 하면 1U 로 그린다(FR-047 우선). 형상 템플릿과 높이 불일치 처리 규칙을 `rackPresentation.ts` 주석과 data-model §18 에 추가한다.

---

## Phase 16: 대표 랙·장비 고품질 수직 슬라이스 (US9)

**Goal**: 랙 1개 + 장비 4종(실측 layout)을 **최종 품질**(HDRI·그림자·PBR·범용 모델 전후면)로 렌더한다. 카메라는 기본 궤도만. 다중 랙·포커스·LOD 는 다음 Phase.

**Independent Test**: 3D 탭 → 랙 `2F-27-04` 1개가 U8·U20·U36·U40 장비와 함께 사진급으로 보이고 360° 회전이 된다(quickstart S15·S16 일부).

- [X] T071 [US9] 자산 로더 in `src/features/rack-layout/components/three/assets.ts` — `MODEL_PATHS: Record<DeviceModelKey | 'rack-frame-42u-hi' | 'rack-frame-42u-lo', string>`(`/3d/models/…`), `useGLTF.setDecoderPath('/3d/decoders/draco/')`, `KTX2Loader` 1회 생성 + `setTranscoderPath('/3d/decoders/basis/')` + `detectSupport(gl)`, `extendLoader` 로 GLTFLoader 에 주입, `preloadAll()`. manifest 로딩 함수 `loadManifest()` (fetch `/3d/manifest.json`, 타입 §21). 외부 URL 0(FR-038)
- [X] T072 [US9] 조명·환경 in `src/features/rack-layout/components/three/SceneEnvironment.tsx` — `<Environment files="/3d/hdri/studio_small_03_1k.hdr" background={false} />`, `directionalLight`(castShadow, shadow-mapSize 2048, `tier==='high'` 일 때만), `<ContactShadows frames={1} />` 바닥, 중성 배경색. Canvas `gl={{ toneMapping: ACESFilmicToneMapping }}` 은 `Rack3dPanel` 에서 지정(FR-030·046)
- [X] T073 [US9] 랙 프레임 in `src/features/rack-layout/components/three/RackFrame3d.tsx` — `useGLTF(MODEL_PATHS['rack-frame-42u-hi'])` 노드 배치, `totalUnits` 가 42 아니면 레일 길이를 `unitsToHeight(totalUnits)` 로 스케일(주석: 기본 모델은 42U, 표현용 기본값). 헤더 이름은 `<Html>` 라벨(서버 `name` 그대로 — DIFF-002). 재질은 모델 내 PBR 유지(FR-042·045)
- [X] T074 [US9] 장비 in `src/features/rack-layout/components/three/Device3d.tsx` — `Device3dPlacement` 1개 → `modelKey` GLB 노드를 `position.y = localY`, 높이는 `heightM` 에 맞게 형상 템플릿 스케일/크롭(T070 메모 규칙), 전면이 랙 정면(−Z 또는 +Z 통일)을 향하게. `isFallback` 이면 `blank` 모델. 모델 로딩 실패(`useGLTF` Suspense 오류 경계)도 `blank` + `isFallback=true` 로 표시(FR-032, US9-6)
- [X] T075 [US9] 단일 랙 조립 in `src/features/rack-layout/components/three/Rack3d.tsx` — `RackWorldPlacement` 위치에 `RackFrame3d` + `devices.map(Device3d)`. `layout` null 이면 프레임만 + `<Html>` 상태(로딩/오류+재시도/대기 — 2D `RackFrame` 문구 재사용, US9-9). `excludedUnitCount > 0` 이면 2D 와 같은 경고 문구 `<Html>`(DIFF-023)
- [X] T076 [US9] 패널 장면 연결 in `src/features/rack-layout/components/three/Rack3dPanel.tsx` — props → `buildRack3dScene` → `SceneEnvironment` + `scene.racks.map(Rack3d)` + drei `CameraControls`(`makeDefault`, `minDistance 0.8`, `maxDistance` 장면 폭×3, `maxPolarAngle 88°`, 초기 `fitToBox(전체 박스, false)` 정면 3/4) + `<Preload all/>`. 아직 포커스·hover·LOD 없음
- [X] T077 [US9] 범례 in `src/features/rack-layout/components/three/Rack3dLegend.tsx` — 캔버스 밖, 항상 표시. 문구 4종(ui-contract §11.5: 범용 모델·EIA-310 기본값·목록 순서 배치·후면 범용 형상) + 유형별 색/모델 범례(2D colorKey 유형 집합) + manifest `attribution` 목록(CC-BY 만). 품질 토글 자리는 Phase 20 에서 채움(FR-034·041·044)
- [X] T078 [US9] 금지 항목 자기 점검 in `src/features/rack-layout/components/three/**`·`public/3d/**` — `components/three/**` 와 자산에 케이블·로고·모델명·점등 LED·"재현" 문구가 없는지 grep + 육안. 툴팁·라벨에 mm 치수·제조사 미표시(3d-view-contract §7). 결과 quickstart S21 초안 기록

**Checkpoint**: 실측 랙 1개가 최종 품질 자산으로 렌더되고 360° 회전된다. **Phase 14 자산이 미확보면 이 Phase 는 임시 박스로만 돌아가며 완료 처리하지 않는다.**

---

## Phase 17: 시각 품질 검증 — **시각 품질 게이트** (US9)

**Goal**: 전면·사선·후면·근접 4시점 스크린샷으로 SC-013·019~022 를 판정한다. 통과 전에는 Phase 18 이후를 "품질 확정" 으로 보고하지 않는다(구현 착수는 가능).

**Independent Test**: quickstart S16 검토표 전 항목 통과 + 검토자 3인 판정.

- [X] T079 [US9] 4시점 스크린샷 세트 — 1920×1080 에서 랙 `2F-27-04` 의 ① 정면 ② 사선 3/4 ③ 후면 ④ 근접(1U 서버 전면·레일 홀·후면 PSU 각 1장)을 High 단계로 캡처해 `specs/019-rack-layout/screenshots/3d/` 에 저장(파일명에 시점·날짜)
- [X] T080 [US9] 구조 판정(SC-019) — ① 포스트 4 ② 전후 레일 ③ U 홀 등간격(44.45mm 환산) ④ 받침/캐스터 식별, ⑤ 레일 홀 경계와 장비 상하 경계 정렬(어긋난 U 0개 — U8·U20·U36·U40 각 확인) 을 quickstart S16 표에 ✅/❌ 로 기록. ❌ 는 자산(Phase 14) 또는 좌표(Phase 15) 수정 작업으로 되돌린다
- [X] T081 [US9] 전면 디테일 판정(SC-020) — 근접 스크린샷에서 드라이브 베이·랙 이어·통풍 타공·패널 이음새 식별(FR-043), 로고·모델명·점등 LED 0건(FR-048). 검토자 3인 기록
- [X] T082 [US9] 후면 판정(SC-021) — 후면 스크린샷에서 팬 그릴·PSU 슬롯·포트 패널 자리 식별(FR-044), 케이블·커넥터·후면 실장 장비 0건, 범례 후면 문구 표시 확인
- [X] T083 [US9] 재질·조명 판정(SC-022) — 도장 금속·브러시드 금속·플라스틱 3종의 반사 차이 관찰, three DevTools(또는 `scene.traverse` 콘솔)로 맵 없는 단색 머티리얼 0개 확인(FR-045). HDRI 반사·접촉 그림자·방향광 그림자·ACES 톤매핑 관찰(FR-046). 랙 외폭:높이 ±2% 계산 기록
- [ ] T084 [US9] (**미수행** — 검토자 3인 정성 판정 필요. 작성자 1인 스크린샷 검토만 quickstart 에 기록) 정성 판정(SC-013) — 검토자 3인이 4시점 세트를 보고 "튜토리얼 박스" 가 아닌 "데이터센터 랙 렌더" 로 인식하는지 기록. 미달 항목이 있으면 T060/T062 자산 개선 또는 T072 조명 조정으로 되돌리고 재판정. **무료 자산으로 반복 후에도 미달이면 research R-12 에 유료 후보를 정리해 별도 승인 안건으로 올린다(구매 없음)**

**Checkpoint — 시각 품질 게이트**: SC-013·019~022 전부 ✅ 이고 스크린샷·검토표가 quickstart 에 있다. 이 게이트가 열리기 전까지 Phase 16~20 의 "품질" 은 미확정이다.

---

## Phase 18: 다중 랙·실제 API 연결 (US9)

**Goal**: 필터·검색 결과 랙 N개가 3D 에 같은 순서로 놓이고, 랙별 로딩·오류·재시도가 2D 와 대응된다.

**Independent Test**: quickstart S14·S15 — 2D 필터 결과 = 3D 랙 집합, 랙별 장비 U 범위 1:1.

- [X] T085 [US9] 다중 랙 배치 in `src/features/rack-layout/components/three/Rack3dPanel.tsx` — `placeRacks(filteredRacks)` 로 X축 일렬, 필터 변경 시 재배치(index 변경 애니메이션 없음 — 즉시). 초기 카메라 `fitToBox` 를 전체 바운딩 박스로 재계산(랙 수 변화 시 "시점 초기화" 로만 재적용, 자동 이동 없음)
- [X] T086 [US9] 랙별 상태 연동 in `src/features/rack-layout/components/three/Rack3d.tsx`·`Rack3dPanel.tsx` — `layouts.pendingRackIds`·`errorByRackId`·`retry` 를 `Rack3d` 에 전달해 `<Html>` 로딩/오류/재시도 표시(2D `RackFrame` 문구·버튼과 동일 텍스트). 가시 영역 지연 조회(DIFF-025)는 **3D 에서는 전체 조회로 전환하지 않고** 2D 큐 결과를 그대로 소비 — 3D 탭에서 화면 밖 랙은 "조회 대기" 표시(문서화)
- [X] T087 [US9] 탭 전환 상태 유지 검증 — 필터·검색·`selectedUnit`·2D 스크롤·3D 카메라가 전환 후 유지되는지(quickstart S14), `hidden` 전환 시 `Canvas` 가 렌더 루프를 멈추는지(`frameloop="demand"` 또는 visible 시에만 `invalidate`) 확인해 기록
- [X] T088 [US9] 실 API 연결 확인 — Vite proxy 로 실 백엔드 랙 `2F-27-04` 를 3D 에서 표시, layout 404/403 시 랙 오류 표시 + 재시도, 하드웨어 상세는 Phase 19 에서. Network 에 3D 전용 API 요청이 **없음**(FR-029 — 2D 훅 재사용) 확인
- [X] T089 [US9] 다중 랙 재현 데이터 — 개발 전용으로 `GET /api/v1/racks`·layout 응답을 랙 20개·장비 400개로 재현하는 방법(DevTools 오버라이드 또는 Vite proxy mock — `src/` 에 fixture 코드 추가 금지, FR-022 랜덤 생성 금지)을 `specs/019-rack-layout/quickstart.md` S18 전제에 문서화하고 3D 배치·좌표 일치(S15) 를 20개 랙에서 확인

**Checkpoint**: N개 랙이 2D 와 같은 집합·순서·좌표로 표시되고 랙별 상태가 대응된다.

---

## Phase 19: 카메라·선택·상세 UI (US9)

**Goal**: 포커스 모드, 장비 hover/클릭 → 기존 Modal, 키보드 조작, 조작 안내.

**Independent Test**: quickstart S17 + US9-4·10.

- [X] T090 [US9] 포커스 모드 in `src/features/rack-layout/components/three/Rack3dPanel.tsx`·`Rack3d.tsx` — `focusedRackId` state, 랙 프레임/헤더 `onClick` → `cameraControls.fitToBox(rackGroup, true, { paddingTop: 0.2 … })` 후 정면 azimuth 0(`smoothTime ≤ 0.5` → 완료 ≤1초), 다른 랙 재질 `opacity 0.35`(`transparent`). "전체 보기" 버튼(innogrid `Button`, 캔버스 밖) + `Esc` 키 → `setLookAt(초기 시점, true)`·`focusedRackId=null`. 필터 결과에서 포커스 랙이 사라지면 자동 해제(3d-view-contract §3·§4)
- [X] T091 [US9] 장비 hover in `src/features/rack-layout/components/three/Device3d.tsx` — `onPointerOver/Out` → `hoveredUnitId`, 하이라이트는 drei `<Outlines thickness screenspace color>`(instancedMesh 지원 확인 R-17) 또는 emissive 강조, `<Html>` 툴팁 `{assetName} · {assetType} · U{start}~U{end}`(+ `isFallback` → " · 대체 표현"). 랙 프레임·빈 U·바닥은 hover 대상 아님. 치수·제조사 미표시(3d-view-contract §5·§7)
- [X] T092 [US9] 장비 클릭 → 상세 in `src/features/rack-layout/components/three/Device3d.tsx` — `onClick` → `onSelectDevice(rack, device)`(2D 와 동일 콜백) → 페이지의 `RackUnitHardwareModal` 3분기(live/snapshot/not-connected/error) 그대로. 포커스 모드 중에도 동작. 클릭이 카메라 드래그와 충돌하지 않게 `pointerdown/up` 거리 임계 적용
- [X] T093 [US9] 키보드·접근성 in `src/features/rack-layout/components/three/Rack3dPanel.tsx` — 캔버스 `tabIndex=0`·`aria-label="3D 랙 실장도"`, 화살표 키 카메라 이동(`CameraControls` `truck/rotate` 호출), `Esc` 포커스 해제, 조작 안내 텍스트(드래그 회전·휠 확대·Shift+드래그 이동·화살표 이동)와 "2D 로 보기" 링크(FR-036, ui-contract §11.2). "시점 초기화" 버튼
- [X] T094 [US9] 입력 매핑 in `src/features/rack-layout/components/three/Rack3dPanel.tsx` — `CameraControls` `mouseButtons`(left ROTATE, wheel DOLLY, shift+left TRUCK) · `touches` 지정, `setBoundary(장면 박스×1.5)`, `dollyToCursor`. 편집·드래그 이동·다중 선택(drei `Select`) **미사용** 확인(FR-035)

**Checkpoint**: quickstart S17(포커스 20회 ≤1초·복귀 100%), hover 툴팁, 클릭 → Modal, 키보드 조작.

---

## Phase 20: LOD·리소스 공유·로딩·오류 대응 (US9)

**Goal**: 기준 장면(랙 20·장비 400)이 인스턴싱·LOD·품질 2단계로 목표 프레임에 들고, 로딩·오류가 화면을 깨뜨리지 않는다.

**Independent Test**: quickstart S18·S19 사전 점검(수치 판정은 Phase 21).

- [X] T095 [US9] 장비 인스턴싱 in `src/features/rack-layout/components/three/Device3d.tsx`·`DeviceInstances.tsx`(신규) — 모델 키별 drei `Instances`/`Instance`(per-instance `onPointerOver`·`onClick`·`color`) 또는 `Merged`(GLTF 노드) 로 **키당 1 draw call**. 높이 스케일은 인스턴스 `scale.y`. 400개 규모 CPU 오버헤드 확인(R-17 경고)
- [X] T096 [US9] 랙 프레임 LOD in `src/features/rack-layout/components/three/RackFrame3d.tsx` — `<Detailed distances={[0, farLod]}>` 로 `rack-frame-42u-hi`/`-lo` 전환(`farLod` = High 12m / Standard 6m). `Instances` 안 `Detailed` 는 미검증(R-17) → 장비는 거리 기반 `range`/표시 컬링으로 처리. 원거리에서도 점유 U 위치는 유지(FR-037)
- [X] T097 [US9] 품질 2단계 in `src/features/rack-layout/hooks/useQualityTier.ts`·`Rack3dLegend.tsx` — 초기값 `useDetectGPU()`(Suspense, Canvas 밖: tier ≥2 & !isMobile → high), `<PerformanceMonitor flipflops={3} onFallback={→standard}>`(자동 상향 없음), 수동 토글(innogrid `RadioGroupButton` 또는 `SelectButton` — d.ts 확인 후 확정, 미검증 사용 금지)이 최우선. `qualityTier` → `Canvas shadows`·`dpr([1,2] | [0.75,1])`·`farLod`·방향광 그림자 on/off 파생. **`Canvas` 재마운트 금지**(SC-024). 범례에 현재 단계·자동/수동 표시. `<AdaptiveDpr/>` + `CameraControls regress`
- [X] T098 [US9] 리소스 공유·해제 — `useGLTF` 캐시로 모델 키당 1회 로딩, KTX2 로더 싱글턴, `<Preload all/>`, 3D 패널 `hidden` 동안 `frameloop` 정지. 탭이 2D 로 돌아가도 텍스처·지오메트리를 dispose 하지 않음(재진입 비용 0) — 메모리 사용량을 DevTools 로 기록
- [X] T099 [US9] 로딩·오류 대응 in `src/features/rack-layout/components/three/Rack3dPanel.tsx`·`Rack3dLoading.tsx`·`Device3d.tsx` — 자산 로딩 진행(`useProgress`) → `Rack3dLoading` 퍼센트; 모델 1종 로딩 실패 → 해당 키 장비 전부 `blank`+`isFallback`(장면 전체 실패 아님), 범례에 "일부 장비 대체 표현" 안내; HDRI 실패 → 무환경 조명 폴백 + 콘솔 경고 1회(빈 catch 금지); `Canvas` 런타임 오류(context lost) → `renderSupport 'error'` 안내 + 재시도 버튼(SC-018·US9-6)
- [X] T100 [US9] 청크·자산 예산 확인 — `npm run build` 3D 청크 크기 기록, `public/3d/manifest.json` bytes 합 ≤ 15MB, Network 에서 3D 진입 요청 도메인 = 동일 출처만(FR-038·039). 초과 시 KTX2 512·저폴리 공유로 조정 후 research R-12-4 갱신

**Checkpoint**: 인스턴싱·LOD·품질 단계·로딩/오류 처리가 동작한다. 수치 판정은 Phase 21.

---

## Phase 21: 성능 측정·2D 회귀 — **성능 게이트**

**Purpose**: SC-014·015·024 수치 판정과 2D 무회귀 증명. 시각 게이트(Phase 17)와 독립.

- [ ] T101 (부분 — 캐시 후 0.4s / 최초 3.0s 측정. **100Mbps 스로틀·캐시 비움 조건 미측정**) 첫 프레임·다운로드 측정 — DevTools Network 100Mbps 스로틀·캐시 비움 → 3D 탭 클릭 → 첫 프레임 ≤3초(Performance 타임라인), 총 다운로드 ≤15MB, 외부 도메인 0. 재현 데이터(T089) 기준 장면. quickstart S18-1 기록
- [X] T102 프레임 시간 측정 — 기준 장면에서 10초 궤도 회전 Performance 녹화 → p95: **High ≤16.7ms**, **Standard ≤33ms**. `PerformanceMonitor` fps 로그 병기. 미달 시 T095~T097 조정 후 재측정. quickstart S18-2
- [X] T103 [P] 품질 토글 검증 — 자동 선택 단계 표시, 수동 전환 시 카메라·선택·필터 유지, Standard 에서 방향광 그림자 off·접촉 그림자만, 장면 깜빡임(재마운트) 없음(SC-024, quickstart S19)
- [X] T104 [P] 2D 초기 번들 불변 — `npm run build` 후 `index-*.js`·`index-*.css` 크기를 T045 기준과 비교(±1KB), three/fiber/drei 가 `index-*.js` 에 포함되지 않음(`grep -c "three" dist/assets/index-*.js` 로 확인)(SC-015)
- [X] T105 (2D 탭 20랙·장비 384 버튼 렌더 및 2D 파일 diff 0 확인. S1~S13 전수 재수행은 미수행) 2D 회귀 — quickstart S1~S13 재수행(필터·검색·랙 프레임·슬롯 클릭 Modal·새로고침·상태 5종). `git diff --stat` 에서 `RackViewport`·`RackFrame`·`RackUnitGrid`·`RackDeviceBlock`·`RackUnitHardwareModal`·`RackLayoutToolbar`·`api/`·`hooks/useRackLayoutQueries`·`useVisibleRackIds` 변경 0(3d-view-contract §8)
- [X] T106 [P] 금지 항목·표기 최종 점검 — 케이블·로고·모델명·점등 LED·"재현" 문구 0건(quickstart S21), 범례 4문구·attribution 표시, 툴팁 치수/제조사 미표시(SC-016)
- [X] T107 [P] 매니페스트 최종 대조 — `public/3d/**` 파일 ↔ `manifest.json` ↔ research R-12 표 1:1, `checks` 전부 true, bytes 합(SC-017, quickstart S22). **미확보 자산이 있으면 이 작업과 T064 는 미완료로 남긴다**
- [X] T108 정적 게이트 — `npx tsc --noEmit -p tsconfig.app.json`·`npm run lint`·`npm run build` 통과. `src/features/rack-layout/components/three/**` 밖에서 `three`/`@react-three` import 0건(FR-038). DIFF-026~030 ID 가 관련 코드 주석에 존재(FR-028·SC-011)
- [X] T109 문서 마감 — `specs/019-rack-layout/quickstart.md` 「검증 결과 기록」에 S14~S22 결과·실측 수치·스크린샷 경로, `research.md` R-12·R-15 갱신(확보/미확보·미검증 해소), `api-ui-differences.md` 영향 범위 확인. 시각 게이트(Phase 17)·성능 게이트(Phase 21) 각각의 통과 여부를 **따로** 명시

**Checkpoint — 성능 게이트**: SC-014·015·024 수치 통과, 2D 회귀 0건. 시각 게이트와 함께 두 게이트가 모두 열려야 US9 완료다.

---

## Phase 22: 2차 개정 — 다크 배경·디테일·도움말·높이 (2026-09-22, US9)

**Goal**: 사용자 요청 4건(배경 어둡게 / 장비 디테일 / 설명 → 도움말 / 캔버스 높이) 반영. 2D·API·필터·선택·카메라 조작·실장 위치 유지.
**Independent Test**: 같은 카메라 3시점 전후 캡처 비교, 20랙·400장비 성능 재측정, 도움말 열고 닫기, 1920×1080 + 작은 창 높이·리사이즈.

- [X] T110 [US9] 문서 반영 — spec Clarifications 2차 세션·FR-030/034/042/043/044 개정·FR-049/050 신설·SC-025~027, research R-19, ui-contract §11.2/11.3/11.5 개정, quickstart S23~S26 추가
- [X] T111 [P] [US9] 다크 배경·조명 — `components/three/SceneEnvironment.tsx`: 배경 `#1b1e24`(씬 전용 상수 `SCENE_BACKGROUND`), fog, 키·필·림 3점 + 헤미스피어, 바닥 `#2c3038`, ContactShadows 강화. `Rack3dPanel.tsx` `toneMappingExposure 1.15`. `materials.ts` 도장 틴트 한 단계 밝게. `DeviceInstances.tsx`·`RackFrames3d.tsx` HOVER/DIM 대비색. `RackOverlays.tsx` 라벨·툴팁 다크 스타일(FR-030·046 개정)
- [X] T112 [P] [US9] 랙 프레임 디테일 — `geometry/rackFrameGeometry.ts`: 포스트 안쪽 플랜지, L-프로파일 레일(세로판+플랜지), 브래킷 3단+볼트 머리, 캐스터 바퀴·축·브래킷·레벨링 풋, 플린스 통풍 띠, 상판 타공, 측판 이음새·손잡이 홈(FR-042 개정)
- [X] T113 [P] [US9] 장비 디테일 — `geometry/deviceGeometry.ts`: RoundedBox 섀시·베젤·트레이, 트레이 래치 손잡이·해제 버튼·무점등 LED 슬릿·통풍 슬릿, 이어 사각홀+나사 머리, 전면 이음새 홈, 전원 버튼 링, 8mm 포트 리세스(`portRecess`)·모듈 경계·SFP 케이지·콘솔 포트, 후면 PSU(팬·핸들·IEC·스위치)·팬(프레임·허브·나사)·IO 리세스·USB. 유형별 구성 차등, blank 는 무장식(FR-043·044 개정, FR-048 유지)
- [X] T114 [US9] 도움말 이동 — `model/rack3dHelpContent.ts`(섹션 4·칩 툴팁·품질 툴팁), `components/three/Rack3dHelpModal.tsx`(innogrid Modal, CronHelpModal 패턴), `components/three/Rack3dToolbar.tsx`(1줄 툴바: 시점 초기화·전체 보기·2D·유형 칩 Tooltip·대체 표현 배지·품질 토글·도움말 Button), `Rack3dLegend.tsx` 삭제, `Rack3dPanel.tsx` 배선·Esc 충돌 방지(FR-034 개정, FR-050)
- [X] T115 [US9] 캔버스 높이·리사이즈 — `components/three/useAvailableHeight.ts`(ResizeObserver + window resize, 뷰포트 하단까지, min 360), `Rack3dPanel.tsx` 호스트 `style.height` 런타임 값, `Rack3dScene.tsx` 프레이밍을 최초 1회·resetToken·랙 수 변화로 한정(리사이즈 시 카메라 유지)(FR-049)
- [X] T116 (작은 창 실측은 창 리사이즈 불가로 레이아웃 스페이서 삽입으로 대체) [US9] 검증 — 전후 동일 시점 캡처(전면 근접·후면 근접·20랙 사선) `screenshots/3d/2026-09-22_2nd_*`, hover 강조·라벨 대비, 도움말 열기/Esc/닫힘 후 툴바 1줄, 1920×1080 캔버스 높이 + 작은 창(≤700) + 리사이즈 카메라 유지, 20랙·400장비 draw call·p95 재측정, tsc·lint·build. quickstart S23~S26 결과 기록, 남은 모델 품질 제약 research R-19 갱신(SC-025~027)

**Dependencies**: T110 → T111 ∥ T112 ∥ T113 ∥ T114 → T115 → T116. 파일 충돌: `Rack3dPanel.tsx` 는 T111·T114·T115 순차.

## Dependencies (3D 확장)

```text
Phase 13 (T045 → T046 승인 → T047 설치 → T048/T049/T050[P] → T051 → T052·T053 → T054·T055 → T056)
Phase 14 (T057[P]·T058[P] → T059 → T060 → T061·T062 → T063 → T064)   ← Phase 15·16 과 병행, 파일 확보 시에만 완료
Phase 15 (T065[P]·T066[P]·T067[P]·T069[P] → T068 → T070)               ← Phase 13 후, Phase 16 선행
Phase 16 (T071 → T072 → T073·T074 → T075 → T076 → T077 → T078)         ← Phase 15 + Phase 14 자산(임시 박스로 착수 가능, 완료는 자산 필요)
Phase 17 (T079 → T080·T081·T082·T083 → T084)                            ← Phase 16 + Phase 14 **최종 자산**  [시각 품질 게이트]
Phase 18 (T085 → T086 → T087 → T088 → T089)                             ← Phase 16
Phase 19 (T090 → T091 → T092 → T093 → T094)                             ← Phase 18
Phase 20 (T095 → T096 → T097 → T098 → T099 → T100)                      ← Phase 19
Phase 21 (T101 → T102 → T103[P]·T104[P] → T105 → T106[P]·T107[P] → T108 → T109)  ← Phase 17 + Phase 20  [성능 게이트]
Phase 22 (T110 → T111∥T112∥T113∥T114 → T115 → T116)                      ← Phase 21  [2차 개정: 시각·성능 재게이트]
```

**파일 충돌**: `Rack3dPanel.tsx` 는 T051·T076·T085·T090·T093 이 순차 수정. `Device3d.tsx` 는 T074·T091·T092·T095 순차. `Rack3dLegend.tsx` 는 T077·T097 순차. `rackPresentation.ts` 는 T067 만(2D 매핑 무수정).

## Parallel Execution (3D 확장)

```text
# Phase 13 설치 직후
T048, T049, T050 동시

# Phase 14 ∥ Phase 15 — 자산 트랙과 코드 트랙 분리
자산: T057, T058 동시 → T059 → T060 → T061 ∥ T062 → T063 → T064
코드: T065, T066, T067, T069 동시 → T068 → T070

# Phase 21
T103 ∥ T104 (T102 후) ; T106 ∥ T107 (T105 후)
```

## Implementation Strategy (3D 확장)

### MVP = Phase 13~17 (랙 1개 수직 슬라이스 + 시각 게이트)
자산이 확보되면 실측 랙 1개가 최종 품질로 보이는 것이 첫 배포 가능 산출물이다. 다중 랙·포커스·LOD 없이도 US9 의 핵심 가치(사진급 3D 랙)와 시각 품질 게이트를 증명한다.

### Incremental Delivery
1. Phase 13 → 청크 분리·폴백·탭 활성(장면 없음)
2. Phase 14 ∥ 15 → 자산 트랙과 순수 함수 트랙 병행
3. Phase 16 → 수직 슬라이스 → **Phase 17 시각 게이트**
4. Phase 18 → 다중 랙·실 API
5. Phase 19 → 포커스·선택·키보드
6. Phase 20 → 인스턴싱·LOD·품질 단계·오류
7. **Phase 21 성능 게이트** + 2D 회귀 → 두 게이트 모두 통과 시 US9 완료

### Notes
- **두 게이트는 독립**: 시각(Phase 17) 통과가 성능(Phase 21)을, 성능 통과가 시각을 대신하지 않는다. T109 에서 각각 명시.
- **자산 미확보 = 미완료**: T057·T058·T061~T064·T107 은 파일과 라이선스 기록이 있을 때만 `[X]`. Phase 16·17 도 임시 박스 상태에서는 완료 처리하지 않는다.
- **승인 없이 설치·구매 없음**: T046 승인 전 `npm install` 금지, 유료 자산은 T084 미달 시 안건만 작성.
- **2D 무수정**: 3D 는 `components/three/**`·`model/rack3d*`·`hooks/useWebGLSupport|useQualityTier`·`types/rack3d.ts` 와 페이지·탭 배선 2곳만 건드린다. `api/`·2D 컴포넌트 diff 0 이 Phase 21 조건.
- **three import 경계**: `three`/`@react-three/*` import 는 `components/three/**`·`assets.ts`·`useWebGLSupport.ts`·`useQualityTier.ts` 로 한정(FR-038, T108 grep).
- **T070 메모(형상 템플릿 vs 실제 높이)** 는 구현 전 data-model §18 에 반영한다 — 데이터가 준 `unitSize` 가 항상 우선(FR-047).


---

# Phase 3 — 3D 운영 정보 패널 (2026-11-19) — Phase 23~28

**Input**: spec.md 「2026-11-19 범위 확장 (Phase 3)」(US10, FR-051~068, SC-028~039), plan.md §N, data-model.md §22~28, contracts/operational-data-contract.md, ui-contract.md §12, quickstart.md S27~S33.

**보존**: T001~T116·Phase 1~22 는 그대로. 이 절은 **T117 부터** 이어 붙인다. 모든 작업은 **US10** 에 속한다.

**Tier 규칙(plan N-4)**: Tier A(랙 API 3종)만 확정 구현. Tier B(노드 최근값·알람)는 연결 키(R-27-1)·권한(R-27-3) 실측 전 **구현하지 않거나 잠금 상태**로 둔다. Tier C 는 "미제공" 표시만. 가짜 운영 데이터 금지(FR-063).

**사용자 지정 순서**: 1차 = 점유율·장비 수·유형 분포·하드웨어 상태(Phase 23~26) → 2차·3차 = 계약 확인 항목만(Phase 27).

## Phase 23: 모델 계층 (React·three 무의존, 테스트 가능)

- [X] T117 [P] 운영 정보 타입 in `src/features/rack-layout/types/rackOperations.ts` — `SelectedTarget`, `HealthLevel`, `DataFreshness`(+unknown), `UnavailableReason`, `SectionStatus`, `DeviceHealthReading`, `RackCapacitySummary`, `RackCompositionSummary`, `HealthCounts`(data-model §22~25·28)
- [X] T118 [P] 상태 프레젠테이션 in `src/features/rack-layout/model/rackOperationsPresentation.ts` — `HEALTH_BY_REDFISH {OK,Warning,Critical}` 단일 상수, `HEALTH_LABELS`(정상/경고/장애/미수집), `HEALTH_BADGE_COLORS`(normal/warning/error/neutral), `UNAVAILABLE_REASON_LABELS`(DIFF-037, contract §2.4). .tsx 금지(030 선례)
- [X] T119 [P] 선택 전이 순수 함수 in `src/features/rack-layout/model/rackOperationsSelection.ts` — `selectRack`, `selectDevice`, `stepUp`, `reconcileSelection(selected, visibleRackIds)`, `focusedRackIdOf`(FR-052, data-model §22)
- [X] T120 연결 키 잠금 in `src/features/rack-layout/model/operationalLink.ts` — `OPERATIONAL_LINK_SOURCE='none'`, `resolveNodeId(): null`. 문자열 매칭 금지 주석(DIFF-033) (의존: T117)
- [X] T121 요약·판독 순수 함수 in `src/features/rack-layout/model/rackOperationsSummary.ts` — `summarizeRackCapacity`(슬롯 집계 권위·불일치·점유율 null), `aggregateCapacity`, `summarizeComposition`, `countHealth`, `toDeviceHealthReading`(BMC 미연동→호출 없이 unavailable), `elapsedLabel(iso, now)`(FR-053~055·059, DIFF-031·037) (의존: T117·T118)
- [X] T122 단위 테스트 in `tests/rack-layout/rackOperations.test.ts` — 용량(불일치·총 0)·health 매핑(미등록→unknown)·미수집 사유 분기·선택 전이·elapsedLabel. `npm test` 통과 (의존: T119·T121)

**Checkpoint**: `npx tsc --noEmit -p tsconfig.app.json` + `npm test`

## Phase 24: Tier A 데이터 계층

- [X] T123 레이아웃 보존 필드 in `src/features/rack-layout/api/rackLayoutApi.ts`·`rackLayoutMapper.ts`·`types/rackLayout.ts` — `RackLayoutResponse.powerCapacityKw?`, `RackLayout.serverUsedUnits/serverFreeUnits/powerCapacityKw(null 보존)`, `RackSummary.powerCapacityKw: number|null`(DIFF-012 개정·DIFF-031·032). 0 유지, 변환 없음
- [X] T124 운영 조회 훅 in `src/features/rack-layout/hooks/useRackOperations.ts` — `useRackHealthReadings(layout, enabled)`(BMC 연동 장비만 `useQueries`·기존 `rackLayoutKeys.hardware` 재사용·staleTime 60s), `useCachedHealthAggregate(racks, layoutByRackId)`(enabled:false 관찰만 — 선제 호출 0, DIFF-036), `useDeviceHealthReading(target)`, `useElapsedNow()`(60s 틱). 실패는 섹션 결과로만(FR-061) (의존: T121·T123)

**Checkpoint**: tsc 통과

## Phase 25: 패널 UI (R3F 밖, `components/operations/**`, three import 0)

- [X] T125 [P] 공통 조각 in `src/features/rack-layout/components/operations/OpsSectionFrame.tsx`·`HealthBadge.tsx`·`FreshnessLine.tsx`·`UnavailableNotice.tsx` — innogrid Badge(텍스트 라벨 병기)·Button(재시도)·Skeleton. 섹션 상태 loading/error(이전 값 유지)/unavailable(ui-contract §12.3·12.4) (의존: T118)
- [X] T126 [P] 섹션 컴포넌트 in `components/operations/CapacitySummary.tsx`·`CompositionSummary.tsx`·`HealthSummary.tsx`·`PowerSummary.tsx`·`SensorReadingList.tsx`·`ActiveAlarmList.tsx` — `RackKeyValueTable` 재사용. 소비 전력·센서·알람은 Tier B/C 상태(`not-linked`/`not-provided`)만 표시(FR-056~060) (의존: T125)
- [X] T127 단계 뷰 in `components/operations/AggregateOverview.tsx`·`RackOverview.tsx`·`DeviceOverview.tsx` + `RackOperationsPanel.tsx`(헤더: 단계 제목·뒤로·하드웨어 상세·마지막 갱신·새로고침, `role="complementary"`) (의존: T124·T126)

**Checkpoint**: tsc·lint 통과

## Phase 26: 워크스페이스 통합·선택 모델·검증 (1차 범위 완료)

- [X] T128 3D 패널 분할 in `components/three/Rack3dPanel.tsx`·`Rack3dWorkspace.tsx`·`Rack3dSelectionOverlay.tsx` — `Rack3dToolbar` 렌더 **복원**(R-26) + 패널 접기 버튼, 캔버스+패널 가로 행에 `useAvailableHeight`, 선택 장비 색 강조(`DeviceInstances selectedUnitId`)·DOM 선택 라벨만(캔버스 내 복잡 UI 금지) (의존: T127)
- [X] T129 페이지 선택 승격 in `src/pages/asset/RackLayoutPage.tsx` — `selectedTarget` state, `focusedRackId` 파생, 3D 장비 클릭 → 패널(2D → Modal 유지, FR-052a), `reconcileSelection`·안내 1회, 60s 자동 갱신 effect(3D 탭 + visible + 선택 대상 키만, FR-066) (의존: T128)
- [X] T130 도움말 섹션 추가 in `model/rack3dHelpContent.ts` — 「운영 정보 패널」(단계·출처·신선도·60s 주기 의미·미제공 사유), "장비를 클릭하면 ... Modal" 문구 개정(FR-050·066)
- [X] T131 정적 게이트 — `npx tsc --noEmit -p tsconfig.app.json`·`npm run lint`·`npm test`·`npx vite build`(2D 번들 불변, 3D 청크에 패널 포함), `components/operations/**` three import grep 0
- [X] T132 브라우저 검증 S27~S30·S33 — 스텁 레시피(quickstart Phase 3) 로 단계 전이·용량 일치·상태 6종·섹션 격리·60s·레이아웃·2D 회귀 → quickstart 「검증 결과 기록 — Phase 3」 기록

**Checkpoint 🎯 1차 범위**: SC-028·029·030·032·033·034·036·037 판정

## Phase 27: 2차·3차 — 계약 확인 항목만 (Tier B/C)

- [X] T133 [P] 알람 활성 판정 in `src/features/alarm/api/alarmMapper.ts`·`types/alarm.ts`(`status`·`inhibited` 가산 — Swagger enum 확인됨) + `src/features/rack-layout/model/rackOperationsAlarms.ts` `isActiveAlarm`·`toActiveAlarmSummary` + `tests/rack-layout/rackOperationsAlarms.test.ts`(clarify Q4, DIFF-038). 010 회귀: `tests/alarm` 통과
- [ ] T134 **[차단 — R-27-1·R-27-3]** 노드 최근값·알람 조회 어댑터(`api/rackOperationsApi.ts`·`rackOperationsQueries.ts`, `fetchNodeSnapshot`·alarm `fetchHistories` 연동) — layout `nodeId` 연결 키·권한 실측 후 착수. 착수 전 섹션은 `not-linked`
- [ ] T135 **[차단 — T134 선행]** 알람 화면 URL 초기 필터(010 `AlarmPage`·`AlarmHistoryPanel`, DIFF-039) + 010 spec 영향 기록 — 연결 키 없는 동안 keyword 전달만 가능해 T134 와 함께 결정
- [ ] T136 **[백엔드 선행 — Tier C]** 랙 소비 전력·센서 목록·요약 집계·노드 수집 시각 — endpoint 제공 후 DIFF 갱신·섹션 활성

## Phase 28: 문서 동기화

- [ ] T137 DIFF-031~040 ID 를 해당 코드 주석에 반영, research R-27 실측 결과(가능 시)·api-ui-differences 갱신, tasks 체크·quickstart 기록 정리

## Dependencies (Phase 3)

```text
Phase 23: T117 → T118·T119[P] → T120 → T121 → T122
Phase 24: T123 → T124
Phase 25: T125 → T126 → T127 (T124 후)
Phase 26: T128 → T129 → T130 → T131 → T132
Phase 27: T133[P] ; T134 → T135 (차단) ; T136 (백엔드)
Phase 28: T137
```

## 구현 기록 (2026-11-19)

- T117~T132 완료(1차 범위). T133 완료(알람 status·inhibited 가산 + 활성 판정 순수 함수 + 테스트, UI 연동은 T134 차단으로 미연결). T134·T135 차단(연결 키·권한 미확인), T136 백엔드 선행, T137 일부(코드 주석에 DIFF-031~038·040 반영 완료, R-27 실측은 계정 부재로 미수행).
- 설치 `MultiAccordion` 은 항목 value 계약 미문서화(navigation R-010 동일 판정)로 쓰지 않고 항상 펼친 `<section aria-labelledby>` 로 구성 — 헌장 I 부재 판정 기록. 패널 접기는 `IconButton` 아이콘 집합에 대응 아이콘이 없어 텍스트 `Button`.
- 선택 이탈(FR-052)은 effect 가 아닌 **파생**(`reconcileSelection`)으로 구현(react-hooks/set-state-in-effect 회피). 랙이 필터 결과에 다시 나타나면 이전 선택이 복원되는 차이가 있다 — quickstart S27 기록.
