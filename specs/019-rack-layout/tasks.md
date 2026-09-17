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
