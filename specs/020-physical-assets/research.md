# Research: 물리 자산 UI (020-physical-assets)

**Date**: 2026-09-04 | **Input**: spec.md, Figma 2노드, @innogrid/ui@0.0.54 설치 d.ts·dist 런타임(권위), 기존 008/014/015 구현

## R-1. Figma 판독 (fileKey PuiZBVgfA7nUCKunjFessY)

### R-1a. 목록 13:165603 (1920×1080)

- breadcrumb `CMP > 자산 관리 > 물리 자산`, 제목 "물리 자산", LNB 물리 자산 활성.
- 툴바: 생성(primary)·편집·삭제(secondary)·**동작(secondary + chevron — 드롭다운 트리거 시각)** + 검색 대상 Select(~140px, 표시 상태는 '선택해주세요.' — 더미, 스펙 기본값 자산명) + 검색창(~280) / 우측 Excel·새로고침 아이콘.
- 테이블: 첫 컬럼 확장 화살표 전용(접힘 `>`·펼침 `v`) + 데이터 11컬럼(자산명·시리얼 넘버·대분류·중분류·소분류·세분류·장비위치·랙 위치·마운트 포인트·단위 크기·시스템 유형, 전 컬럼 정렬 아이콘).
- 펼친 행 아래 전체 폭 하위 테이블: **자체 헤더(같은 11컬럼·정렬 아이콘) + 하위 자산 행들**(확장 컬럼·페이지네이션 없음), 좌우 여백·테두리로 구분.
- 페이지네이션 10 / 전체 326 / 1/58 — 더미(fixture 계산).

### R-1b. 추가 모달 13:168088 (720px, 콘텐츠 664 — 축약본·전체본·오버레이 상태 3종 배치)

- 제목 '물리자산 추가' + X. 섹션 헤더 = **bullet(6px dot) + 제목**(알람 SectionTitle 선례와 동일 시각), 섹션 간 여백.
- 필드: 라벨 위 배치, placeholder **'입력해주세요'**(마침표 없음 — Input), Select '선택해주세요.', 랙위치/마운트 포인트 placeholder 예시 'DCOJ-2F-Z1-01-02'/'F-36U', DateField 'YYYY-MM-DD'.
- 레이아웃: 자산 정보(명칭·상위자산)는 **1열 full width(664)**, 이후 섹션은 **2열 327px 그리드**(gap 10). 장비 정보 설치일·현황 가동일은 왼쪽 1칸.
- IP·비고: 필드 2개(306px) + **우측 32px 아이콘 열(plus·minus)**, 기본 2행 표시(Figma — 스펙은 기본 1행·plus로 추가).
- 상위자산 Select open: 옵션 2줄 — 1줄 자산명(bold), 2줄 `시스템: … 업무명: … 호스트명: … 서버명: …`(회색 소형) → react-select formatOptionLabel.
- 하단 '모달 버튼' 인스턴스(중앙 취소/저장) — 설치 Modal 내장 푸터(action/buttonTitle/subButton)로 대응.
- 함께 배치된 드롭다운 리스트·캘린더 오버레이는 동일 모달의 상태 표현 — 별도 모달 아님(사용자 지시).

### R-1c. Figma 더미/충돌 판정

| 항목 | Figma | 판정 |
|------|-------|------|
| 전체 326 / 58페이지, 전 행 동일 값(Alpha·GGC878S87AS…) | 목록 | 더미 — fixture 계산·행별 상이 값 |
| 검색 대상 Select '선택해주세요.' | 툴바 | 미선택 상태 표현 — 스펙(기본값 자산명) 우선 |
| IP·비고 기본 2행 | 모달 | 상태 표현 — 스펙(기본 1행 + plus 추가) 우선, 시각(+/− 배치)은 Figma |
| **클럭(GHz)·메모리(GB) 필드가 스테퍼(NumberField) 시각** | 자원 정보 | **스펙 명시(Select)와 충돌** — 요청 원문이 Select를 명시 지정했으므로 **Select(최소 fixture 옵션)** 채택, 시각 차이를 보고에 기록. 소켓·코어·총 코어는 양쪽 모두 NumberField |
| placeholder '입력해주세요'(마침표 없음) | 모달 Input | Figma 원문 그대로 사용(기존 '…해주세요.' 관례와 다르지만 Figma 표기 우선 — 목록 검색창은 '검색어를 입력해주세요.') |

