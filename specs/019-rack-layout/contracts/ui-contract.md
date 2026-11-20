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

## 8. 3D 제외 범위 **[2026-09-22 폐기 — §11 로 대체]**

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


---

## 11. 3D 탭 (2026-09-22 — §8 "3D 제외" 대체; 2차 개정 반영)

### 11.1 탭
- `role="tablist"` 유지. 3D 버튼 `disabled`·`aria-disabled` 제거, `aria-selected` 를 상태로 전환. 키보드: 좌우 화살표로 탭 이동, Enter/Space 선택. 탭 전환 시 필터·검색·선택 장비 상태 유지(FR-002 개정).
- 3D 패널은 `role="tabpanel"`, 지연 로딩 중 `Loading`(설치 innogrid) 표시.

### 11.2 캔버스
- `<canvas>` 에 `aria-label="3D 랙 실장도"`. 조작 안내는 도움말 Modal 「조작」 섹션으로 이동(2차). 툴바에 "2D 로 보기" 버튼(FR-036).
- **높이(2차, FR-049)**: 캔버스 호스트 높이 = 뷰포트 하단까지 남은 공간(런타임 계산, 최소 360px). 리사이즈 시 카메라 시점 유지.
- **배경(2차, FR-030)**: 씬 배경 `#1b1e24` 차콜(씬 전용). 라벨·툴팁은 `bg-[#2a2e36]/95 text-white`, hover 강조 `#8fc0ff`, 포커스 외 랙 dim `#3a3d44`.
- WebGL2 미지원·초기화 오류: 캔버스 대신 `role="alert"` 안내 "3D 표시를 지원하지 않는 환경입니다. 2D 로 확인하세요." + 2D 탭 전환 버튼(SC-018).

### 11.3 장면 구성
- 랙: 필터 결과 순서대로 X축 일렬(DIFF-027). 프레임 = PBR 금속 + 타공 도어 없음(앞면 개방) 또는 열린 도어 — 시각 검토 후 확정. 바닥 = 중성 그림자 캐처(ContactShadows).
- 장비: `DeviceModelKey` 범용 모델을 `startUnit`·`unitSize` 위치에(FR-031). 빈 U 는 비움(블랭크 패널 채우지 않음 — US9-2).
- 로딩·오류·대기 랙: 프레임만 + 슬롯 영역에 2D 와 같은 상태 문구를 `Html` 오버레이로 표시, 재시도 버튼 동일(US9-9).
- 조명(2차): HDRI IBL(셀프호스팅, 배경 비노출) + 키·필·림 방향광 3 + 헤미스피어 + 접촉 그림자(High: 키 라이트 실시간 그림자) + ACES 톤매핑(exposure 1.15) + fog. 배경 차콜.

### 11.4 상호작용
- hover: 장비 하이라이트(emissive/outline) + 툴팁(`assetName` · `assetType` · `U{start}~U{end}` · 대체 모델이면 "대체 표현"). 랙 프레임·빈 U 는 hover 대상 아님.
- click: 장비 → ~~`onSelectDevice(rack, device)` → 기존 `RackUnitHardwareModal`~~ **[2026-11-19 Phase 3 개정 — §12.6]** `selectedTarget=device`(패널 장비 단계). Modal 은 패널 "하드웨어 상세" 로만(§10.4 3분기 동일). 2D 슬롯 클릭 → Modal 은 불변.
- 카메라: 궤도 **360°** 회전·확대·이동. `minDistance/maxDistance`·`maxPolarAngle`(바닥 아래 금지)·타깃 범위 제한. 초기 시점 = 전체 랙이 보이는 정면 3/4 뷰. "시점 초기화" 버튼.
- 포커스 모드(clarify Q2): 랙 프레임·헤더 클릭 → 카메라가 해당 랙 정면으로 ≤1초 이동·확대, 다른 랙 불투명도 감소. "전체 보기" 버튼·Esc 로 복귀. 포커스 중 장비 hover/클릭 유지.
- 후면(clarify Q3): 범용 모델 후면(팬 그릴·PSU 슬롯·포트 패널 자리) 표시. 케이블·커넥터·후면 실장 장비 없음.
- 품질 토글(clarify Q5): 툴바 우측 `High / Standard` 버튼(자동 감지 결과 표시, "품질" 라벨 Tooltip). 전환 시 카메라·선택·필터 유지.
- 금지: 드래그 이동·편집·전원 제어·PDF.

