# UI Contract: 물리 자산 UI (020-physical-assets)

**Date**: 2026-09-04 | **Figma**: 목록 13:165603 · 추가 모달 13:168088 (fileKey PuiZBVgfA7nUCKunjFessY)

## 1. 라우트 계약

| 경로 | 페이지 | handle(breadcrumb / title) |
|------|--------|---------------------------|
| `/asset/physical` | PhysicalAssetPage | `['CMP','자산 관리','물리 자산']` / `물리 자산` — pageElements/pageHandles 각 1줄, 자식 라우트 없음 |

## 2. 툴바 (PhysicalAssetToolbar — FR-002)

| 요소 | 계약 |
|------|------|
| 생성 | Button primary → PhysicalAssetFormModal(create) |
| 편집 / 삭제 | Button secondary — 선택 없으면 disabled(FR-008). 편집 → 모달(edit), 삭제 → §6 |
| 동작 | `동작 ▾` Button secondary **disabled** — DropdownMenu는 menus 필수·항목 미정의(Clarifications 11), seam 주석 |
| 검색 대상 | Select — 옵션 자산명(기본)·시리얼 넘버, customSize ~140 |
| 검색 | SearchInput('검색어를 입력해주세요.', ~280) — Enter/onSearch 확정 |
| Excel / 새로고침 | excel.svg no-op seam(aria-label) · IconButton refresh — 검색·선택·확장 초기화+재마운트 |

버튼 그룹과 검색 사이 세로 구분선.

## 3. 테이블 (PhysicalAssetTable — FR-004~008)

- 컬럼: `expand`(ExpandCellButton — 자식 없으면 자동 미렌더·클릭 stopPropagation, enableSorting false, 소형 size) + 데이터 11컬럼(physicalAssetColumns 공유): 자산명·시리얼 넘버·대분류·중분류·소분류·세분류·장비위치·랙 위치·마운트 포인트·단위 크기(`{n}U`)·시스템 유형 — 데이터 컬럼 정렬 가능, 긴 값 Table 기본 tooltip/ellipsis.
- 데이터: filterAssetTree 결과의 top-level 목록. useClientPagination 10건(전체 건수 fixture 계산), `emptyMessage` 삼항('검색 결과가 없습니다.'/'등록된 물리 자산이 없습니다.').
- 선택: rowSelection 단일(015 유지 wrapper) — 확장 상태와 독립(FR-008).
- **단일 펼침**: ExpandCellButton `onClick(row)` — 이전 확장 row ref가 있고 다르면 `prev.toggleExpanded(false)`, 접힘이면 ref 해제.
- `renderSubComponent` = PhysicalAssetSubTable(§4), `getRowCanExpand` = 표시 하위 존재 여부.

## 4. 하위 테이블 (PhysicalAssetSubTable — FR-006)

- 중첩 innogrid Table(nested host — 부모 행 클릭 버블 자동 차단): **같은 11컬럼 columns 재사용**(확장 컬럼 없음), 정렬 지원, 페이지네이션 미사용.
- 데이터: 해당 상위의 표시 하위 목록(검색 시 일치 하위만 — FR-007).

## 5. 검색 규칙 (physicalAssetFilters — FR-007)

- `filterAssetTree(assets, field, keyword)` → `{ topAssets, visibleChildrenById }`:
  - 상위 일치 → 상위 표시 + 하위 전체.
  - 하위만 일치 → 상위 표시 + **일치 하위만**.
  - field: 자산명 name / 시리얼 넘버 equipment.serialNumber(부분 일치·대소문자 무시).

## 6. 삭제 (FR-010)

- 자식 있음 → AlertDialog **type 'info'**: '하위 자산이 있어 삭제할 수 없습니다. 하위 자산을 먼저 삭제해주세요.'(확인만).
- 자식 없음 → AlertDialog type 'error' 확인('{자산명} 자산을 삭제하시겠습니까? …') → remove → 선택 해제.

## 7. 폼 모달 (PhysicalAssetFormModal — FR-012~016, Figma 13:168088)

