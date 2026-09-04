# Tasks: 물리 자산 UI (020-physical-assets)

**Input**: `specs/020-physical-assets/` — spec.md, plan.md, research.md, data-model.md, contracts/(repository·ui), quickstart.md

**Tests**: 자동화 테스트 없음 — quickstart.md 브라우저 시나리오 + build/lint 검증(기존 011~019 방식).

**Organization**: User Story별 Phase. `[P]` = 다른 파일·의존 없음(동일 파일 수정 task는 [P] 금지).

## Format: `- [ ] T0xx [P?] [USn?] 설명 in 파일경로 (의존: ...)`

---

## Phase 1: Setup — 조사 (plan 단계에서 완료)

- [X] T001 Figma 목록/추가 모달 판독 — 13:165603(확장 행 포함)·13:168088(모달 720/664·2열 327 그리드·IP/비고 +/− 열·2줄 옵션·오버레이 상태) + 더미/충돌 판정 5건(클럭·메모리 Select 채택 포함) → research.md R-1 (완료)
- [X] T002 INNOGRID 설치 타입·런타임 조사 — Table 확장(uncontrolled·ExpandCellButton stopPropagation·nested host)·Select formatOptionLabel passthrough·NumberField/DateField 시그니처·Modal 본문 스크롤 내장·AlertDialog info·DropdownMenu menus 필수 → research.md R-2 (완료)
- [X] T003 기존 패턴 조사 — 008 확장·014/015 모달 폼·SectionTitle/FieldLabel 복제 관례·mutable repo·menuTree `/asset/physical` 확인 → research.md R-3 (완료)

---

## Phase 2: Foundational — 타입·모델·저장소 (모든 US 차단)

- [X] T004 PhysicalAsset·PhysicalAssetDraft 타입 작성 in src/features/physical-assets/types/physicalAsset.ts — 하위 구조 8종 + PhysicalAsset + Draft(IpDraftRow/RemarkDraftRow clientId 포함)(data-model §1~§3). 검증: tsc, 날짜는 `string | null`
- [X] T005 [P] 검증·순환 검사 함수 작성 in src/features/physical-assets/model/physicalAssetValidation.ts — isIpRowInvalid(쌍 완전성)·hasFormatErrors(저장 차단 조건)·descendantIds(BFS — 상위자산 후보 제외·순환 방지)·hasChildren(삭제 차단)(data-model §4) (의존: T004). 검증: 전부 순수 함수
- [X] T006 [P] 검색·부모/자식 계산 함수 작성 in src/features/physical-assets/model/physicalAssetFilters.ts — SearchField('name'|'serialNumber')·childrenById 파생·filterAssetTree(상위 일치→하위 전체, 하위만 일치→상위 표시+일치 하위만 — ui-contract §5)(FR-007) (의존: T004)
- [X] T007 [P] 폼 mapper 작성 in src/features/physical-assets/model/physicalAssetFormMapper.ts — emptyDraft(IP·비고 1행·clientId 카운터)·draftFromAsset·assetFromDraft(**완전 빈 반복 행 제거**, 편집 시 id/systemType 유지)·DateValue↔'YYYY-MM-DD' 변환(data-model §5) (의존: T004)
- [X] T008 [P] 11개 데이터 컬럼 작성 in src/features/physical-assets/model/physicalAssetColumns.ts — ColDef 11개(자산명~시스템 유형, 단위 크기 `{n}U` 표기) — 본표·하위 표 공유(ui-contract §3) (의존: T004)
- [X] T009 [P] repository interface 작성 in src/features/physical-assets/repository/physicalAssetRepository.ts — list/create/update/remove/subscribe(contracts/physical-asset-repository.md C-1) (의존: T004)
- [X] T010 계층형 fixture repository 작성 in src/features/physical-assets/repository/fixturePhysicalAssetRepository.ts — mutable(let+Set+emitChange, 015/017 선례), top 6~8건 + 하위(2개 top이 2~3건 보유·하위 없는 top 다수·하위 전용 이름 1건), 행별 상이 값, id `asset-${counter}` 결정적, create/update/remove 규약(contracts C-2), 대분류·클럭·메모리 옵션 상수 export(data-model §7) (의존: T004, T007, T009). 검증: Math.random/new Date 값 생성 없음