### 11.5 툴바·도움말 (2차 개정 — 상시 범례 폐지, FR-034·050)
- **툴바 1줄**(`role="toolbar"`, `aria-label="3D 보기 도구"`): 시점 초기화 · 전체 보기(포커스 중) · 2D 로 보기 · 유형 칩 4(서버/네트워크 장비/스토리지/대체) · `대체 표현 N개` 배지(N>0, `role="status"`) · 출처(CC-BY 있을 때) · 품질 High/Standard/자동 · **도움말** 버튼(`aria-haspopup="dialog"`).
- **툴팁**(innogrid `Tooltip`, side bottom): 유형 칩 → 범용 형상 구성 한 줄 / 품질 라벨 → High·Standard 차이 / 대체 표현 배지 → 미매핑 안내 / 도움말 버튼 → 용도.
- **도움말 Modal**(innogrid `Modal`, width 640, 제목 "3D 랙 실장도 안내"): 섹션 4 — 이 화면이 보여주는 것 / 장비 외형에 대해(범용 모델·대체 표현·후면 한계·케이블·LED 미표현) / 랙 규격·배치에 대해(EIA-310 기본값·목록 순 배치) / 조작(드래그·휠·Shift·포커스·Esc·품질). Esc·닫기로 닫힘, 포커스는 Modal 관리. 열려 있는 동안 씬 Esc(포커스 해제)는 비활성.
- 도움말이 닫힌 상태에서 정적 설명 텍스트는 DOM 에 없고 씬 공간을 차지하지 않는다. 상태 정보(로딩·오류·재시도·제외 슬롯·대체 표현 수)는 캔버스 오버레이·툴바에 유지.

### 11.6 성능·자원
- 3D 청크 지연 로딩(SC-015). 자산 셀프호스팅 `public/3d/**`, 외부 CDN 0(FR-038).
- 인스턴싱·LOD 적용(FR-037). 초기 다운로드 ≤ 15MB(FR-039).

### 11.7 검증 항목
- [ ] 3D 탭 클릭 → 패널 전환, 상태 유지, 2D 복귀 시 스크롤 유지
- [ ] 랙 수·장비 U 범위 2D 와 일치(SC-012)
- [ ] PBR·그림자·톤매핑 관찰, 단색 박스 없음(SC-013)
- [ ] hover 툴팁·click → 패널 장비 단계(Phase 3 개정) · 패널 "하드웨어 상세" → Modal 동작, 빈 U 비대화형
- [ ] 카메라 범위 제한, 시점 초기화
- [ ] WebGL2 미지원 폴백(SC-018)
- [ ] 도움말 Modal 4섹션 문구·"재현" 문구 0건(SC-016), 닫힘 후 툴바 1줄(SC-027)
- [ ] 차콜 배경에서 실루엣·hover 강조·라벨 구분(SC-025), 1920×1080 캔버스 ≥700px·작은 창 ≥360px·리사이즈 시 카메라 유지(SC-026)
- [ ] Network: 3D 자산 도메인 = 동일 출처만, 총량 ≤ 15MB(FR-038·039)
- [ ] 자산 매니페스트 ↔ research R-12 표 1:1(SC-017)
- [ ] 포커스 모드 이동 ≤1초·복귀 100%(SC-023)
- [ ] 후면 클로즈업: 팬·PSU·포트 자리 식별, 케이블·커넥터 0건, 후면 범례 문구(SC-021)
- [ ] 클로즈업: 포스트·레일·U 홀·받침 식별, 전면 베이·이어·통풍구·이음새 식별, 로고·LED 0건(SC-019·020)
- [ ] 재질 3종 구분·단색 머티리얼 0개·접촉 그림자·HDRI 반사(SC-022)
- [ ] High p95 ≤16.7ms / Standard ≤33ms, 첫 프레임 ≤3초(SC-014), 품질 토글 상태 유지(SC-024)


## 12. 3D 운영 정보 패널 (2026-11-19 — Phase 3, FR-051~068)