- Modal `size={{ width: 720 }}` — 본문 스크롤 내장(헤더·푸터 고정, viewport 초과 없음). 제목 mode 분기 '물리자산 추가'/'물리자산 편집'. action=저장 / subButton=취소 / `buttonDisabled = hasFormatErrors(draft)`.
- 콘텐츠 664px: 섹션 = SectionTitle(bullet 6px + semibold — 로컬 헬퍼) + 필드 그리드. 자산 정보만 1열 full, 이후 2열(`grid grid-cols-2 gap-x-2.5 gap-y-5`). 라벨은 required 표시 없음(FR-013).

### 필드 매핑표 (섹션 → 컴포넌트 → Draft 경로)

| 섹션 | 필드 | 컴포넌트 | Draft 경로 / 비고 |
|------|------|----------|-------------------|
| 1 자산 정보 | 명칭 | Input '입력해주세요' | name (full) |
| | 상위자산 | ParentAssetSelect — formatOptionLabel 2줄(자산명 / `시스템: · 업무명: · 호스트명: · 서버명:`), 편집 시 자기+하위 제외(descendantIds) | parentId (full) |
| 2 분류 정보 | 대분류 | Select(최소 옵션) '선택해주세요.' | classification.major |
| | 중/소/세분류 | Input | classification.middle/minor/detail |
| 3 장비위치 | 데이터센터 | Input | location.dataCenter |
| | 랙위치 | Input placeholder 'DCOJ-2F-Z1-01-02' | location.rackLocation |
| | 마운트 포인트 | Input placeholder 'F-36U' | location.mountPoint |
| | 단위 크기 | NumberField min 0 unit 'U' | location.unitSize |
| 4 업무 구분 | 시스템/업무명/호스트명/서버명 | Input ×4 | business.* |
| 5 장비 정보 | 의존성/제조사/모델명/유형/시리얼넘버 | Input ×5 | equipment.* |
| | 전력량 | NumberField min 0 | equipment.power |
| | 설치일 | DateField type 'date' 'YYYY-MM-DD' | equipment.installedAt (좌 1칸) |
| 6 자원 정보 | 모델명 | Input | resource.modelName |
| | 클럭(GHz) | **Select**(옵션 2.0/2.4/3.0 — 스펙 명시, Figma 스테퍼 시각과 차이 R-1c) | resource.clockGhz |
| | 소켓/코어/총 코어 | NumberField min 0 ×3(총 코어 자동 계산 금지) | resource.sockets/cores/totalCores |
| | 메모리(GB) | **Select**(32/64/128) | resource.memoryGb |
| 7 OS 정보 | OS 버전 | Input | os.osVersion |
| | 설치일 | DateField 'date' | os.installedAt |
| 8 IP | IP 유형 + IP 주소 | IpAddressFields — Input 2개(306px) + 우측 plus/minus IconButton 열(32px) | ips[] — 기본 1행·최소 1행, 한쪽만 입력 시 행 variant 'err'(FR-015) |
| 9 현황 정보 | 상태/잔존 | Input ×2 | status.status/remaining |
| | 가동일 | DateField 'date' | status.operationStartedAt (좌 1칸) |
| 10 비고 | 항목 + 값 | RemarkFields — 동일 동적 행 패턴 | remarks[] — 완전 빈 행 저장 제외(mapper) |

- 동적 행: clientId 카운터, plus는 행 추가·minus는 해당 행 제거(행 1개면 minus 비활성/미표시 — 최소 1행), aria-label('IP 행 추가'/'IP 행 제거' 등 — FR-019).
- 저장: `assetFromDraft` → create/update → 모달 닫기. 취소/X/Escape: 저장 없음.

## 8. Figma 시각 검증 체크리스트 (SC-002)

- [ ] 툴바: 생성/편집/삭제/동작▾(disabled) + 검색 대상 Select + 검색 280 + Excel/새로고침
- [ ] 테이블: 확장 전용 첫 컬럼(자식 없는 행 화살표 없음) + 11컬럼 정렬
- [ ] 펼침: 전체 폭 하위 표(자체 헤더·같은 컬럼·페이지네이션 없음), 단일 펼침
- [ ] 모달: 720px·본문만 스크롤·bullet 섹션 헤더 10개·2열 그리드(자산 정보 1열)·IP/비고 +/− 열
- [ ] 상위자산 옵션 2줄(자산명 + 시스템·업무명·호스트명·서버명)
- [ ] 하단 취소/저장, 형식 오류 시 저장 비활성