**Checkpoint**: `npx tsc --noEmit -p tsconfig.app.json` 통과

---

## Phase 3: User Story 1 + 2 — 툴바·테이블·확장 (P1)

**Goal**: 목록 조회 + 확장 전용 컬럼·단일 펼침·하위 표

- [X] T011 [P] [US1] PhysicalAssetToolbar 작성 in src/features/physical-assets/components/PhysicalAssetToolbar.tsx — 생성(primary)+편집/삭제(secondary, hasSelection disabled)+**'동작 ▾' secondary disabled seam**(DropdownMenu 교체 주석 — FR-011)+구분선+검색 대상 Select(기본 자산명·옵션 2종, ~140)+SearchInput(280)+Excel(no-op seam·excel.svg 복사)/새로고침 IconButton(ui-contract §2) (의존: T004). 검증: fixture import 없음
- [X] T012 [P] [US2] PhysicalAssetSubTable 작성 in src/features/physical-assets/components/PhysicalAssetSubTable.tsx — 중첩 innogrid Table(physicalAssetColumns 공유·확장 컬럼 없음·정렬 지원·페이지네이션 미사용 — nested host가 부모 클릭 버블 차단)(ui-contract §4) (의존: T008)
- [X] T013 [US2] PhysicalAssetTable 작성 in src/features/physical-assets/components/PhysicalAssetTable.tsx — `expand` 컬럼(ExpandCellButton — 자식 없는 행 자동 미표시·stopPropagation) + 11컬럼, **단일 펼침**(onClick(row)에서 이전 확장 row ref 접기 — research R-3a), useExpand·getRowCanExpand(표시 하위 존재)·renderSubComponent(SubTable+표시 하위 전달), rowSelection 단일(015 유지 wrapper는 페이지)·useClientPagination 10·pageResetKey·emptyMessage 삼항(ui-contract §3) (의존: T008, T012). 검증: 화살표 클릭 시 선택 불변
- [X] T014 [US1] [US2] PhysicalAssetPage 1차 조합 in src/pages/PhysicalAssetPage.tsx — 단일 주입 1줄+useSyncExternalStore, 검색 대상·검색어·선택(015 wrapper)·refreshKey 상태, filterAssetTree useMemo, 선택 행 제외 시 해제, 새로고침(검색·선택·확장 초기화 — 재마운트), Toolbar+Table 연결 (의존: T010, T011, T013)
- [X] T015 [US1] 라우트 연결 in src/app/router.tsx — pageElements `/asset/physical`→PhysicalAssetPage 1줄 + pageHandles `['CMP','자산 관리','물리 자산']`/'물리 자산' 1줄(ui-contract §1) (의존: T014)

**Checkpoint(S1~S4 일부)**: 목록·정렬·페이지네이션·확장(단일 펼침·하위 표)·검색(부모/자식)·선택 독립 — quickstart S1~S4 브라우저 통과

---

## Phase 4: User Story 4 — 폼 모달 (P1)

**Goal**: 10개 섹션 폼 + 동적 행 + 검증

