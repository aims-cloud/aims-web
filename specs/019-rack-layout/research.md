# Research: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Input**: spec.md, Figma 13:128594(+개별 랙 13:148416), @innogrid/ui@0.0.54 설치 d.ts(권위), 기존 013/016/018 구현

## R-1. Figma 판독 (fileKey PuiZBVgfA7nUCKunjFessY)

### R-1a. 전체 화면 13:128594 (1920×1080)

- breadcrumb `CMP > 자산 관리 > 랙 실장도`, 제목 "랙 실장도", LNB 자산 관리 그룹(랙실장도 활성·물리 자산·가상화 자산).
- 탭: **카드형(브라우저 탭 스타일)** — 2D 활성(흰 배경·상단 라운드·테두리, 콘텐츠와 연결), 3D 비활성(회색 배경·회색 텍스트). innogrid Tabs의 밑줄형 시각과 다르다.
- 필터 행: 분류(~160px)·장소·층·구역·열·위치(각 ~150px) Select — **라벨이 Select 내부 좌측에 인라인 표시**("분류 선택해주세요. ▾") = 설치 Select의 `label` prop 시각(ResourceUsageToolbar 선례 동일). 우측 검색창(~280px '검색어를 입력해주세요.') + 아이콘 3개(연필·PDF 문서·새로고침).
- 랙 목록: 가로 일렬(7개+, 마지막 잘림 — 가로 스크롤 필요), 랙 폭 220px·간격 ~32px. 모든 랙 헤더가 "[DCOJ]2F-Z1-01-01"로 동일(더미 — R-1c).
- 장비 배치는 랙마다 다름: 대형(~9U) 초록 host_001, 중형(3~5U) 초록 innogrid/host_008·파랑 host_001·보라 host_002, 소형 1U 보라/파랑/초록 바(텍스트 없음).

### R-1b. 개별 랙 13:148416 (220×701)