### 12.1 레이아웃 (Rack3dPanel 개편)
- `Rack3dPanel` = **`Rack3dWorkspace`(좌, flex-1) + `RackOperationsPanel`(우, 폭 360px, 접힘 시 0 + 펼침 버튼 40px)** 가로 배치. 워크스페이스 행에 `useAvailableHeight` 적용(FR-049 규칙 동일), 패널은 같은 높이에서 **내부 세로 스크롤**(`overflow-y:auto`), 페이지 중첩 스크롤 없음(SC-034).
- `Rack3dWorkspace` = 기존 `Rack3dToolbar`(**주석 해제·복원** — R-26) + 캔버스 호스트(`Rack3dCanvas` = 기존 `<Canvas>`·`Rack3dScene` 조립, 파일 분리만) + `Rack3dSelectionOverlay`(캔버스 위 `Html`/DOM 오버레이: 선택 대상 이름·U 범위·"선택 해제" — 복잡한 정보는 두지 않음, 기존 `RackOverlays` 로딩/오류 유지).
- 패널 접기/펼치기: 툴바 우측 `IconButton`(아이콘은 설치 목록에서 plan 단계 확정, tooltip "운영 정보 패널"). 접힘 상태는 지역 state, 리사이즈 시 카메라 불변(FR-049·SC-034).
- 패널은 **페이지 테마**(흰 배경) — 씬 차콜과 무관(FR-065). R3F 트리 밖의 일반 React.

### 12.2 패널 단계 (RackOperationsPanel)
- 헤더: 단계 제목 — "전체 요약 (랙 N개)" / "{랙 이름}" / "{장비명} · U{start}~U{end}". 랙·장비 단계에 **뒤로(한 단계 위)** `Button`(size small)과 "하드웨어 상세"(장비 단계만, `aria-haspopup="dialog"`) 배치.
- 본문: innogrid `MultiAccordion components=[{label, component}]` 로 섹션 묶음(`defaultValue` 전부 열림). 섹션 라벨 우측에 상태 요약(건수·"갱신 실패" 배지).

| 단계 | 섹션 순서 | 컴포넌트 |
|---|---|---|
| none | `AggregateOverview`(랙 수·U 합계·점유율·장비 수·유형 분포·상태 건수 "n/N 랙 조회됨"·전력 용량 합계) | `CapacitySummary`·`HealthSummary` 재사용 |
| rack | `RackOverview`(이름·위치 6필드) → `CapacitySummary` → 구성(장비 수·유형 분포) → `HealthSummary`(4단계 건수 + 조회 n/N `Progress`) → 전력(용량·소비) → `SensorReadingList`(랙: 미제공 고정) → `ActiveAlarmList`(연결 시 합산) | |
| device | `DeviceOverview`(장비명·유형·U·BMC 연동 여부) → 상태(`Badge` 4단계 + 원문 + 전원 상태 + 신선도 줄) → 전력(소비·용량 W) → `SensorReadingList` → `ActiveAlarmList` | |

### 12.3 공통 표시 규칙
- **값 셀**: 숫자+단위(`42 U`, `12.5 kW`, `63 °C`), `null` → "미제공", 수치 오류 → "값 오류(원문)". `RackKeyValueTable` 재사용.
- **신선도 줄**(상태·전력·센서 섹션 공통): `fresh` "실시간 · 수집 {YYYY-MM-DD HH:mm:ss}" / `stale` `Badge neutral` "실시간 아님" + "마지막 수집: {시각} ({n}분 전)" / `unknown` "수집 시각 미제공" / `unavailable` 사유 문구(§12.4). 경과 시간은 60s 틱 갱신, 임계 배지 없음(clarify Q6).
- **상태 배지**: `Badge` `normal`=정상(파랑)·`warning`=경고·`error`=장애·`neutral`=미수집. 라벨 텍스트 항상 표시. `unknown` 은 "미수집" 라벨 + 부제 사유.
- **섹션 상태**: `loading` → `Skeleton`(섹션 높이 유지) / `error` → 이전 값 유지 + 상단 `role="alert"` 한 줄 "{사유} · 재시도" `Button`(이전 값 없으면 값 자리 "조회 실패") / `unavailable` → 회색 "미제공 — {사유}" 한 줄, 값·단위·배지 없음. 어떤 섹션 상태도 캔버스·다른 섹션을 바꾸지 않는다(FR-061).
- **갱신**: 패널 헤더 우측 "마지막 갱신 HH:mm" + 새로고침 `IconButton`(선택 대상 키만). 자동 60s 는 3D 탭 표시 + 문서 visible 일 때만(FR-066). 갱신 실패 시 "마지막 갱신 HH:mm · 갱신 실패" 배지(StaleBadge 문구 선례).
- **금지 문구**: "예상"·"추정"·"약" 수식어 수치 0건(SC-030). 임계·정상 판정 UI 생성 금지.