- [X] T016 [P] [US4] 폼 섹션 구조 작성 in src/features/physical-assets/components/PhysicalAssetFormSection.tsx — SectionTitle(bullet 6px+semibold 로컬 헬퍼) + children 그리드 래퍼(2열 `grid grid-cols-2 gap-x-2.5 gap-y-5` — full 옵션)(ui-contract §7)
- [X] T017 [P] [US4] 상위자산 custom Select 작성 in src/features/physical-assets/components/ParentAssetSelect.tsx — **formatOptionLabel 2줄**(자산명 / `시스템: · 업무명: · 호스트명: · 서버명:` text-xs gray), 후보 = 전체 자산 − (자기+descendantIds)(편집 모드), '선택해주세요.'(FR-014) (의존: T004, T005)
- [X] T018 [P] [US4] 동적 IP 행 작성 in src/features/physical-assets/components/IpAddressFields.tsx — IP 유형/IP 주소 Input(306px 2열)+우측 plus/minus IconButton 열(32px, aria-label 'IP 행 추가/제거'), 최소 1행(1행이면 minus 미표시), isIpRowInvalid 행 variant 'err'(FR-015) (의존: T004, T005)
- [X] T019 [P] [US4] 동적 비고 행 작성 in src/features/physical-assets/components/RemarkFields.tsx — 항목/값 + plus/minus 동일 패턴(aria-label '비고 행 추가/제거'), 최소 1행 (의존: T004)
- [X] T020 [US4] PhysicalAssetFormModal 작성 in src/features/physical-assets/components/PhysicalAssetFormModal.tsx — Modal size {width:720}(본문 스크롤 내장·헤더/푸터 고정), 제목 mode 분기, action=저장/subButton=취소/buttonDisabled=hasFormatErrors, Draft 단일 useState+patch, 10개 섹션(ui-contract §7 필드 매핑표 — Input '입력해주세요'·랙위치/마운트 포인트 placeholder 예시·NumberField min 0(단위 크기 unit 'U')·DateField 'date'·클럭/메모리 Select·required 표시 없음), IP/비고/상위자산 컴포넌트 연결 (의존: T007, T016, T017, T018, T019). 검증: 취소/X 시 저장 없음
- [X] T021 [US4] [US3] 페이지에 모달·삭제 연결 in src/pages/PhysicalAssetPage.tsx — 생성(create 모달)·편집(선택 자산 draftFromAsset → edit 모달)·저장(create/update → 닫기), 삭제: hasChildren이면 AlertDialog **info**('하위 자산이 있어 삭제할 수 없습니다…') / 아니면 **error** 확인 → remove+선택 해제(ui-contract §6) (의존: T014, T020)

**Checkpoint(S5~S7)**: 생성·편집(2줄 옵션·자기/하위 제외)·IP 쌍 오류·빈 행 제거·삭제 차단/확인 — quickstart S5~S7 통과

---

## Phase 5: Polish & 최종 검증

- [X] T022 접근성 검증 — 모달 focus trap·Escape, 전 필드 label 연결, plus/minus aria-label, 확장 버튼 접근 상태(ExpandCellButton 내장 + 필요 시 aria-expanded 보강)(FR-019). 대상: PhysicalAssetFormModal.tsx·IpAddressFields.tsx·RemarkFields.tsx·PhysicalAssetTable.tsx
- [X] T023 Figma 시각 비교 — 목록/확장 행/모달/상위자산 Select open/DateField 캘린더를 13:165603·13:168088과 대조(SC-002, ui-contract §8 체크리스트 — 클럭·메모리 Select 채택 차이는 기록됨)
- [X] T024 금지 사항 grep 검사 — src/features/physical-assets·src/pages/PhysicalAssetPage.tsx에 fetch/axios/Math.random 없음, fixture 직접 import는 페이지 주입 1줄뿐(FR-017/018)
- [X] T025 `npm run build` 통과 (프로젝트 루트)
- [X] T026 `npm run lint` 통과 (프로젝트 루트)

---

## Dependencies & Execution Order

```text
Phase 2: T004 → T005·T006·T007·T008·T009[P] → T010
US1/2: T011·T012[P] → T013 → T014 → T015 ✅ S1~S4
US4/3: T016·T017·T018·T019[P] → T020 → T021 ✅ S5~S7
Polish: T022~T026
```

- 동일 파일 순차: PhysicalAssetPage.tsx(T014→T021). router.tsx는 T015 1회.
- empty/loading: emptyMessage는 T013, Loading seam은 T014(동기 fixture — 즉시 해소).

## Implementation Strategy

- **MVP**: Phase 2~3(T004~T015) — 목록·확장·검색·선택까지 브라우저 검증 가능.
- Phase 4에서 모달 CRUD 완성(S5~S7), Polish에서 접근성·Figma 대조·grep·build·lint.