## R-2. INNOGRID UI 검증 (설치 d.ts + dist 런타임 — Explore 전수)

| 컴포넌트 | 검증 결과 | 020 사용 |
|----------|-----------|----------|
| Table 확장 | `useExpand`·`getRowCanExpand`·`renderSubComponent`·`subRowsKey` — **expanded 제어 prop 없음(uncontrolled)**. **`ExpandCellButton`/`ExpandHeaderButton` export 존재** — ExpandCellButton은 `row.getCanExpand()` false면 null(자식 없는 행 미표시), 클릭 시 **stopPropagation + toggleExpanded + onClick(row)** — 화살표 클릭이 행 선택을 트리거하지 않음(FR-008 내장 충족) | 확장 전용 컬럼 = ExpandCellButton 셀. **단일 펼침**: onClick(row)에서 이전 확장 row ref를 접고(prev.toggleExpanded(false)) 현재 row ref 저장 |
| Table 선택 | onClickRow·rowSelection·setRowSelection — useMultiSelect false(기본)면 "타 선택 해제 후 클릭 행 선택" 내장. 하위 영역 클릭은 부모 행으로 버블되나 **중첩 Table은 nested host attr로 자동 차단** | 행 클릭 단일 선택 + 015 유지 wrapper(재클릭 토글 해제 무시) |
| DropdownMenu | `children`(트리거)+`menus: DropdownMenuData[]` 필수 — 항목 없이는 빈 팝업 | 항목 미정의(Clarifications 11) → **'동작 ▾' Button(secondary) disabled** seam(FR-011 비활성 허용). menus 연동 시 DropdownMenu로 교체하는 주석 |
| Select | react-select 전체 passthrough — **`formatOptionLabel` 사용 가능(repo 첫 사용)**, label·customSize·isDisabled | 검색 대상·대분류·클럭·메모리·상위자산(2줄 custom option) |
| NumberField | `id`·`value: number`·`onChange(id, value)`·`min`·`unit`·errMessage (015 선례) | 단위 크기(unit 'U')·전력량·소켓·코어·총 코어 — min 0 |
| DateField | Single: `type 'date'`·`startDate: DateValue`·`onChange(date)`·placeholder (014 선례) | 설치일 2곳·가동일 |
| Modal | size {width:720} + **본문 overflow-y-auto 내장(CSS 확인)** — viewport 초과 방지 내장, action/buttonTitle/subButton/buttonDisabled | 폼 모달 — 헤더·푸터 고정 + body 스크롤(FR-012 내장 충족) |
| AlertDialog | type 'error'/'info' — info + 확인만(onClickConfirm 생략 가능) | 삭제 확인(error)·자식 있음 안내(info) |
| IconButton | plus·minus 존재(019 확인 union) — 동적 행 첫 사용 | IP·비고 행 추가/제거 |

## R-3. 결정

### R-3a. 확장·선택 설계 (Decision)

- 확장 컬럼: `ExpandCellButton` 셀(id 'expand', enableSorting false, size 소형) — 자식 없는 행 자동 미표시, 화살표 클릭 stopPropagation 내장.
- **단일 펼침**: 페이지/테이블이 `lastExpandedRowRef`를 유지 — ExpandCellButton `onClick(row)`에서 이전 row가 있고 다르면 `prev.toggleExpanded(false)` 후 ref 갱신(row.getIsExpanded()로 접힘 시 ref 해제).
- 하위 테이블(PhysicalAssetSubTable): **중첩 innogrid Table**(같은 11컬럼 columns 재사용 — physicalAssetColumns.ts 공유, 정렬 지원) — `renderSubComponent`가 중첩 Table을 반환하면 nested host attr로 부모 행 클릭 버블이 차단된다(dist 확인). 페이지네이션 없음(useClientPagination 미사용·totalCount 생략) — 하단 페이저 렌더 여부는 구현 시 확인, 필요시 래퍼로 숨기지 않고 Table props로 제어.
- 선택: rowSelection + 015 유지 wrapper. Alternatives: 커스텀 트리거 버튼(008 방식 — 기각: 전용 화살표 컬럼 시각은 ExpandCellButton이 정확).