### 12.4 미수집·미제공 사유 문구 (FR-055·063, contract §2.4)
`bmc-not-linked` "BMC 미연동 장비" · `fetch-failed` "조회 실패" · `contract-error` "응답 형식 오류" · `not-linked` "대상 연결 정보 미제공(서버 미지원)" · `not-provided` "서버 미제공". "센서 미지원"·"수집 전" 문구는 사용하지 않는다.

### 12.5 활성 알람 섹션
- 항목: `AlarmLevelBadge`(features/alarm 재사용) · 발생 시각 · 정책명 · 기준 → 관측값 · `ACKNOWLEDGED` 면 `Badge neutral` "확인됨". 레벨별 건수 헤더. 100건 초과 "외 n건".
- "알람 화면에서 보기" `Button` → DIFF-039 URL. 항목 클릭도 동일 이동(패널 내 상세 펼침 없음 — clarify Q9).
- 연결 키 없음(현재 기본) → 섹션 `unavailable('not-linked')`. 상태 누락 행 → "상태 미제공 n건" 별도 줄.

### 12.6 하드웨어 Modal 연계 (FR-052a·068)
- 3D 장비 클릭 → `selectedTarget=device` + 포커스(랙). Modal 은 패널 "하드웨어 상세" 로만. Modal 열림/닫힘에 선택·카메라 불변. 2D 슬롯 클릭 → Modal 은 기존 그대로(§10.4).
- Modal 과 패널 중복 허용 항목: 전원 상태·health 원문·수집 시각 3개.

### 12.7 키보드·접근성
- 패널 `role="complementary" aria-label="운영 정보"`; 섹션은 Accordion 의 헤더 버튼으로 탭 이동. 재시도·뒤로·하드웨어 상세·알람 이동은 `Button`. Esc 는 씬 포커스 해제(한 단계 위)와 동일(도움말/Modal 열림 중 비활성).

### 12.8 도움말 추가 섹션 (FR-050·066)
- 「운영 정보 패널」: 단계 3종, 값의 출처(서버 값 그대로·추정 없음), 신선도 표기 의미, "60초 자동 갱신은 화면 조회 주기이며 서버 수집 주기와 다를 수 있음", 미제공 사유 목록.

### 12.9 검증 항목
- [ ] none/rack/device 전이 20회 — 패널·포커스 일치, 0.5초 내 반영(SC-028)
- [ ] 랙별 사용 U·가용 U·점유율 = 2D 점유 슬롯 집계(SC-029), 서버 값 불일치 스텁 시 불일치 표기
- [ ] 텍스트 전수: "예상/추정/약" 0건, 서버 응답에 없는 수치 0건, 미제공 라벨(SC-030)
- [ ] BMC 미연동 장비: 미수집 + 사유, 값 0건·호출 0건(SC-033)
- [ ] 스냅샷 장비: "실시간 아님"+마지막 수집+경과 / live: "실시간"(SC-033)
- [ ] 섹션 실패 주입(hardware 500·node 404·alarms 403): 해당 섹션만 오류·재시도, 캔버스 fps·카메라·다른 섹션 불변(SC-032)
- [ ] 패널 펼침 1920×1080 캔버스 ≥700px, 접기/펼치기 후 카메라 동일(SC-034)
- [ ] 60s 갱신: 3분 대기 3회(±1), 2D/숨김 0회, 복귀 즉시 1회(SC-037)
- [ ] 알람 이동 URL·초기 필터 적용, 쿼리 없는 진입 불변(SC-038)
- [ ] 활성 집계 RESOLVED·inhibited 0건, 확인됨 배지, 전력 라벨 분리, 랙 단일 상태 0건(SC-039)
- [ ] 2D 회귀·3D 형상 무변경(SC-036), High p95 ≤16.7ms 패널 열림 상태(SC-035)
