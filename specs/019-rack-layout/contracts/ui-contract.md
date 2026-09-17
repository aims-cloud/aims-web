# UI Contract: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Updated**: 2026-09-17 (API 연동 — §10 이후가 우선) | **Figma**: 13:128594(전체)·13:148416(개별 랙) — fileKey PuiZBVgfA7nUCKunjFessY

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

---

## 10. API 연동 개정 (2026-09-17)

§1~§9 중 아래 항목은 이 절로 대체된다. 나머지(라우트·탭·필터 폭·랙 프레임 치수·좌표계)는 그대로다.

### 10.1 데이터 계약

| 항목 | 개정 |
|------|------|
| 데이터 원천 | `fixtureRackLayoutRepository` → `useRacksQuery()` + `useRackLayoutsQueries()` (DIFF-001) |
| 랙 이름 | 서버 `name` 그대로(실측 `"2F-27-04"`) — 형식 가정 없음 (DIFF-002) |
| 랙 key | `String(rack.id)` (서버 number) (DIFF-003) |
| 슬롯 수 | 서버 `totalUnits`(42 하드코딩 제거) (DIFF-004) |
| 장비 블록 | layout `units[]` → 연속 U + 동일 `unitId` 병합 (DIFF-010) |
| 장비 색 | `colorKeyForAssetType(assetType)` — 매핑 밖은 `gray`(`bg-gray-200`) (DIFF-011) |
| 검색 | 랙 이름 + **로드된 layout** 의 `assetName` (DIFF-008) |

### 10.2 툴바 (RackLayoutToolbar 개정)

| 요소 | 개정 계약 |
|------|-----------|
| 편집 | `IconButton icon="edit" disabled aria-disabled tooltip="편집은 아직 지원하지 않습니다."` — 클릭 핸들러 없음 (DIFF-017) |
| PDF | `IconButton icon="pdf" disabled aria-disabled tooltip="PDF 내보내기는 아직 지원하지 않습니다."` (DIFF-018) |
| 새로고침 | **필터·검색어·가로 스크롤 유지** + `rackLayoutKeys.all` 무효화 → 서버 재조회만 수행. 재마운트 key 제거 (DIFF-019, Clarification 2026-09-17) |
| Select 옵션 | 무필터 랙 목록 응답에서 파생. 로딩 중에는 옵션 비어 있음(placeholder 유지), 조회 실패 시 필터는 비활성 (DIFF-006) |

### 10.3 뷰포트 상태 4분기 (RackViewport — FR-007 개정, DIFF-022)

| 상태 | 표시 |
|------|------|
| 목록 로딩 | 중앙 로딩 표시(`Loading`) — 랙 프레임 없음 |
| 목록 조회 실패 | 중앙 오류 문구(`role="alert"`) + 재시도 버튼 |
| 서버 랙 0건 | `RackLayoutEmptyState` "등록된 랙이 없습니다." |
| 필터·검색 0건 | `RackLayoutEmptyState` "조건에 맞는 랙이 없습니다."(기존 문구 유지) |

랙별 layout 상태는 **랙 프레임 안**에서 처리한다: 로딩 = 슬롯 영역 Skeleton/로딩 표시, 실패 = 슬롯 영역에 짧은 오류 문구 + 재시도. 한 랙의 실패가 다른 랙을 가리지 않는다(DIFF-020).

### 10.4 슬롯 클릭 (RackUnitGrid / RackDeviceBlock — FR-015 개정, DIFF-013)

- 점유 슬롯(장비 블록)만 `button` 으로 렌더한다 — `type="button"`, `aria-label="{장비명} 하드웨어 상세"`, 키보드 포커스·Enter/Space 동작, hover/focus 시 미세한 강조(테두리) 외 tooltip 없음.
- 미점유 슬롯·레일·헤더·푸터는 `div` 그대로 — 클릭·포커스 대상 아님.
- 클릭 시 페이지 상태 `selectedUnit: { rackId: number; unitId: number; unit: number; assetName: string } | null` 설정.

### 10.5 하드웨어 상세 Modal (RackUnitHardwareModal — 신규)