- 구조: 헤더 바(~36px, #f9f9f9 배경·테두리·이름 중앙 #525252) → 본체(좌우 레일 + 슬롯 열) → 푸터 바(~20px 회색).
- 레일: 좌우 각 ~14px, #f2f2f2 배경, U마다 작은 나사홀 사각형(#b8b8b8/#dedede 테두리).
- 슬롯: 42U, U 행 높이 일정(본체 ≈645px/42 ≈ 15px — 행 ~13px + 간격 ~2px), 빈 슬롯 = #f2f2f2 배경 + #cfcfcf 테두리.
- 장비 색(design context 추출): **초록 #1dd1a2 · 파랑 #58bbf8 · 보라 #d6a8ff**. 다중 U 장비는 중앙 흰색 장비명, 1U는 텍스트 없음(공간 부족 허용 — FR-014).
- 슬롯에 U 번호 표기 없음.

### R-1c. Figma 더미/표기 판정

| 항목 | Figma | 판정 |
|------|-------|------|
| 모든 랙 이름 동일 "[DCOJ]2F-Z1-01-01" | 랙 헤더 | 더미 — fixture는 고유 이름·ID(Clarifications 17) |
| 4번째 랙의 흰 배경+검은 테두리 블록 | 슬롯 중간 | 더미(선택/편집 중 표현으로 추정) — 구현하지 않음(클릭/선택 없음, Clarifications 13) |
| 보라 장비 텍스트 "호스트명"(밑줄) | 5번째 랙 | 더미 placeholder — fixture는 실제 이름(innogrid·host_001 등) |
| 제목/breadcrumb "랙 실장도"(공백) vs 요청·LNB "랙실장도" | 헤더 | 표기 불일치 — **menuTree 라벨·사용자 지정('랙실장도')을 따른다**(LNB와 breadcrumb 일치 우선, 사소한 차이) |

## R-2. INNOGRID UI 검증 (설치 d.ts 권위)

| 컴포넌트 | 검증 결과 | 019 사용 |
|----------|-----------|----------|
| Tabs | `labels: string[]`+`components` 병렬 배열, type 4종 — **per-tab disabled 없음**(Radix 교차분도 root props뿐). src에 커스텀 tablist 선례 0건 | **사용 불가** → semantic tablist 직접 구현(Clarifications 3, R-3a) |
| Select | react-select 래퍼 — `label`(인라인 라벨!)·`customSize`·placeholder·`isDisabled`(disabled 아님)·value는 옵션 객체 | 필터 6종 — label="분류" 등 + placeholder '선택해주세요.' |
| SearchInput | 011~018 동일 | 검색(~280px) |
| IconButton | icon union에 **'edit'·'pdf'·'refresh' 모두 존재**, tooltip·aria(PrimitiveButton passthrough) | 우측 액션 3종 — Figma asset 다운로드 불필요 |
| Loading | color/size/label | 조회 seam |
| Empty | **@innogrid/ui에 Empty/EmptyState 없음**(feedback exports 확인) | 직접 구현 — ReportEmptyState(아이콘+문구)/OptimizationEmptyState(문구 중앙) 선례 |

## R-3. 결정

### R-3a. 탭 = semantic tablist 직접 구현 (Decision, Complexity exception)

- 설치 Tabs는 개별 탭 disabled 불가(d.ts 확정) + Figma 시각도 카드형(밑줄형 innogrid Tabs와 다름).
- RackLayoutTabs: `role="tablist"` + `role="tab"` 버튼 2개(2D `aria-selected="true"`, 3D `disabled`+`aria-disabled="true"`), Figma 카드형 시각(활성 흰 배경·상단 라운드·비활성 #f2f2f2 계열). 콘텐츠 전환 없음 — 패널은 2D 하나뿐.
- Alternatives: innogrid Tabs+EmptyTabContent(기각 — 3D 탭이 클릭·전환되어 스펙 위반), Tabs+CSS 덮어쓰기(기각 — 디자인 시스템 스타일 덮어쓰기 금지).

### R-3b. 랙 렌더 = Tailwind div 직접 구현 (부재 판정)

innogrid에 랙/슬롯 대응 컴포넌트 없음(MCP·exports 대조) — 새 시각화 라이브러리·직접 SVG 금지(FR-022)이므로 flex/grid div로 구현. 구조: RackFrame(헤더+레일+슬롯 열+푸터) / RackUnitGrid(세그먼트 렌더) / RackDeviceBlock(장비 블록 — 단일 배치 공식).

### R-3c. 좌표계·U 계산 규칙 (Decision)

- **startUnit=1은 랙 최하단 U**(데이터센터 관례), 위에서 아래로 U번호 내림차순(최상단 = totalUnits). 화면 전체 단일 규칙(Clarifications 5).
- 렌더는 세그먼트 변환 순수 함수로: `buildRackSegments(totalUnits, devices)` → 상단부터 `{ kind: 'device', device } | { kind: 'empty', unit }` 목록. 장비는 점유 최상단 U 위치에서 한 번만 렌더(높이 = unitSize × U행 높이 + (unitSize−1) × 간격), 점유 범위 빈 슬롯 생성 안 함(FR-011).
- 검증 순수 함수 `sanitizeRackDevices(totalUnits, devices)`: ① 범위(1 ≤ startUnit, startUnit+unitSize−1 ≤ totalUnits) 벗어난 장비 제외 ② 겹침(점유 U 교집합) 발생 시 뒤 장비 제외 — 렌더 전 적용(FR-012, 방어). fixture 자체는 위반 없이 구성.
- 치수 상수(rackLayoutGeometry): RACK_WIDTH 220, U행 높이 13px + 간격 2px(Figma 645/42 근사 — 구현 시 시각 대조 조정), 레일 폭 14px. 화면 폭에 따라 축소하지 않음(FR-008).

### R-3d. 장비 색 = colorKey 매핑 상수 1곳 (Decision)

`DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string>` — green `#1dd1a2`, blue `#58bbf8`, purple `#d6a8ff`(Figma 추출값). CHART_COLORS 팔레트와 불일치(채도·용도 다름 — 차트 시리즈용)하고 기존 토큰에도 없어 rack 전용 상수로 정의(rackPresentation.ts 단일 관리 — Clarifications 18, raw color를 fixture 데이터에 넣지 않음). Tailwind arbitrary value로 사용하되 매핑 모듈 한 곳에만 존재.

### R-3e. 필터 = ResourceUsageToolbar 선례 + 종속 초기화 단일 관리

- Select `label` prop(인라인 라벨) + placeholder '선택해주세요.' + customSize(분류 160·나머지 150 — Figma).
- rackLayoutFilters.ts: `RackFilter { classification, place, floor, zone, row, position }`(string | null), `LOCATION_ORDER = ['place','floor','zone','row','position'] as const`, `applyLocationChange(filter, key, value)` — 해당 key 설정 + 하위 전부 null(종속 초기화 단일 관리), `optionsFor(racks, filter, key)` — 상위 선택 조건에 맞는 랙들의 고유값 파생(repository 데이터 파생 — 사용자 지시), `matchesRackFilter(rack, filter, keyword)` — AND 결합 + 검색(랙 이름·장비명 소문자 부분 일치).
- 분류 옵션도 랙 데이터에서 파생. 하위 Select는 상위 미선택 시 옵션이 전체 파생값(또는 `isDisabled`)— Figma에 비활성 시각 없음 → 옵션 파생만(상위 미선택이면 모든 랙 기준 파생).

### R-3f. 기타 확정

- 우측 액션: `IconButton icon="edit"|"pdf"|"refresh"` + tooltip('편집'/'PDF 내보내기'/'새로고침') — 편집·PDF는 no-op seam 함수(FR-017), Figma asset 다운로드 불필요(R-2).
- 새로고침: 필터·검색 상태 초기화 + toolbarKey/viewportKey 재마운트(스크롤 위치 자연 복원 — FR-018, 011~017 선례).
- empty state: RackLayoutEmptyState — 문구 중앙(OptimizationEmptyState 선례, '조건에 맞는 랙이 없습니다.').
- 라우팅: menuTree `/asset/rack-layout`('랙실장도') 존재 확인 — router pageElements/pageHandles 각 1줄만.
- Loading: 동기 fixture라 seam 수준(018 동일).

## R-4. 결정 요약

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | 탭 = semantic tablist 직접 구현 | Tabs per-tab disabled 부재(d.ts) + 카드형 시각 — Clarifications 3 허용 |
| D2 | 랙 프레임 = Tailwind div 직접 구현 | 디자인 시스템 부재 판정, SVG·라이브러리 금지 |
| D3 | startUnit=1=최하단, 세그먼트 변환·검증 순수 함수 | Clarifications 5~8, React 밖 분리(사용자 지시) |
| D4 | 장비 색 3종 Figma hex를 rackPresentation 상수 1곳에 | CHART_COLORS·토큰 불일치, Clarifications 18 |
| D5 | 필터 종속 초기화·옵션 파생 rackLayoutFilters 단일 관리 | 사용자 지시, ResourceUsageToolbar 선례 |
| D6 | 아이콘 3종 = IconButton 내장(edit·pdf·refresh) | 설치 union 확인 — asset 불필요 |

---

## R-5. API 실측 (2026-09-17, ADMIN 토큰)

전체 응답·오류 표는 [contracts/api-contract.md](./contracts/api-contract.md), 차이 결정은 [api-ui-differences.md](./api-ui-differences.md).

- **조사 범위**: OpenAPI 전체 paths 를 훑어 `랙실장도`(GET 3종)·`자산 관리`(assets·assets/ingest·virtual/hosts)·MDC·물리 자산 모니터링 태그를 대조했다. 랙 태그 밖에서 이 화면이 쓸 수 있는 조회 API 는 없었다.
- **`GET /api/v1/racks`**: 200, 랙 **1건**(`2F-27-04`). 필터 6종(`category·location·floorNo·zoneName·rowNo·positionNo`)이 UI 6종과 1:1 대응하며 **정확 일치**로 동작(실측: `zoneName=27` 0건 / `27구역` 1건). 한글 값은 percent-encoding 필수(잘못된 인코딩은 403 빈 body). **옵션·계층·keyword API 는 없다.**
- **`GET /api/v1/racks/{rackId}/layout`**: Swagger 무형식(`Map<String,Object>`) → 실측 형태를 계약으로 채택. `units[]` 는 **U 단위 점유**이고 `unitSize`·`startUnit` 이 없다. 점유 원소는 `unitId`(상세 키)·`assetName`·`assetType`·`bmcEndpointId(null 가능)`. 없는 rackId → 404 + message.
- **`GET /api/v1/racks/{rackId}/units/{unitId}/hardware`**: BMC 연동 → `{live, collectedAt, hardware:RedfishSystem}`(실측 `live:false`, `coreCount:null`). BMC 미연동 → **200 `{"success":true}`(data 없음)**. 없는 unitId → 404 + message.
- **`GET /api/v1/assets`**: 200, **빈 배열**. `Asset.unitSize`·`rackLocation` 으로 다중 U 를 보완할 수 없다(연결 키도 없음).
- **쓰기·PDF·3D**: 랙 태그에 쓰기 endpoint 없음, PDF endpoint 없음, layout 의 `placement` 는 위치 문자열뿐 → 편집·PDF·3D 제외 유지 근거.
- **권한**: 023 메모(신규 컨트롤러 ADMIN 403)와 달리 **랙실장도 3종은 ADMIN 토큰으로 전부 200** — 011/010 같은 권한 차단 없음.

## R-6. 추가 결정 요약 (2026-09-17)

| # | Decision | Rationale |
|---|----------|-----------|
| D7 | fixture repository 제거, `api/` + TanStack Query 훅 전환 | 프로젝트 표준(024/008), CLAUDE.md §9 |
| D8 | 필터·검색·옵션 전부 클라이언트 파생(무필터 목록 1회) | 옵션·keyword API 부재, 두 경로 분기 방지 (DIFF-006/008) |
| D9 | layout `units[]` → 연속 U + 동일 `unitId` 병합으로 다중 U 파생 | `unitSize` 부재, 자산 조인 키 부재 (DIFF-010) |
| D10 | `assetType → colorKey` 매핑 + gray fallback | 실측 assetType 이 `Asset.type` enum 을 벗어남 (DIFF-011) |
| D11 | 점유 슬롯 클릭 → 하드웨어 상세 Modal(alarm MessageDetailModal 패턴) | 조회 API 존재, 사용자 지시 (DIFF-013) |
| D12 | 편집·PDF 는 no-op 활성 → `disabled` | 쓰기·PDF endpoint 부재를 상태로 드러냄 (DIFF-017/018) |
| D13 | 새로고침 = 초기화 + 쿼리 무효화 | 서버 원천 전환 후 재마운트만으로는 갱신 안 됨 (DIFF-019) |

## R-7. 조회 동시성 조사 (2026-09-17, plan F)

- **TanStack Query v5(설치본)**: `useQueries` 는 `enabled` 인 쿼리를 모두 즉시 실행하며 **동시 실행 수 제한 옵션이 없다**(전역 옵션에도 없음). 제한이 필요하면 `enabled` 를 호출자가 제어하는 방식이 유일한 내장 수단이다 → 입장 큐를 feature 훅에 둔다.
- **동시성 라이브러리(p-limit 등) 도입 검토 → 기각**: 헌장 III(새 패키지는 승인 필요)·FR-022. 필요한 것은 "enabled 4개씩 열기"뿐이라 상태 큐로 충분하다.
- **가시 영역 판정**: `IntersectionObserver` 는 브라우저 표준 API 로 패키지 설치가 아니다. 가로 스크롤 컨테이너를 `root` 로 지정하면 수평 뷰포트 판정에 그대로 쓸 수 있다. 스크롤 이벤트 + `getBoundingClientRect` 폴링 대비 비용·정확도에서 유리.
- **선례**: 프로젝트 내 `useQueries` 사용처 없음(이번이 첫 도입) → 훅 이름·반환 형태는 기존 `use*Queries` 명명(008/024)을 따른다.
- **결정(D14)**: 가시 영역 기반 지연 조회 + 동시 4건 입장 큐, 장비명 검색 시 전수 보강 모드(DIFF-025).
- **결정(D15)**: 조회 전용 화면이므로 025 공통 토스트를 붙이지 않는다 — 성공 토스트 반복 노출 방지, 오류는 영역 인라인 + 재시도.


---

# 3D 확장 조사 (2026-09-22)

조사 방법: 프로젝트 소스·`package.json`·`node_modules` 실측, `http://101.79.72.52:8080/v3/api-docs`(OpenAPI 3.1.0, "AIMS Cloud Backend API v0.1.0") 전문 파싱, npm registry JSON(`registry.npmjs.org/<pkg>/latest` — npmjs.com 은 403), three.js·R3F·drei·Babylon 공식 문서(Babylon 문서 사이트는 SPA 셸만 반환해 GitHub 원문 markdown 사용), Poly Haven·ambientCG 공개 API, Sketchfab 검색 화면(브라우저 스크린샷). 수치는 조회 시점 값이며 추정치는 "미실측" 으로 표기했다.

## R-8. 현재 프로젝트 상태 — 3D 관련 코드·의존성·자산 0

| 항목 | 실측 |
|---|---|
| 프레임워크 | React 19.2.8, Vite 8.2.2, TypeScript 6.0(`target es2023`), Tailwind 4, TanStack Query 5, Zustand 5, echarts 6 |
| 3D 의존성 | 없음. `three`·`babylon`·`gltf`·`webgl` 을 import 하는 소스 0건(`canvas` 매치는 integrated-topology 의 2D HTML 캔버스/`TopologyCanvas` 컴포넌트명) |
| 3D 자산 | `.glb/.gltf/.hdr/.exr` 0개(`src`·`public`) |
| 기존 랙 코드 | `features/rack-layout`: `api/`(DTO·mapper·queries)·`hooks/`(useRackLayoutQueries·useVisibleRackIds)·`model/`(filters·geometry·validation·presentation)·`components/`(Tabs·Toolbar·Viewport·Frame·UnitGrid·DeviceBlock·HardwareModal·EmptyState)·`types/`. 좌표계 순수 함수 `buildRackSegments`·`deviceBlockHeight`, 검증 `sanitizeRackDevices`, 색 매핑 `colorKeyForAssetType` — **3D 가 그대로 재사용할 수 있는 층**이다 |
| 탭 | `RackLayoutTabs` — 3D 버튼 `disabled` 하드코딩. 상태·콜백 없음 → 활성화 시 `value/onChange` 도입 필요(R-14-1) |
| 페이지 | `RackLayoutPage` 가 `RackViewport` 하나만 렌더. 3D 패널은 같은 `filteredRacks`·`layouts`·`onSelectDevice` 를 받으면 된다 |

**결론**: 3D 는 "새 뷰 1개 추가" 로 한정된다. 데이터 계층·좌표계·상세 Modal 은 재사용하고, 새로 필요한 것은 ① 렌더러·씬 ② 범용 모델·재질 ③ 카메라·피킹 ④ 탭 상태다.

## R-9. 후보 비교 — three.js/R3F vs Babylon.js (공식 문서·registry 기준)

| 기준 | three.js + React Three Fiber(+drei) | Babylon.js(+react-babylonjs) |
|---|---|---|
| 버전·라이선스 | `three` 0.186.0 MIT / `@react-three/fiber` 9.7.0 MIT / `@react-three/drei` 10.7.8 MIT / `@react-three/postprocessing` 3.1.1 MIT | `@babylonjs/core` 9.27.1 Apache-2.0 / `@babylonjs/loaders` 9.27.1 / `react-babylonjs` 4.0.2 MIT |
| React 19 | fiber 9 peer `react >=19 <19.3`(설치 19.2.8 ✅), drei peer `react ^19` | react-babylonjs 4.0.2 peer `react >=19`, `@babylonjs/core >=8.32 <10` ✅ |
| PBR·glTF | `GLTFLoader`(examples/jsm, `three/addons`) — Draco·Meshopt·KTX2(Basis)·quantization·EXT_mesh_gpu_instancing·clearcoat/transmission 등 공식 지원. `MeshStandardMaterial`/`MeshPhysicalMaterial` | `PBRMaterial`·`PBRMetallicRoughnessMaterial`, `@babylonjs/loaders` glTF 2.0 전 확장(Draco·Meshopt·KTX2·MSFT_lod·EXT_mesh_gpu_instancing) |
| 조명·그림자·IBL·톤매핑 | `Environment`(drei, HDR/EXR/gainmap 파일 셀프호스팅), `PMREMGenerator`, ACES 등 톤매핑, `ContactShadows`/`AccumulativeShadows`(정적 장면 저비용) | `CubeTexture.CreateFromPrefilteredData`(.env/.dds), 물리 단위 조명, `ImageProcessingConfiguration`/`TonemapPostProcess`, `ShadowGenerator`(PCF/PCSS는 WebGL2) |
| 카메라·선택 | drei `OrbitControls`/`CameraControls`, R3F 포인터 이벤트(onClick/onPointerOver 를 mesh 에 선언), `Bvh`(three-mesh-bvh)·`meshBounds` 로 피킹 가속 | `ArcRotateCamera`, `scene.pick`/`PickWithRay`, 인스턴스·thin instance 피킹 지원 |
| 다수 랙·인스턴싱·LOD | `InstancedMesh`, drei `Instances`/`Merged`(GLTF 노드 인스턴스화, 유형당 1 draw call), `Detailed`(THREE.LOD), gltfjsx `--instance` | `createInstance`·thin instances(CPU 비용 0, 정적 다수), `addLODLevel`·screen coverage LOD, 인스턴스가 LOD 상속 |
| React 통합·유지보수 | 선언적 JSX 씬, React 상태(필터·선택)와 자연 결합, TanStack Query 훅을 그대로 소비. pmndrs 생태계 활발(2026-07~08 릴리스) | react-babylonjs 는 단일 메인테이너 래퍼(4.0.2, 2026-06 추정). 명령형 API 를 React 로 감싸는 부담이 크고 프로젝트 내 선례 없음 |
| 번들·트리셰이킹 | three unpacked 20.4MB, ESM 트리셰이킹 가능. addons 는 개별 import. 실제 청크 크기는 **미실측(도입 후 측정)** | core unpacked 71.3MB, `sideEffects` 다수 → 파일 단위 import 필수(문서: 인덱스 import 2.3MB → 파일 import 700KB 예시). 실측 미수행 |
| 브라우저 | WebGL2 필수(`WebGL.isWebGL2Available()` 검사 유틸 제공). WebGPURenderer 는 "still experimental", EffectComposer·ShaderMaterial 미지원 → **WebGLRenderer 채택** | WebGL1/2 자동 폴백, WebGPU 도 안정 지원. 브라우저 매트릭스는 문서에 명시 없음 |
| 디코더 셀프호스팅 | Draco/Basis 디코더가 `three/examples/jsm/libs/{draco,basis}` 에 포함 → `public/` 복사로 셀프호스팅. drei `useGLTF` 는 기본 gstatic CDN → `setDecoderPath` 로 교체 필요(FR-038) | Draco·Basis 디코더 core 에 포함, KTX2 는 `@babylonjs/ktx2decoder`. Vite 는 `vite-plugin-arraybuffer` 권고(문서). "Meshopt 는 injection 미지원" |

## R-10. 선정: **three.js + @react-three/fiber + @react-three/drei** (WebGLRenderer)

**Decision**: `three@0.186` + `@react-three/fiber@9.7` + `@react-three/drei@10.7` + `@types/three`. 후처리(`@react-three/postprocessing` — SSAO/블룸)는 **1차 제외**, 품질 검토 후 추가 검토.

**Rationale**:
1. 프로젝트가 React 19 함수 컴포넌트 + 훅 중심이라 **선언적 씬**이 필터·선택·쿼리 상태와 가장 자연스럽게 결합한다. 3D 패널이 `filteredRacks`·`layouts` props 를 받아 `<Rack3D>` 를 map 하는 구조가 2D `RackViewport` 와 대칭이다.
2. 요구 기능이 drei 에 **모두 검증된 형태**로 있다: `Environment files=`(HDRI 셀프호스팅), `useGLTF`(Draco·Meshopt·KTX2), `Instances`/`Merged`(유형당 1 draw call), `Detailed`(LOD), `OrbitControls`(범위 제한 props), `Bvh`/`meshBounds`(피킹 가속), `ContactShadows frames={1}`/`AccumulativeShadows`(정적 장면 저비용 그림자), `Preload`, `Html`(툴팁).
3. MIT 일색, 모두 2026-07~09 릴리스로 유지 활발. React 19.2 와 peer 범위 일치(단 fiber `<19.3` 상한 — React 19.3 업그레이드 시 fiber 릴리스 확인 필요, 기록).
4. Babylon 은 기능 동등 이상이나(thin instances·LOD·PBR 성숙) React 래퍼 의존이 단일 메인테이너이고, 명령형 씬 그래프를 React 상태와 동기화하는 코드를 직접 써야 해 유지보수 비용이 크다. Apache-2.0 도 문제는 없다. **대안으로 보존**.
5. WebGPU 미채택: three 문서가 experimental 로 표기하고 drei/postprocessing 이 WebGLRenderer 지향. 대상 환경(데스크톱 Chrome/Edge) 에서 WebGL2 로 충분.

**Alternatives rejected**: ① Babylon.js(위 사유) ② 순수 three.js 명령형(React 상태 동기화 코드 증가, drei 생태계 포기) ③ `<model-viewer>`/웹컴포넌트(단일 모델 뷰어라 다수 랙·인스턴싱·커스텀 피킹 부적합) ④ WebGPURenderer(experimental).

**설치 승인 필요 패키지**(Constitution III — 아직 설치하지 않음): `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three`(dev). 선택: `@react-three/postprocessing`+`postprocessing`. 도구(devDependency, 선택): `gltfjsx`(GLB→JSX·`--transform` 압축), `@gltf-transform/cli`(Draco/Meshopt/KTX2 파이프라인).

## R-11. 기술 설계 원칙 (선정 라이브러리 기준)

| 요구 | 설계 | 근거 |
|---|---|---|
| 지연 로딩(FR-038) | 3D 패널을 `React.lazy` 청크로 분리, 3D 탭 최초 진입 시 로드. three/drei 는 이 청크에만 포함 | SC-015 (2D 번들 불변) |
| 좌표 공유(FR-031) | `rackLayoutGeometry` 에 `unitToWorldY(unit, unitSize)` 등 3D 변환 순수 함수 추가 — 2D `buildRackSegments` 와 같은 `startUnit`·`unitSize` 입력 | 단일 좌표계 |
| 표현용 기본값(FR-033) | `model/rack3dDefaults.ts`(신설) — EIA-310 상수(1U 44.45mm, 내폭 482.6mm, 외폭 600mm 기본, 깊이 1000mm 기본, 랙 간격), 배치 규칙(목록 순서대로 X축 일렬) | 데이터와 분리, 범례 표기 |
| 장비 외형(FR-032) | `rackPresentation.modelKeyForAssetType(assetType)` → `'server-1u' | 'server-2u' | 'server-4u' | 'switch-1u' | 'storage-4u' | 'blank'` 등 범용 모델 키. `unitSize` 로 높이 모델 선택, 매핑 밖·로딩 실패 → `blank` | colorKey 매핑과 같은 자리 |
| 인스턴싱·LOD(FR-037) | 범용 모델 종류가 소수(≤8)이므로 drei `Merged`(GLTF 노드 → 유형당 1 draw call) + `Detailed`(원거리 = 저폴리/박스 대체 허용 — 원거리 한정) | 400 장비 목표 |
| 피킹(FR-035) | mesh `onPointerOver/onClick` + `Bvh` 또는 `meshBounds`. 선택 → 기존 `onSelectDevice(rack, device)` 호출 → `RackUnitHardwareModal` | 2D 와 동일 콜백 |
| 조명(FR-030) | `Environment files="/3d/hdri/studio_small_03_1k.hdr"`(셀프호스팅) + `directionalLight castShadow` 1개 + `ContactShadows frames={1}`, `gl={{ toneMapping: ACESFilmic }}` | drei 문서 권고(preset 은 CDN 의존 — 금지) |
| 폴백(FR-036·SC-018) | `WebGL.isWebGL2Available()` 사전 검사 → 실패 시 안내 + 2D 버튼. `Canvas onCreated` 오류 경계 | three 공식 유틸 |
| 디코더 | `three/examples/jsm/libs/draco`·`basis` 를 `public/3d/decoders/` 로 복사, `useGLTF.setDecoderPath('/3d/decoders/draco/')`, KTX2 는 `extendLoader` 로 `KTX2Loader.setTranscoderPath` | 외부 CDN 금지 |

## R-12. 자산 확보 조사 — 출처·라이선스·용량·재배포

**원칙**: CC0 최우선 → CC-BY(표기 UI 필수) → 그 외 금지. 유료·"단독 파일 재배포 금지" 라이선스는 승인 전 사용 불가(FR-041).

### R-12-1. 라이선스 실측

| 출처 | 라이선스(원문 요지) | 재배포(웹앱에 GLB/HDR 포함) | 비고 |
|---|---|---|---|
| Poly Haven (HDRI·텍스처·모델) | **CC0** — "any purpose, including commercial", "do not need to give credit", "redistribute them … even in a product you sell" | ✅ | 사이트 ToS: 로고·렌더 이미지·텍스트는 CC0 아님, 스크래핑 금지(공개 API 는 별도 약관) |
| ambientCG (PBR 텍스처·HDRI) | **CC0 1.0** — "copy, modify, distribute … even for commercial", "include the raw files in your project" | ✅ | 크레딧 선택 |
| Kenney / Quaternius | **CC0** | ✅ | 로우폴리 게임 스타일 — 사진급 목표(FR-030)에 부적합, 서버 랙 팩 없음 |
| Khronos glTF-Sample-Assets | **모델별 상이**(CC0·CC-BY-4.0·CC-BY-NC·커스텀 혼재) | 모델별 확인 | 기능 데모용, 서버 랙 없음 |
| Sketchfab CC0 / CC-BY 모델 | 업로더가 지정한 CC 라이선스 | CC0 ✅ / CC-BY ✅(저작자 표기 필수) | **브라우저 확인(2026-09-22)**: "server rack" + Downloadable + CC BY·CC0 필터로 첫 페이지 12건 이상 — "Server Rack", "Network Server Rack", "Server Racking System", "Server Rack and Console v3" 등. 개별 모델의 정확한 라이선스·폴리 수·용량은 **모델별 확인 필요** |
| Sketchfab Store **Standard** | "may not … allow others to … access the 3D asset as a stand-alone file", 웹사이트에 재배포 금지 약관 게시 의무 | ❌ (GLB 를 브라우저에 내려주는 구조와 충돌) | 사용 금지 |
| TurboSquid / CGTrader | 페이지 접근 불가(403 / 빈 응답) — 라이선스 미확인 | 미확인 | 유료 자산 존재. **승인 없이 구매·사용하지 않음** |

### R-12-2. 실제 검색 결과

| 필요 자산 | 실측 |
|---|---|
| HDRI(실내·스튜디오) | Poly Haven API `t=hdris&c=indoor` **301개**. 후보 `studio_small_03`(drei preset 과 동일 파일): 1k HDR 1,686,299B(≈1.6MB)·2k 6.4MB·4k 25MB. `.hdr`/`.exr` 1k~16k |
| 금속·타공판·플라스틱 텍스처 | ambientCG API: `metal` 40+건(Metal009·032·034·038·041A·046A/B·048A/B/C·049A·050A·052C·053C·055A·061B·062C·063, CorrugatedSteel009), `perforated` → **SheetMetal001~004**, `plastic` → Plastic006·008·010·011·012A/B·013A·014A·015A·016A·017A·018B. CC0 |
| 서버 랙·서버 glTF 모델 | Poly Haven 모델 521개 중 서버·랙·데이터센터 **0건**(`circuit_board`·`worn_metal_rack`(창고 선반)·`power_box_01` 만 인접). Sketchfab CC0/CC-BY 다수(위). Kenney·Quaternius 없음 |

### R-12-3. 자산 확보 결정

| 자산 | 결정 | 상태 |
|---|---|---|
| 환경맵 | Poly Haven `studio_small_03` **1k HDR**(1.6MB) 또는 유사 실내 스튜디오 1k. `public/3d/hdri/` 셀프호스팅 | 출처·용량 확정, 다운로드는 구현 단계 |
| 랙 프레임 재질 | ambientCG `Metal0xx`(분체도장 금속) + `SheetMetal00x`(타공 도어) 1k~2k, KTX2 변환 | 후보 확정, 선택은 시각 검토 후 |
| 범용 장비 모델 | **1순위** Sketchfab CC0 서버 랙·서버 모델을 모델별 라이선스 확인 후 채택(CC-BY 면 범례에 저작자 표기). **2순위(폴백)** 파라메트릭 자체 제작 — 19인치 규격 박스에 ambientCG 타공·금속 재질 + 베젤·LED 텍스처를 입힌 glTF(gltf-transform 로 제작). 유형별 6종: `server-1u`·`server-2u`·`server-4u`·`switch-1u`·`storage-4u`·`blank` | **미확정 — 모델별 라이선스·품질·용량 검토 과제(별도)**. 승인 없이 유료 구매 없음 |
| 랙 프레임 모델 | Sketchfab CC0 42U 랙 또는 파라메트릭 제작(프레임·레일·도어 타공판) | 동일 |
| 디코더 | three 패키지 내 `examples/jsm/libs/draco`·`basis` 복사 | 라이선스 three(MIT)/Draco(Apache-2.0)/Basis(Apache-2.0) — 확인 필요 시 파일 헤더 |

### R-12-4. 용량 예산(FR-039)

HDRI 1k 1.6MB + 랙 프레임 GLB ≤ 2MB + 장비 모델 6종 × ≤ 1MB + KTX2 텍스처 ≤ 4MB + 디코더 wasm ≈ 0.5MB → **≈ 14MB** 초기(목표 ≤ 15MB). 실측은 자산 확정 후.

## R-13. 표현용 기본값 vs 데이터 사실 (FR-033·034)

| 항목 | API 제공 여부(2026-09-22 실측) | 3D 처리 | 표기 |
|---|---|---|---|
| 랙 U 수 `totalUnits` | ✅ `Rack.totalUnits`, layout `units[]` 길이 | 데이터 사실 | — |
| 장비 점유 U(`unit`·`occupied`·`unitId`) | ✅ layout `units[]` | 데이터 사실 — `startUnit`/`unitSize` 병합(DIFF-010) 그대로 | — |
| 장비 유형·이름 | ✅ `assetType`·`assetName` | 데이터 사실(범례·툴팁) | — |
| 장비 제조사·모델 | `RedfishSystem.manufacturer/model`(하드웨어 상세 — 클릭 후, BMC 연동 시만), `Asset.manufacturer/model`(자산 API — layout 과 조인 키 없음) | 외형 결정에 **사용 안 함**(FR-032). 툴팁 텍스트로만 | — |
| 랙 물리 치수(폭·깊이·높이 mm) | ❌ 없음 | **기본값** EIA-310: 1U 44.45mm, 외폭 600mm, 깊이 1000mm | "표현용 기본값" |
| 장비 깊이·앞면 디자인 | ❌ (`Asset.unitSize` 만, 조인 불가) | **범용 모델** by `assetType`+`unitSize` | "유형별 범용 모델" |
| 랙 위치·좌표·방향 | ❌ `placement` 는 분류·장소·층·구역·열·위치 **문자열**(DIFF-021) | 목록 순서대로 X축 일렬 배치(**표현용**), 앞면만(DIFF-024) | "배치는 목록 순서" |
| 앞/뒤 면, 케이블 | ❌ | 만들지 않음 | Out of Scope |

## R-14. 기존 결정 재검토

1. **R-3a 탭(semantic tablist)**: FR-002 개정으로 per-tab disabled 필요가 사라졌다. 설치 `Tabs` 는 `labels/components` 병렬 배열·밑줄형 시각으로 Figma 카드형과 여전히 다름 → **tablist 유지**, `value/onChange` 로 전환 기능 추가. 3D 탭 `disabled` 제거.
2. **DIFF-021(3D 제외 근거)**: "기하 정보 없음" 사실은 그대로지만 결론이 바뀐다 — 제외가 아니라 **기본값·범용 모델로 대체 + 표기**(신규 DIFF-026~029).
3. **FR-022 "3D 라이브러리 설치 금지"**: FR-040 으로 대체(승인 후 도입).
4. **ui-contract §8 "Three.js/canvas/WebGL 코드 일절 없음"**: 폐기, §11 로 대체.
5. **T044(다중 랙 성능 미검증)**: 3D 성능(SC-014) 검증도 같은 제약 — 개발용 다중 랙 응답 재현 필요.

## R-15. 미해결·확인 필요

1. **범용 장비·랙 모델의 최종 출처** — Sketchfab 후보 모델별 라이선스(CC0 vs CC-BY)·폴리 수·텍스처 용량 확인 후 채택 여부 결정. 적합한 CC0 가 없으면 파라메트릭 자체 제작(폴백). **유료 구매는 승인 필요**.
2. **`@react-three/fiber` peer `react <19.3`** — 프로젝트가 React 19.3 으로 올릴 때 fiber 호환 릴리스 확인.
3. **번들 크기 실측** — 도입 후 3D 청크 크기·2D 초기 번들 불변(SC-015) 측정.
4. **다중 랙 실데이터 부재** — SC-014 성능 검증은 재현 데이터 의존.
5. **후처리(SSAO/블룸)** — 1차 제외. 시각 검토에서 부족하면 `@react-three/postprocessing` 추가 검토(EffectComposer 는 WebGLRenderer 전용).
6. **`Asset` API 와 layout 의 조인** — `Asset.unitSize`·`manufacturer`·`model` 을 layout `unitId` 와 연결할 키가 없다(2026-09-17 과 동일). 백엔드가 `assetId` 를 layout `units[]` 에 추가하면 다중 U 병합(DIFF-010)과 툴팁 정보가 데이터 사실로 승격된다 — 백엔드 요청 후보.

## R-16. clarify 세션 결정 반영 (2026-09-22)

| 항목 | 결정 | 영향 |
|---|---|---|
| 기준 장면 | 랙 20 · 장비 400 | SC-014 측정 장면. 초과분 LOD·생략 |
| 보기 방식 | 단일 장면 + 포커스 모드(랙 클릭 → 카메라 이동, 타 랙 흐림, 전체 보기 복귀) | `focusedRackId` 상태, 카메라 애니메이션 ≤1초 |
| 후면 | 360° 허용 + 범용 모델 후면(팬·PSU·포트 자리) 표시, 범례 표기 | 범용 모델 후면 형상 필요(자산 과제 B 요구사항에 추가), 케이블·커넥터 0 |
| 자산 범위 | 무료 범용 모델만(CC0 우선·CC-BY 표기·자체 제작 폴백). 유료는 품질 미달 시 별도 승인 | R-12-3 확정. R-15-1 의 "유료 검토" 는 조건부로 축소 |
| 성능·품질 | High/Standard 2단계(자동 감지 + 토글), 첫 프레임 ≤3초, High 60fps·Standard 30fps 하한 | drei `PerformanceMonitor`/`detect-gpu`(drei 의존성에 포함) 로 감지 후보 — plan 에서 확정 |

**시각 품질 기준(FR-042~048)이 자산 과제의 수용 기준이 된다** — 후보 모델은 채택 전 FR-043(전면 요소)·FR-044(후면 요소)·FR-045(재질 3종·PBR 맵)·FR-048(로고·LED 없음 또는 제거 가능) 을 만족하는지 검토표로 기록한다.


## R-17. drei API 검증 (2026-09-22, 공식 문서 drei.docs.pmnd.rs + GitHub master 소스 + camera-controls README)

계획(plan M)에서 쓰는 API 를 문서로 확인했다. **미검증 항목은 명시**한다.

| API | 확인 | 계획 사용 |
|---|---|---|
| `CameraControls` | 존재. camera-controls v3 래퍼(drei 10.5+). 모든 camera-controls 속성을 props 로 전달(`minDistance`·`maxDistance`·`minPolarAngle`·`maxPolarAngle`·`smoothTime`·`mouseButtons`·`touches`…), `makeDefault`·`regress`. ref 메서드 `setLookAt(px,py,pz,tx,ty,tz,enableTransition)`·`fitToBox(box3\|mesh, enableTransition, {padding…})`·`fitToSphere`·`setBoundary(box3)`. `smoothTime` 기본 0.25s | 포커스 모드·범위 제한·360° |
| `useDetectGPU` | 존재(경로 `/misc/detect-gpu-use-detect-gpu`). Suspense 필수, **Canvas 밖 사용 가능**. 반환은 detect-gpu `getGPUTier()` 결과(`tier`·`isMobile` 문서화). 캐시 키 전역 1개 | 품질 초기값 |
| `PerformanceMonitor` / `usePerformanceMonitor` | 존재. props `ms 250`·`iterations 10`·`threshold 0.75`·`bounds`·`flipflops`·`factor`·`step`·`onIncline`·`onDecline`·`onChange`·`onFallback`(호출 후 모니터 종료). api `{fps, factor, refreshrate, frames, averages}` | Standard 폴백(`flipflops 3`, `onFallback`) |
| `AdaptiveDpr` / `AdaptiveEvents` | 존재. R3F `performance.regress()` 연동, `pixelated` prop | 카메라 조작 중 dpr 축소 |
| `Outlines` | 존재. 부모 `mesh`·`skinnedMesh`·**`instancedMesh`** 지원. props `color`·`thickness 0.05`·`screenspace`·`opacity`·`transparent`·`angle` | hover 하이라이트(후처리 불필요) |
| `Instances`/`Instance` | 존재. per-instance `color`·`position`·`onClick`·`onPointerOver` 문서화. `limit`·`range`. CPU 오버헤드 경고(수천 개 이상은 raw InstancedMesh) | 장비 6종 인스턴싱(400개 규모 적합) |
| `Merged` | 존재(R-9). GLTF 노드 → 유형당 1 draw call | 대안 |
| `Detailed` | 존재. `distances` 자식 순서 매핑. **`Instances` 내부 동작 미문서 → 미검증** | LOD 는 랙 프레임 단위로 한정(M-4) |
| `Bounds`/`useBounds` | 존재. `refresh(obj).clip().fit()`, `moveTo`·`lookAt`, `margin`·`maxDuration`·`observe`. `to()` 는 현 문서에 없음 | 초기 프레이밍 대안(주 수단은 CameraControls.fitToBox) |
| `useProgress` | 존재. `{active, progress, errors, item, loaded, total}`, DOM 어디서나 사용 가능 | 캔버스 밖 innogrid `Loading` + % |
| `Html` | 존재. `center`·`distanceFactor`·`occlude`·`transform`·`zIndexRange`… `transform` 모드 흐림 이슈(#859) 주의 → transform 미사용 | 랙 상태·툴팁 오버레이 |
| `Select`/`useSelect` | 존재(DOM only, 박스 다중 선택) | **미사용**(다중 선택 범위 밖) |
| 의존성 | drei package.json: `camera-controls ^3.1.0`, `detect-gpu ^5.0.56`, `three-mesh-bvh ^0.8.3`, `suspend-react` | 추가 설치 불필요(drei 에 포함) |

**Decision**: 카메라는 `OrbitControls` 대신 `CameraControls` — 포커스 모드의 부드러운 `fitToBox`/`setLookAt` 전환이 내장. LOD 는 `Detailed`+`Instances` 조합이 미검증이라 **랙 프레임 단위 LOD + 장비 거리 컬링**으로 설계.

**미검증(구현 중 확인)**: `Detailed` 안의 `Instances`, detect-gpu 반환의 `fps`/`gpu` 필드, camera-controls v3 마이그레이션 세부.


## R-18. 구현 실측 정정 (2026-09-22 구현)

| 항목 | 계획 | 실측·조치 |
|---|---|---|
| 모델 자산(R-12-3) | Sketchfab CC0/CC-BY 채택 1순위 | Sketchfab 다운로드는 **로그인 계정 필요**로 자동 확보 불가. 사용자 결정(clarify Q3=A)으로 **파라메트릭 형상**을 코드로 생성(`components/three/geometry/rackFrameGeometry.ts`·`deviceGeometry.ts`). 랙 1종(totalUnits 별 캐시) + 장비 형상 4종(server/switch/storage/blank) × unitSize. 외부 모델 파일·라이선스 0. T059~T061·T063 은 미수행(해당 없음) |
| 텍스처·HDRI | ambientCG·Poly Haven CC0 | **확보** — `public/3d/hdri/studio_small_03_1k.hdr`(1,686,299 B), `textures/{painted-metal(Metal032), brushed-metal(Metal049A), perforated(SheetMetal002, opacity 맵 포함), plastic(Plastic010)}` 1K JPG 16파일. 총 8,243,835 B. `manifest.json`·`LICENSES.md` 기록 |
| GPU 티어 감지(R-17) | drei `useDetectGPU` | detect-gpu 는 벤치마크 JSON 을 **unpkg CDN** 에서 내려받아 FR-038(외부 CDN 금지) 위반 → 미사용. `WEBGL_debug_renderer_info` 렌더러 문자열 휴리스틱(내장/소프트웨어 GPU·모바일 UA → Standard) + `PerformanceMonitor onFallback` 하향 + 수동 토글 |
| LOD | 랙 프레임 `Detailed` | `Detailed` 대신 카메라-장면 거리 임계(High 12m / Standard 6m)로 **세부 파트(레일 홀·베이 손잡이·포트·전원 버튼) InstancedMesh 의 visible 토글**. 인스턴싱과 충돌 없음 |
| 인스턴싱 | drei `Instances`/`Merged` | 재질별 병합 지오메트리 + `InstancedMesh` 직접 관리(`setMatrixAt`·`setColorAt`). 랙 20·장비 400 장면 = **draw call 54**. hover/click 은 섀시·베젤 파트의 `instanceId` 로 해석. 포커스 시 타 랙은 인스턴스 색 어둡게(InstancedMesh 는 인스턴스별 불투명도 미지원) |
| R3F Canvas 측정 | — | 컨테이너 최초 측정 누락으로 렌더러 미생성(300×150) 실측 → 표시 시 `resize` 이벤트 폴링(≤10회·100ms) |
| 3D 데이터 조회 | 2D 큐 결과 소비 | `useVisibleRackIds` 는 hidden 2D 뷰포트에서 관측 불가 → 3D 탭 활성 시 `loadAll` 로 전체 layout 조회(DIFF-025 큐·동시 4건 재사용) |
| 렌더 루프 | `frameloop` | `visible ? 'always' : 'never'` — 2D 탭에서 프레임 0 확인. 리소스는 dispose 하지 않아 복귀 비용 0(카메라 유지) |
| 성능(SC-014) | High ≤16.7ms / Standard ≤33ms | GTX 1050 Ti, 20랙·400장비: High p95 16.8ms, Standard p95 16.8ms(60fps 상한). 첫 프레임 캐시 후 0.4s, 최초 3.0s(100Mbps 스로틀 미측정) |
| 브라우저 제약 | — | 백그라운드 탭에서 rAF 정지 + 탭 discard/reload 로 검증 세션 소멸 → 전면 창에서만 측정 가능 |

### R-12-6. 확보 자산 최종표 (SC-017)

| 경로 | 출처 | 라이선스 | bytes |
|---|---|---|---|
| `/3d/hdri/studio_small_03_1k.hdr` | Poly Haven studio_small_03 | CC0 | 1,686,299 |
| `/3d/textures/painted-metal/{color,normal,roughness,metalness}.jpg` | ambientCG Metal032 1K | CC0 | 1,452,980 |
| `/3d/textures/brushed-metal/{color,normal,roughness,metalness}.jpg` | ambientCG Metal049A 1K | CC0 | 1,088,891 |
| `/3d/textures/perforated/{color,normal,roughness,metalness,opacity}.jpg` | ambientCG SheetMetal002 1K | CC0 | 2,830,437 |
| `/3d/textures/plastic/{color,normal,roughness}.jpg` | ambientCG Plastic010 1K | CC0 | 1,184,328 |
| 랙·장비 형상 | 코드 생성(파라메트릭, EIA-310 기본값) | 프로젝트 소스 | — |

CC-BY 자산 없음 → 범례 attribution 비어 있음. 유료 자산 구매·사용 없음.


## R-19. 2차 개정 — 투박함의 원인 분석과 조치 (2026-09-22)

사용자 지적("장비가 투박해 보임")을 형상·비율·재질·조명 4축으로 나누어 1차 구현(`screenshots/3d/2026-09-22_01~06`)을 분석했다.

| 축 | 1차 원인 | 조치(2차) |
|---|---|---|
| 형상 | 섀시·베젤·트레이가 모두 날카로운 `BoxGeometry`. 트레이는 얇은 판 하나(손잡이·버튼 없음). 포트는 표면에 붙인 얇은 사각(깊이 0). 레일은 평판, 포스트는 단일 각재, 캐스터는 원통 하나 | `RoundedBoxGeometry`(three addons, 추가 의존성 없음)로 섀시·베젤·트레이·PSU·핸들 모서리 둥글림. 트레이 = 캐리어 + 래치 손잡이 + 해제 버튼 + 무점등 LED 슬릿 2 + 통풍 슬릿. `portRecess()` = 플라스틱 프레임 + 8mm 깊이 dark 구멍 + 안쪽 걸림쇠 슬릿. 레일 = L-프로파일(세로판+플랜지) + 브래킷 3단 + 볼트 머리. 포스트 안쪽 플랜지. 캐스터 = 바퀴 + 축 + 브래킷 + 레벨링 풋. 플린스 통풍 띠, 상판 타공, 측판 이음새 |
| 비율 | 이어 폭·트레이 간격·포트 크기는 EIA 근사였으나 돌출 깊이가 모두 1~2mm 라 정면광에서 평면처럼 보임 | 트레이 돌출 4→9mm, 손잡이 +12mm, 포트 리세스 −8mm, PSU 리세스 10mm, 팬 프레임 6mm — 근접에서 실루엣이 생기도록 깊이 방향 변화를 3배 이상 |
| 재질 | 5종 재질 자체는 맵 보유(FR-045 충족). 다만 밝은 배경(#eceef1) 위에서 어두운 도장(#3a3e45)이 저대비로 뭉개짐 | 도장 틴트 `#454a53`, 플라스틱 `#272b30` 로 한 단계 밝게. 배경을 차콜로 내려 상대 대비 확보. 브러시드 금속은 유지(림 라이트 반사 담당) |
| 조명 | 방향광 1 + 헤미스피어 0.15 + IBL 0.65 — 밝은 배경에서 그림자면이 배경과 동일 명도 | 키(전면 우상 1.35/1.1) + 필(전면 좌하 0.45, 냉색) + 림(후면 상단 0.6, 청색) + 헤미스피어 0.35, IBL 0.55, exposure 1.15, fog 12~40m. 바닥 `#2c3038`(배경 `#1b1e24` 보다 밝음)로 실루엣 하단 경계. bloom 미사용(형태 가림 금지) |

**기타 결정**
- 배경은 씬 전용 상수 `SCENE_BACKGROUND` 하나로 호스트 div 배경과 `<color attach="background">` 를 묶어 캔버스 생성 전 깜빡임을 막는다. 페이지 테마·innogrid 토큰은 건드리지 않는다.
- 상시 범례(`Rack3dLegend`) 제거 → `Rack3dToolbar`(1줄) + `Rack3dHelpModal`(innogrid `Modal`, `CronHelpModal` 패턴) + 칩 `Tooltip`. innogrid `IconButton` 아이콘 union 에 help/info 가 없어 텍스트 `Button` "도움말" 사용(접근 가능한 이름 확보).
- 캔버스 높이: 상위 `MainContent` 가 `overflow-y:auto` 로 고정 높이를 주지 않아 `flex-1` 이 늘지 않았다(1차 실측 418px). `useAvailableHeight` 가 호스트 top→뷰포트 하단 거리를 ResizeObserver + resize 로 계산해 `style.height` 로 준다(동적 값이므로 inline style 예외).
- 카메라 프레이밍은 `framed` ref 로 최초 1회·`resetToken`·랙 수 변화에만 실행. `size` 는 "300×150 기본 캔버스 → 실제 크기" 전이 감지에만 사용한다.
- 외부 자산 추가 없음(형상은 코드 생성, 텍스처는 R-12-6 그대로). 라이선스 변동 없음.

**실측(2026-09-22, GTX 1050 Ti, Chrome 152, 캔버스 1572×504)**
- 버그 발견·수정: `RoundedBoxGeometry` 는 non-indexed 여서 indexed Box/Cylinder 와 `mergeGeometries` 가 실패("index attribute exists among all geometries, or in none") → painted(섀시)·brushed detail 버킷이 통째로 사라졌다. `mergeVertices` 로 인덱스화해 해결.
- 조명 튜닝은 살아 있는 탭에서만 유효했다(백그라운드 탭은 rAF 정지 → 변경이 렌더에 반영되지 않아 오판). 최종: IBL 0.3 · 키 0.8/0.7 · 프론트 필 1.0(정면 낮은 각) · 림 0.5 · 헤미 0.3 · 노출 1.15 · 바닥 `#1a1c21`.
- 기준 장면 20랙·400장비(High, 그림자): draw call 139(1차 54), 삼각형 8.75M(1차 521k), 10초 궤도 회전 600프레임 avg 16.67ms · **p95 16.8ms(60fps 유지)**. 랙 1개: 66 call · 82k tri. 3D 탭 클릭→렌더러 0.45s(캐시)/2.2s(최초).
- 도움말: Modal 4섹션 표시, Esc 닫힘, 닫힌 뒤 툴바 28px 1줄, 정적 문구 DOM 0건, 대체 표현 배지 19개 유지.
- 높이: 1920×855 뷰포트에서 캔버스 418 → 504~560px(툴바 28px). 상위 컨테이너 위 220px 삽입 시 호스트 506→360(최소값), 캔버스 504→358, aspect 3.12→4.39 갱신, 카메라 위치·타깃 불변, 제거 시 복원. 창 자체 리사이즈는 최대화 창이라 도구로 바꿀 수 없어 이 방식으로 대체(작은 창 실기기 확인은 남음).

**남은 품질 제약**(2차 후): 파라메트릭 형상이라 실제 제품 수준의 곡면·각인·라벨은 없다(의도적 — FR-048). 노멀 맵은 표면 재질용이며 트레이·포트의 미세 챔퍼는 형상 폴리곤으로만 표현된다. 기준 장면 삼각형 수는 1차 521k → 8.75M 으로 크게 늘었다(소형 파트 rbox segments 1·나사 8각 적용 후 재측정 **5.03M**, 139 call, p95 16.8ms 유지). 내장 GPU 에서는 Standard 티어(LOD 6m·dpr≤1)로 자동 전환되며, 필요 시 LOD 거리를 더 줄이는 것이 다음 조정 지점이다. 바닥·상판 등 수평면이 여전히 수직면보다 밝다(HDRI 상부 광원 특성) — 정면 필로 보완했으나 전면 베젤 대비는 실물보다 낮다.


# Phase 3 조사 — 3D 운영 정보 패널 (2026-11-19)

**방법**: `/v3/api-docs` 전문 다운로드(2026-11-19, 579KB) + 컴포넌트 스키마 전수 검색 + `src/` 코드 조사. **실측 없음** — 모든 endpoint 가 Bearer 필수(미인증 403)이며 이 세션에 계정이 없다. 아래 "문서" 는 OpenAPI 기재, "실측(09-17)" 은 2026-09-17 ADMIN 토큰 실측을 인용한 것이다. 실측이 필요한 항목은 R-27 에 모았다.

## R-20. 랙 API 3종 재확인 (조사 1·4·5)

| endpoint | 2026-09-17 계약 대비 | Phase 3 에서 쓰는 필드 |
|---|---|---|
| `GET /racks` | 스키마 동일(`Rack` 12필드) | `powerCapacityKw`(랙 전력 **용량**), `totalUnits`, 위치 6필드 |
| `GET /racks/{id}/layout` | `ApiResponseMapStringObject` 무형식 — 실측 형태(`usedUnits`·`freeUnits`·`powerCapacityKw`·`units[]`) 유지 가정 | `units[].occupied/unitId/assetType/bmcEndpointId`, `usedUnits`·`freeUnits`(대조용) |
| `GET /racks/{id}/units/{unitId}/hardware` | `UnitHardware{live, collectedAt, hardware: RedfishSystem}` 동일 | `live`, `collectedAt`, `hardware.health`, `hardware.powerState`, `hardware.hostName`, `hardware.endpointId` |

- **powerCapacityKw 의미(조사 4)**: 이름·단위(kW)·실측값 `0.0`·`Rack` 스키마상 정적 속성(createdAt 과 동급) → **정격 용량**. 소비 전력 필드는 `Rack`·layout 어디에도 없다. 0.0 은 "미입력" 일 가능성이 높지만 서버가 0 을 돌려주므로 **0 으로 표시 + "서버 값"** (FR-056).
- **사용 U·가용 U 파생(조사 5)**: layout `units[]` 의 `occupied=true` 개수 = 사용 U(슬롯 집계). 실측(09-17) 랙 1건: 점유 9 U, `usedUnits`·`freeUnits` 와 일치 여부는 당시 기록에 없음(DIFF-012 가 미사용 처리). 가용 U = `totalUnits − 사용 U`. 결정: **슬롯 집계를 권위값**, 서버 `usedUnits/freeUnits` 는 대조 후 불일치 시 표기(FR-053). 장비 수 = DIFF-010 병합 후 `devices.length`(`excludedUnitCount` 는 별도 경고 유지).
- **health/powerState 값 집합**: 실측(09-17) `health:"OK"`, `powerState:"On"` 1건뿐. Redfish 표준 `Health` enum 은 `OK|Warning|Critical`, `PowerState` 는 `On|Off|PoweringOn|PoweringOff` 이나 **이 서버가 표준값을 그대로 전달하는지 미확인** → 매핑 표는 표준 3값만 두고 그 외는 `unknown`(원문 병기).

## R-21. 센서 최근값 — 랙/장비 단위 API 부재 (조사 2·7)

| 후보 | 문서 | 판정 |
|---|---|---|
| `GET /monitoring/physical/{serverId}` (태그 물리 자산 모니터링) | summary·description **공백**, 응답 `ApiResponseObject`(무형식), `serverId: string` 의미 미기재 | **형태·키 미상** — 실측 전 사용 불가(R-27-2) |
| `GET /monitoring/physical/temperature/trend`, `/power/trend` | `mdcId?`·`from*`·`to*`, 응답 무형식 | MDC 단위 **추세**. 랙/장비 식별자 없음 → 최근값 용도 부적합 |
| `GET /scheduler/nodes/{nodeId}` (태그 스케줄러) | `NodeResponse`: `powerWatts`·`powerCapacityWatts`·`temperatureCelsius`·`gpuTemperatureCelsius`·`gpuPowerWatts`·`thermalState`·`powerSource`(string) 등 27필드. **수집 시각 필드 없음**, 단위는 필드명(W·°C)으로만 | **노드 단위 최근값 1건 후보**. `nodeId` 와 랙 `unitId` 연결은 R-22 |
| `GET /monitoring/resource-explorer/node/{nodeId}/gpu/devices/{gpuId}/summary` | `fanSpeedPercent`·`temperatureCelsius`·`powerWatts` | **GPU 장치** 단위. 서버 팬 속도 아님 |
| `GET /monitoring/resource-explorer/node/{nodeId}/system/info` | `hostname`·`collectStatus`·`lastCollectedAt` | 센서 아님. **hostname ↔ Redfish hostName 대조 후보**(R-22) |

결론: **"온도·팬 속도 등 센서 목록" 을 제공하는 랙/장비 API 는 없다.** 가능한 최대치는 노드 연결이 확정될 때 `NodeResponse` 의 온도 1종·전력 2종(수집 시각 없음)이다. 팬 속도는 서버에 대해 **미제공** 확정.

## R-22. 센서·알람 ↔ 랙/장비 연결 식별자 (조사 3, spec B-1)

| 측 | 식별자 | 비고 |
|---|---|---|
| 랙 layout | `rackId`(int64), `unitId`(int64), `bmcEndpointId`(string, 실측 `"aio01"`) | |
| Redfish hardware | `endpointId`(실측 `"aio01"`), `hostName`(실측 `"XCC-7D76-J90205WB"`), `serialNumber` | |
| 자산 | `assetId`(int64) — layout 과 조인 키 없음(DIFF-010·028), 실측 `/assets` 빈 배열 | 제외 |
| 스케줄러 노드 | `nodeId`(string) | 형식 미기재 |
| 자원 탐색기 노드 | `nodeId`(string), `name`, `alias`, `ipAddresses[]` (`/resource-explorer/mdc/nodes`) | 008 실측에서 nodeId = 호스트명 형식이었는지 008 문서 확인 필요 |
| 알람 이력 | `resourceType: node\|vm\|gpu`, `resourceId`(string, "트리 resourceId") | 알람 feature 실측(09-15) `resourceId` 필터 200 |

- **어느 문서에도 `unitId`/`bmcEndpointId` → `nodeId` 대응이 없다.** 후보 가설: ① `bmcEndpointId`(`aio01`) ≈ 노드 이름(`aio-01`, layout `assetName`) ② Redfish `hostName` ≈ `system/info.hostname`. 둘 다 **가설** — 프론트가 문자열 정규화로 매칭하면 FR-060 "임의 매칭 금지" 위반.
- 결정: 연결은 **서버가 명시적 키를 제공할 때만** 활성화한다. 백엔드 요청(R-27-1): layout `units[]` 에 `nodeId`(또는 `resourceId`) 추가. 제공 전 센서·소비 전력·알람 섹션은 `unavailable`("대상 연결 정보 미제공").
- **알람 추가 제약**: alarm feature 헤더 주석(ALARM DIFF-031)대로 2026-09 실측에서 알람 endpoint 가 ADMIN 토큰으로도 403 이었다. 연결 키가 생겨도 권한 문제가 남는다(R-27-3).

## R-23. 전체 랙 운영 요약 집계 API (조사 6, spec B-3)

- 랙 집합 단위 용량·상태·전력 집계 endpoint 없음. 유사 집계는 `physical-root/summary`(MDC·호스트 수·Running/Error 카운트, 역할 기준)·`mdc/summary` 뿐이며 **랙과 무관**(노드 상태 `RUNNING|PENDING|STOP|ERROR` 는 health 가 아님).
- 결정(사용자 설계 원칙 "요약 API 없으면 모든 랙 상세 호출 금지"): **선택 없음 단계는 레이아웃 파생값만**(랙 수·U 합계·장비 수·유형 분포 — 3D 탭은 이미 `loadAll` 로 전체 layout 을 가진다). **상태 4단계 집계는 랙 선택 단계에서만** 그 랙 장비에 대해 조회하고, 선택 없음 단계는 이미 캐시된 랙의 집계만 합산해 "n/N 랙 조회됨" 으로 표시한다. spec FR-062·US10-1 과의 차이는 DIFF-036 에 기록하고 spec 에 개정 주석을 단다.

## R-24. 수집 시각·단위·상태 enum (조사 7)

| 원천 | 수집 시각 | 단위 | 상태 enum |
|---|---|---|---|
| hardware | `collectedAt`(date-time) + `live`(boolean) | — | `health`·`powerState` 자유 string |
| `scheduler/nodes/{id}` | **없음** | 필드명 내재(W·°C·%·Bps) | `thermalState`·`powerSource` 자유 string |
| alarm histories | `occurredAt`(date-time) | — | `level INFO\|WARNING\|CRITICAL`, `status OPEN\|ACKNOWLEDGED\|RESOLVED`, `source POLICY\|SYSTEM\|EXTERNAL\|EVENT`, `inhibited boolean` |
| `node/{id}/system/info` | `lastCollectedAt`, `collectStatus`(NOT_CONFIGURED/UNAVAILABLE 문서) | — | — |

- 데이터 신선도 모델: `fresh`(live=true) / `stale`(live=false + collectedAt) / `unavailable`(data 없음·미연동·미제공) 에 **`unknown`(값은 있으나 수집 시각 미제공 — scheduler 노드)** 을 추가한다. 권장 3값만으로는 수집 시각 없는 값을 `fresh` 로 꾸미게 되어 FR-063 위반(data-model §24).

## R-25. 재사용 가능한 기존 자산 (조사 8)

| 필요 | 재사용 | 위치 |
|---|---|---|
| 알람 조회·DTO·파라미터 | `fetchHistories(HistoryListParams)`, `AlarmScopeParams{resourceType, resourceId}` | `features/alarm/api/alarmApi.ts` L232~L275 |
| 알람 레벨 라벨·배지 | `AlarmLevelBadge`(Badge error/warning/important), `LEVEL_LABELS` | `features/alarm/components/AlarmLevelBadge.tsx`, `model/labels.ts` |
| 알람 뷰모델 | `AlarmHistoryItemViewModel` — **`status`·`inhibited` 미매핑** → 알람 mapper 에 2필드 추가(가산적 변경) | `features/alarm/api/alarmMapper.ts` L233 |
| feature 간 import 선례 | resource-explorer → `features/alarm/components/AlarmHistoryPanel` 직접 import | `NodeOverview.tsx` L5 |
| 알람 화면 scope | `AlarmHistoryPanel scope={{roleName, resourceType:'node', resourceId}}` + `initialHistoryQuery(today, policyId, scope)` | `AlarmHistoryPanel.tsx` L67 |
| 60초 자동 갱신 | 페이지 `setInterval` + `document.visibilityState==='hidden'` 스킵, `AUTO_REFRESH_INTERVAL_MS=60_000` | `ResourceExplorerPage.tsx` L159~182 |
| 갱신 실패 시 이전 값 유지 | `useWidgetQuery`·`deriveWidgetStatus`·`isStale`, `StaleBadge` 문구 "마지막 갱신 HH:mm · 갱신 실패" | `shared/hooks/useWidgetQuery.ts`, `shared/model/widgetStatus.ts` |
| 날짜 포맷 | `formatHistoryDateTime`(`YYYY-MM-DD HH:mm:ss`) | `shared/api/historyMapper.ts` L79 |
| 경과 시간("n분 전") | **없음** → rack-layout `model/` 순수 함수 신설(Date 주입, 현재 시각 생성은 훅에서) | — |
| 상태 배지 규약 | `Record<Enum, BadgeProps['color']>` + labels 맵을 `model/` 에 | `diagnostics-scheduler/.../SchedulerStatusBadge` 선례 |
| 키-값 표 | `RackKeyValueTable`(Modal 에서 사용 중) | `features/rack-layout/components/RackKeyValueTable.tsx` |
| 하드웨어 조회 | `useUnitHardwareQuery` → `{status:'live'\|'snapshot'\|'not-connected', detail}` | `hooks/useRackLayoutQueries.ts` L213 |
| innogrid 컴포넌트(설치 0.0.54 d.ts) | `Badge color 7종`, `MultiAccordion{components:[{label,component}]}`, `Progress{value,color}`, `Skeleton`, `Tooltip`, `Button`, `IconButton`, `Modal` | `node_modules/@innogrid/ui/dist/components/*` |

- **경계 결정**: 알람 **조회·타입·배지** 는 `features/alarm` 에서 import(선례), **활성 판정·대상 매핑** 은 rack-layout `model/` 순수 함수. 공통 `shared/` 로 옮기지 않는다(두 feature 만 쓰며 CLAUDE.md "도메인 전용 코드는 shared 금지").

## R-26. 기존 3D 코드 상태 — Phase 3 가 손대는 지점

- `RackLayoutPage` 가 `selectedUnit`(Modal)·`activeTab`·`layouts(loadAll when 3d)` 를 소유. `Rack3dPanel` 이 `focusedRackId` 를 지역 소유 → Phase 3 는 **선택 모델을 페이지로 승격**(`selectedTarget`)하고 `focusedRackId` 를 그 파생으로 바꾼다.
- `DeviceInstances` 클릭 → `onSelect` → 페이지 `handleSelectDevice` → Modal. FR-052a 에 따라 3D 경로만 **패널 전환**으로 바꾸고 2D 경로는 유지.
- **기존 결함**: `Rack3dPanel.tsx` L123~135 `Rack3dToolbar` 렌더가 주석 처리되어 도움말·품질 토글·전체 보기가 UI 에 없다(`Rack3dHelpModal` 은 렌더되나 opener 없음). Phase 3 의 패널 접기·"전체 보기" 는 툴바에 들어가므로 **툴바 복원이 선행 과제**(T117 후보).
- `useAvailableHeight` 는 캔버스 호스트에 적용 → Phase 3 는 **워크스페이스 행(캔버스+패널)** 에 적용하고 패널은 같은 높이에서 내부 스크롤.
- `hidden` 토글 유지(언마운트 금지) — 패널 조회 결과도 2D 전환 시 보존(US10-10).

## R-27. 실측·백엔드 확인 필요 (plan 착수 조건 — 구현 차단 항목은 ★)

| # | 항목 | 차단 범위 |
|---|---|---|
| R-27-1 ★ | layout `units[]` ↔ 노드/알람 `resourceId` 연결 키(백엔드 선행: `nodeId` 필드 추가 또는 대응표 API) | 센서·소비 전력·알람 섹션 — 제공 전 `unavailable` 로 구현 |
| R-27-2 | `GET /monitoring/physical/{serverId}` 응답 형태·`serverId` 의미 실측 | 센서 섹션 대체 원천 후보 |
| R-27-3 | 알람 endpoint 권한(09-15 ADMIN 403) 재확인 | 알람 섹션 |
| R-27-4 | `health`·`powerState` 실제 값 집합(장비 다수) | 매핑 표 — 미확인 값은 `unknown` 으로 안전 |
| R-27-5 | layout `usedUnits/freeUnits` 와 슬롯 집계 일치 여부 | 불일치 표기 동작 확인만 |
| R-27-6 | `scheduler/nodes/{id}` 수집 시각 부재 → 백엔드에 `collectedAt` 추가 요청 | freshness `unknown` 표시 |

비차단 항목(2·4·5)은 기본 구현 후 실측 시 매핑 표만 갱신한다.