### R-3b. 폼 모달 구조 (Decision)

- PhysicalAssetFormModal: Modal size {width:720}, 제목 mode 분기('물리자산 추가'/'물리자산 편집'), action=저장, subButton=취소, buttonDisabled=형식 오류 시(FR-016), 본문 스크롤 내장.
- 섹션: 로컬 SectionTitle(bullet+semibold — 알람 선례 복제, cross-feature import 금지). 2열 그리드 `grid grid-cols-2 gap-x-2.5 gap-y-5`(자산 정보만 1열 full).
- FieldLabel: required 표시 없음(FR-013 — Figma에 마커 없음) → 라벨만(13px semibold).
- Draft 단일 useState + patch, mapper 분리(physicalAssetFormMapper — asset↔draft·빈 반복 행 제거), 검증 분리(physicalAssetValidation — 숫자 min 0·유효 날짜·IP 쌍 완전성·순환 검사).

### R-3c. 상위자산 옵션 (Decision)

- react-select `formatOptionLabel`(repo 첫 사용 — d.ts passthrough 확인)로 2줄 렌더: 1줄 자산명, 2줄 `시스템: {} 업무명: {} 호스트명: {} 서버명: {}`(text-xs gray).
- 후보 제외: `descendantIds(assets, id)` 순수 함수(BFS)로 자기+하위 제외(FR-014 순환 방지) — physicalAssetValidation에 배치.

### R-3d. 동적 행 (Decision)

- IP/비고 행: `clientId`(모듈 카운터 `ip-${n}` — Math.random 금지) 가진 로컬 배열, IconButton plus(마지막 행 옆)·minus(추가 행) — Figma 배치(필드 2개+우측 아이콘 열). 최소 1행 유지(minus는 행>1일 때만), 빈 행 제거는 submit mapper.
- IP 쌍 검증: 한쪽만 입력 시 해당 행 variant 'err'(FR-015/016).

### R-3e. 검색·필터 (Decision)

- `physicalAssetFilters.ts`: `SearchField = 'name' | 'serialNumber'`, `filterAssetTree(topAssets, childrenById, field, keyword)` 순수 함수 — 상위 일치 → 상위 표시(하위 전체 유지), 하위만 일치 → 상위 표시 + 일치 하위만(FR-007). 반환: 표시용 top 목록 + 상위별 표시 하위 map.
- top-level 목록(parentId null)과 children 관계는 분리 관리(사용자 지시) — repository는 flat 저장, 파생 selector로 childrenById 구성.

### R-3f. 기타 확정

- '동작': `동작 ▾` secondary Button **disabled** + seam 주석(항목 정의 시 DropdownMenu(menus) 연결) — Clarifications 11/FR-011.
- 삭제: 자식 있으면 AlertDialog type 'info'('하위 자산이 있어 삭제할 수 없습니다…' — 확인만), 없으면 type 'error' 확인 다이얼로그 후 remove.
- fixture repo: mutable(let+Set listener+useSyncExternalStore — 015/017 선례), create id `asset-${counter}`(결정적).
- 라우팅: menuTree `/asset/physical`('물리 자산') 확인 — router 2줄.
- Excel: no-op seam + excel.svg 복사(선례). 새로고침: 검색·선택·확장 초기화 + 재마운트.

## R-4. 결정 요약

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | 확장 = ExpandCellButton 전용 컬럼 + onClick 훅 단일 펼침 | 설치 export·stopPropagation 내장(선택 분리 충족), expanded 제어 prop 부재 |
| D2 | 하위 표 = 중첩 innogrid Table(columns 공유) | Figma가 자체 헤더·정렬 표시, nested host로 클릭 버블 차단 |
| D3 | 상위자산 2줄 옵션 = formatOptionLabel(첫 사용) | react-select passthrough 확인 |
| D4 | 클럭·메모리 = Select(최소 fixture 옵션) | 스펙 명시 지정 우선 — Figma 스테퍼 시각과의 차이 기록 |
| D5 | '동작' = disabled Button seam | DropdownMenu는 menus 필수·항목 미정의 |
| D6 | 검증·mapper·순환 검사 = model 순수 함수 분리 | 사용자 지시, 014/015 선례 |