- innogrid `Modal`: `isOpen`, `title="장비 하드웨어 상세"`, `size={{ width: 720 }}`, `onRequestClose`. 닫기 = X·Esc. **하단 액션 버튼 없음**(읽기 전용 — `action` 이 필요하면 닫기로 연결).
- 헤더 보조 줄: `{랙 이름} · U{unit} · {assetName}`.
- `live=false` 인 경우 표 위에 "마지막 수집: {collectedAt}"(기존 날짜 포맷 유틸) — DIFF-015.
- 본문: `RackKeyValueTable`(labelWidth 120, 2열) —
  장비명 / 유형(`assetType` 원문) / BMC 엔드포인트 / 모델 / 제조사 / 시리얼 / 호스트명 / 전원 상태 / 상태(health) / CPU 모델 / CPU 소켓 수 / 코어 수 / 스레드 수 / 메모리(GiB). 값 없음 = `'-'`(DIFF-016).
- 상태 분기(DIFF-014): 로딩 문구 / 오류 문구(`role="alert"`) + 재시도 / **"BMC 미연동 장비로 하드웨어 정보를 제공하지 않습니다."**(200 + data 없음) / 표.

### 10.6 Figma 시각 검증 체크리스트 (추가분)

- [ ] 편집·PDF 아이콘이 비활성 시각(회색)으로 보이고 클릭되지 않음
- [ ] 장비 블록 hover/focus 강조가 기존 랙 시각(색·간격)을 해치지 않음
- [ ] 상세 Modal 폭 720·Key-Value 행 42px — 기존 상세 Modal(alarm)과 동일한 밀도
- [ ] gray fallback 장비가 초록/파랑/보라와 구분됨

### 10.7 Clarification 2026-09-17 반영

- **좌표계**: U1 = 랙 최하단(화면 상단 = `totalUnits`). API 에 방향 필드가 없으므로 전 화면 단일 규칙으로 고정한다.
- **검색 완전성**: 장비명 검색어가 있고 layout 로딩이 남아 있으면 뷰포트 상단에 안내 줄 — "장비 정보를 불러오는 중 — 결과가 더 늘어날 수 있습니다". 로딩 완료 전 결과를 최종 결과로 표기하지 않는다(랙 이름 매칭은 즉시 반영).
- **이상 슬롯 경고**: `sanitizeRackDevices` 가 제외한 슬롯이 1개 이상이면 해당 랙 헤더 아래에 경고 줄 — "표시할 수 없는 슬롯 N개"(`role="status"`, 랙 프레임 폭 안, 슬롯 렌더는 정상 진행).
- **새로고침**: 필터·검색·스크롤 유지 + 재조회. `toolbarKey`/`viewportKey` 재마운트 로직은 제거한다.

### 10.8 조회·재시도 UI (plan F, DIFF-025)

- **랙 프레임 상태**: `pending` = 슬롯 영역에 로딩 표시(프레임·헤더는 유지해 레이아웃이 흔들리지 않게), `error` = 짧은 오류 문구 + **재시도 버튼**(해당 랙만 `refetch`), `ready` = 슬롯 렌더.
- **가시 영역 조회**: `RackViewport` 가 각 랙 프레임을 `IntersectionObserver` 에 등록하고 보이는 랙 id 를 올린다. 화면 밖 랙은 프레임·헤더만 그리고 슬롯은 "조회 대기" 상태로 둔다(빈 랙으로 보이지 않게 로딩 표시).
- **검색 중 전수 보강**: 장비명 검색어가 있으면 전체 랙을 순차 보강 조회하고, 완료 전까지 §10.7 안내 줄을 유지한다.
- **재조회 실패(stale)**: 이미 받아 둔 layout 이 있는데 재조회가 실패하면 슬롯은 그대로 두고 랙 헤더 아래에 "최신 정보를 가져오지 못했습니다." + 다시 시도를 표시한다 — 과거 값을 최신인 것처럼 조용히 유지하지 않는다(FR-025, 2026-09-17 브라우저 검증에서 발견).
- **토스트 금지**: 조회·새로고침 성공에 토스트를 띄우지 않는다. 오류는 영역 인라인으로만 표시한다(plan I).
