# UI Contract: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Figma**: 13:128594(전체)·13:148416(개별 랙) — fileKey PuiZBVgfA7nUCKunjFessY

## 1. 라우트 계약

| 경로 | 페이지 | handle(breadcrumb / title) |
|------|--------|---------------------------|
| `/asset/rack-layout` | RackLayoutPage | `['CMP','자산 관리','랙실장도']` / `랙실장도` — pageElements/pageHandles 각 1줄, 자식 라우트 없음. 표기는 menuTree 라벨('랙실장도') 기준(Figma의 '랙 실장도' 공백은 표기 불일치 — R-1c) |

## 2. 탭 (RackLayoutTabs — 직접 구현, FR-002)

- `role="tablist"` + `role="tab"` 버튼 2개. 2D: `aria-selected="true"`, 카드형 활성 시각(흰 배경·상단 라운드·좌우상단 테두리, 콘텐츠 영역과 연결). 3D: `disabled` + `aria-disabled="true"`, #f2f2f2 계열 배경·회색 텍스트 — 클릭 무반응, 콘텐츠 전환 없음.
- 탭 패널은 2D 하나뿐(3D 콘텐츠·"준비 중" 없음). 키보드: 2D 탭 focus 가능, 3D는 disabled 버튼.

## 3. 툴바 (RackLayoutToolbar — FR-003~006/016)

| 요소 | 계약 |
|------|------|
| Select 6종 | `label` prop 인라인 라벨(분류·장소·층·구역·열·위치) + `placeholder="선택해주세요."` + customSize(분류 `{width:160}`·나머지 `{width:150}`) — ResourceUsageToolbar 선례 |
| 종속 동작 | 장소>층>구역>열>위치 — 상위 변경 시 하위 null 초기화(`applyLocationChange` 단일 관리), 옵션은 상위 선택 반영 파생. 분류 독립 |
| SearchInput | `customSize={{width:280}}`, placeholder '검색어를 입력해주세요.', Enter 확정 — 랙 이름·장비명 AND 검색 |
| 우측 아이콘 | `IconButton icon="edit" tooltip="편집"` → no-op seam / `icon="pdf" tooltip="PDF 내보내기"` → no-op seam / `icon="refresh" tooltip="새로고침"` → 전체 초기화 |

새로고침(FR-018): 필터·검색 상태 초기화 + toolbarKey/viewportKey 재마운트(랙 영역 가로 스크롤 위치 복원 포함).

## 4. 랙 목록 (RackViewport — FR-008)

- `overflow-x-auto` 가로 목록: `flex gap-8`(32px), 줄바꿈 없음, 랙 폭 220px 고정(축소 금지). 작은 화면 = 가로 스크롤.
- 필터+검색 결과 0건: 랙 프레임 없이 RackLayoutEmptyState('조건에 맞는 랙이 없습니다.' — 문구 중앙, OptimizationEmptyState 선례).

## 5. 랙 프레임 (RackFrame — FR-009/010, Figma 13:148416)

| 부위 | 계약 |
|------|------|
| 헤더 | 높이 ~36px, #f9f9f9 배경·#cfcfcf 테두리, 랙 이름 중앙(text-[13px] #525252 semibold) — "[DCOJ]2F-Z1-01-01" fixture 리터럴 |
| 본체 | 좌우 레일(폭 14px, #f2f2f2 배경, U마다 나사홀 사각형) + 중앙 슬롯 열 |
| 슬롯 | 42U(totalUnits), U행 높이 13px·간격 2px 균일, 빈 슬롯 = #f2f2f2 배경 + #cfcfcf 테두리 |
| 푸터 | 높이 ~20px 회색 바 |

## 6. 좌표계·장비 (RackUnitGrid + RackDeviceBlock — FR-011~015)

- **startUnit=1 = 최하단 U**, 화면 상단이 totalUnits(전 화면 단일 규칙). `buildRackSegments`가 상단→하단 세그먼트 목록 생성 — 장비 점유 범위에 빈 슬롯 없음.
- 장비 블록: 높이 = `unitSize×13 + (unitSize−1)×2`px, 배치 공식은 종류 무관 동일. 색 = `DEVICE_COLOR_CLASSES[colorKey]`(green #1dd1a2·blue #58bbf8·purple #d6a8ff — 단일 매핑).
- 다중 U(unitSize ≥ 2): 중앙 흰색 장비명(truncate). 1U: 텍스트 숨김(Figma).
- 렌더 전 `sanitizeRackDevices`(범위·겹침 방어). 클릭·선택·hover tooltip 없음(FR-015).

## 7. 페이지 상태 (RackLayoutPage)

- `filter: RackFilter`(6필드), `keyword: string`, `refreshKey: number`. 파생: `filteredRacks = racks.filter(r => matchesRackFilter(r, filter, keyword))`(useMemo).
- 저장소 단일 주입 1줄(`fixtureRackLayoutRepository`). 페이지는 조합만 — 계산·검증은 model 순수 함수.

## 8. 3D 제외 범위

3D 탭 콘텐츠·임시 그래픽·Three.js/canvas/WebGL 코드 일절 없음. 편집(DnD·장비 조작)·실제 PDF 생성 없음 — no-op seam 함수 2개만.

## 9. Figma 시각 검증 체크리스트 (SC-002)

- [ ] 탭: 2D 활성 카드형 + 3D 회색 비활성, 클릭 무반응
- [ ] 필터: 인라인 라벨 6종 + '선택해주세요.' + 폭(160/150) + 검색 280
- [ ] 우측 아이콘 3종(연필·PDF·새로고침) 순서
- [ ] 랙: 폭 220·간격 32·가로 스크롤(줄바꿈 없음), 헤더 이름·레일 나사홀·42U 슬롯·푸터
- [ ] 장비: 초록/파랑/보라 3색, 대형 중앙 이름·1U 텍스트 없음, 빈 슬롯과 중복 없음
