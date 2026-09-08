---

description: "Task list for 024-integrated-topology"
---

# Tasks: 통합 토폴로지 (UI + API 연동)

**Input**: Design documents from `/specs/024-integrated-topology/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api-contract.md, contracts/ui-contract.md, api-ui-differences.md, quickstart.md

**Tests**: 테스트 러너 없음(package.json scripts: dev/build/lint/preview). 자동 테스트 태스크는 생성하지 않는다. 검증은 `npm run lint`·`npm run build` + quickstart S1~S8 수동 시나리오. **경계 사례 fixture는 `specs/…/fixtures/*.json`(문서)로만 두고 DevTools 응답 오버라이드에 사용한다. `src/`에는 fixture·fallback을 넣지 않는다(FR-031).**

**Organization**: 사용자 요청 13단계를 사용자 스토리 단위 phase로 배치했다. 1→Phase 1, 2·3→Phase 2, 7·11(배포영역·상태)→US1, 4·6→US2, 5→US3, 7(토글)→US4, 9·10→US5, 8→US6, 12·13→Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·의존 없음 → 병렬 가능
- **[Story]**: US1~US6 (spec.md)
- 모든 경로는 저장소 루트 기준

## Path Conventions

feature 루트 `src/features/integrated-topology/` (이하 `FT/`), 페이지 `src/pages/`, 라우터 `src/app/router.tsx`, 문서 `specs/024-integrated-topology/`.

---

## Phase 1: Setup (계약·캡처·인증 확인) — 사용자 단계 1

**Purpose**: 구현 전 근거 재확인. 코드 변경 없음.

- [X] T001 Swagger 재확인: `curl -s http://101.79.72.52:8080/v3/api-docs`로 태그 `통합 토폴로지` 8 endpoint·스키마가 `specs/024-integrated-topology/contracts/api-contract.md` §0~§3과 일치하는지 대조하고, 차이가 있으면 `specs/024-integrated-topology/api-ui-differences.md`에 DIFF-021부터 추가한다
- [X] T002 [P] 캡처 판독 재확인: Figma 1:33121·425:77843 스크린샷을 `specs/024-integrated-topology/contracts/ui-contract.md` §5·§7 규격과 대조하고 누락 요소(노드 헤더 구성, 그룹 박스, 컨트롤 4종, 미니맵)를 ui-contract에 보정한다
- [X] T003 [P] 공통 인증 확인: `src/shared/api/index.ts`·`httpClient.ts` export(`apiClient.get`, `ApiError`, `RequestOptions.params/signal`)와 `src/features/alarm/api/alarmQueries.ts`의 `shouldRetry`·에러 분류 선례를 읽고, 토큰·refresh·logout을 feature에서 다루지 않음을 `specs/024-integrated-topology/research.md` R-03에 체크 표시한다
- [X] T004 [P] 경계 사례 fixture 작성(문서 전용): `specs/024-integrated-topology/fixtures/topology-boundary.json`(동명 프로젝트 2개·같은 VM 다중 포트·`ports:[]`·`gatewayIp:null`·`mtu:0`·`shared:false`·`staticRouteCount:0`·미지 VM status `"RESIZE"`·host `state:"down"`·routersWithoutGateway/unconnectedNetworks/externalNetworks/projectsWithoutVm 각 1건 이상), `topology-empty.json`(모든 배열 빈 값), `topology-broken.json`(`networkLayer.projects` 누락), `deploy-zones-unconfigured.json`(`configured:false`), `deploy-zones-empty.json`. quickstart S7·경계 검증에서 DevTools 오버라이드로만 사용

---

## Phase 2: Foundational (DTO·API·Query·mapper·식별 모델) — 사용자 단계 2·3

**Purpose**: 모든 스토리가 의존하는 데이터 계층. 완료 전 US 착수 금지.

- [X] T005 도메인·상세·그래프 타입 정의 `FT/types/topology.ts` — data-model.md §1~§4 그대로(`DeployZone`, `VmStatus`/`ResourceStatus`/`HostState` 3종 분리, `TopologyTree`…`Vm`, `NetworkDetail`…`HypervisorDetail`, `TopologyDetail` union, `DisplayNode`/`DisplayEdge`/`DisplayGroup`/`GraphModel`, `LayoutResult`, `LayerVisibility`, `Selection`)
- [X] T006 DTO + fetch 함수 `FT/api/topologyApi.ts` — api-contract §1~§3의 `*Response` 인터페이스(전 필드 optional, 파일 상단 `// TOPOLOGY-API-UI-DIFF-012` 주석으로 Swagger NetworkNode 미사용 근거), `BASE='/api/v1/topology'`, `fetchDeployZones(signal)`, `fetchTopologyTree({deployZone}, signal)`(`params:{deployZone}` — `// TOPOLOGY-API-UI-DIFF-006`), `fetchNetworkDetail/fetchRouterDetail/fetchProjectDetail/fetchServerDetail(id)`, `fetchHypervisorDetail(hostname)` — path는 `encodeURIComponent`. `apiClient.get<T>` 사용, ports/{id}는 만들지 않음(`// TOPOLOGY-API-UI-DIFF-014`)
- [X] T007 mapper `FT/api/topologyMapper.ts` — `MappingError(field, reason)`(alarm 선례), `mapDeployZones`(name 문자열·configured boolean 필수), `mapTopologyTree`(필수 구조: `networkLayer.projects`·`computeLayer.zones`·`projectsWithoutVm` 배열, 노드 id/name(zone·host는 name), subnets/ports 배열; `0`/`false` 보존, `undefined`와 구분; `externalGateway` null/부재→null; `externalNetworks[]` 항목 네트워크 형태 검증 실패→MappingError), `mapNetworkDetail/mapRouterDetail/mapProjectDetail/mapServerDetail/mapHypervisorDetail`(배열 필드 부재→MappingError). 상태 문자열은 원문 보존 후 T012 매핑 함수로 변환
- [X] T008 query keys·에러 분류 `FT/api/topologyQueries.ts` — `topologyKeys{all, deployZones, tree(deployZone), detail(kind, resourceId)}`, `shouldRetry`(401/403/404 무재시도, 그 외 1회), `classifyTopologyError(error): 'forbidden'|'not-found'|'network'|'server'|'contract'|'unknown'`(MappingError→contract), `topologyErrorMessage(error)` 한국어 문구(api-contract §5)
- [X] T009 [P] `FT/hooks/useDeployZonesQuery.ts` — `useQuery({queryKey: topologyKeys.deployZones, queryFn: ({signal}) => fetchDeployZones(signal).then(mapDeployZones), retry: shouldRetry})`
- [X] T010 [P] `FT/hooks/useTopologyTreeQuery.ts` — 인자 `(deployZone: string | null, enabled: boolean)`, key `topologyKeys.tree(deployZone ?? '')`, `enabled: deployZone !== null && enabled`, `refetchInterval` 없음, 반환에 `refetch`·`isFetching` 노출. 파일 주석: 표시 토글은 key/enabled에 포함하지 않음(FR-017), `// TOPOLOGY-API-UI-DIFF-006`
- [X] T011 [P] `FT/hooks/useTopologyDetailQuery.ts` — 인자 `Selection | null`; kind별 fetch/map 분기(network/router/project/vm/host), `enabled: selection !== null && DETAIL_KINDS.has(kind)`(gateway·zone 제외 — `// TOPOLOGY-API-UI-DIFF-014`), `staleTime: 30_000`, `retry: shouldRetry`, 반환 `TopologyDetail | undefined`
- [X] T012 상태 표현 `FT/model/statusPresentation.ts` — `toVmStatus(raw)`(ACTIVE/SHUTOFF/PAUSED/기타→unknown, 기본값 ACTIVE 금지 `// TOPOLOGY-API-UI-DIFF-019`), `toResourceStatus(raw)`(ACTIVE/DOWN/ERROR/기타), `toHostState(state, status)`(`// TOPOLOGY-API-UI-DIFF-020`), 각 `presentXxx(): {text, tone:'good'|'neutral'|'warning'|'error'}`, `adminStateText(bool|undefined)`, Badge color 매핑 `resourceBadgeColor`(`// TOPOLOGY-API-UI-DIFF-017`), 톤→점 클래스 맵(`bg-status-good`/`bg-gray-200`/`bg-status-warning`/`bg-red-500`)
- [X] T013 그래프 식별 모델 골격 `FT/model/graphModel.ts` — `displayNodeId(layer, pathSegments[])` 조합 함수, `DisplayNode` 생성 헬퍼(`resourceId`와 `id` 분리 `// TOPOLOGY-API-UI-DIFF-009`, zone/host는 name `// TOPOLOGY-API-UI-DIFF-010`), `buildGraphModel(tree, visibility): GraphModel` 시그니처와 빈 구현(T014·T018에서 채움), 간선 생성 헬퍼(배열 관계만, 이름 매칭 금지 주석)

**Checkpoint**: `npm run build` 통과. 훅 3종·매퍼가 타입 안전하게 컴파일된다.

---

## Phase 3: US1 배포영역 및 초기 조회 (P1) 🎯 MVP — 사용자 단계 7(Select·새로고침)·11(상태)

**Goal**: 실제 API로 배포영역·토폴로지를 조회하고 로딩·빈 목록·미설정·오류·빈 데이터를 구분 표시한다. 그래프는 아직 텍스트 요약(노드 수)로 대체 가능.

**Independent Test**: quickstart S1(요청 2건), S7(오류·빈 데이터·미설정·빈 목록 5종 구분), S3 새로고침 1건.

- [X] T014 [US1] 캔버스 상태 메시지 `FT/components/CanvasStateMessage.tsx` — props `{state:'loading'|'no-zone'|'unconfigured'|'error'|'empty'|'no-layer', message?, onRetry?}`; loading은 `Loading size="large"`+문구, error는 문구+`Button color="secondary"` "다시 시도", 나머지 `text-[13px] text-gray-300` 중앙 정렬; `data-testid="topology-canvas-state-{state}"` (ui-contract §4 문구)
- [X] T015 [US1] 툴바 `FT/components/TopologyToolbar.tsx` — props `{zones, selectedZone, onZoneChange, zonesLoading, zonesError, visibility, onVisibilityChange, onRefresh, isRefreshing}`; `Select label="배포영역" customSize={{width:240}}` 옵션 `{value:name, label: configured ? name : `${name} (미설정)`}`, 빈 목록 `isDisabled`+placeholder "배포영역 없음", `isError`; Select 우측 안내 텍스트 "서버가 배포영역 선택을 아직 반영하지 않습니다"(`// TOPOLOGY-API-UI-DIFF-006`); 검색창·별칭 토글 미렌더 주석 `// TOPOLOGY-API-UI-DIFF-001` `// TOPOLOGY-API-UI-DIFF-002`; 우측 `<label>`+`Switch`×2(컴퓨트·네트워크, `aria-label`) + 구분선 `h-7 w-px bg-gray-75` + `IconButton icon="refresh" tooltip="새로고침" isLoading`; 래퍼 `data-testid`(ui-contract §8)
- [X] T016 [US1] 페이지 `src/pages/IntegratedTopologyPage.tsx` — `useDeployZonesQuery`; `selectedZone` 로컬 상태(초기: 첫 `configured=true`, 없으면 첫 항목, 빈 목록 null); `visibility` `{compute:true, network:true}`; `useTopologyTreeQuery(selectedZone, zone?.configured === true)`(`// TOPOLOGY-API-UI-DIFF-007`); 상태 분기 → `CanvasStateMessage`(zones pending→loading, zones error→error, zones 빈→no-zone, zone 미설정→unconfigured, tree pending→loading, tree error→error(onRetry=refetch), tree 빈(두 레이어 모두 빈 배열)→empty, 두 토글 OFF→no-layer); 골격 `flex h-full flex-col gap-4 px-6 pb-6` + 캔버스 컨테이너 `relative min-h-0 flex-1 overflow-hidden rounded-md border border-gray-75 bg-white`; 그래프 자리에 임시로 `<TopologyCanvas>`(T021 전까지는 프로젝트/존 수 텍스트) 
- [X] T017 [US1] 라우트 등록 `src/app/router.tsx` — `pageElements['/topology/integrated'] = <IntegratedTopologyPage />` import 추가(menuTree 항목·handle은 기존 자동 생성 확인)

**Checkpoint**: `/topology/integrated` 진입 시 요청 2건, 배포영역 `rnd openstack` 표시, 오류/빈 데이터/미설정 구분(quickstart S7 1·2·4·5).

---

## Phase 4: US2 네트워크 레이어 표시 (P1) — 사용자 단계 4·6

**Goal**: 프로젝트→라우터/게이트웨이→네트워크 카드(서브넷·포트 행) + 그룹 박스 3종(외부 게이트웨이 없는 라우터·라우터 미연결 네트워크·외부 네트워크)을 데이터 기반 배치로 그린다.

**Independent Test**: quickstart S1 4항(실측 데이터 렌더), boundary fixture 오버라이드로 그룹 3종·`포트 없음`·`gatewayIp null`·`mtu 0`·동명 프로젝트·다중 포트 VM 충돌 없음 확인.

- [X] T018 [US2] 네트워크 레이어 변환 `FT/model/graphModel.ts` — `buildNetworkLayer(projects)`: 프로젝트 노드(`kind:'project'`), `routers[]`→라우터 노드+`project→router` 간선, `externalGateway`→게이트웨이 노드(`resourceId=networkId`, meta `[ipAddress]`)+`router→gateway` 간선, `networks[]`→`card-network` 노드(meta `MTU n`·`공유 네트워크`·`외부 네트워크`, subnets/ports 행, `mtu:0`도 표기)+`router→network` 간선; `routersWithoutGateway[]`·`unconnectedNetworks[]`·`externalNetworks[]`는 배열 위치로 `DisplayGroup` 생성(`// TOPOLOGY-API-UI-DIFF-008`), 자식→dashed 간선; `routers[]`의 gateway null은 게이트웨이 노드 생략; 같은 `networkId`가 게이트웨이와 외부 네트워크에 동시 등장해도 표시 ID 충돌 없음(`// TOPOLOGY-API-UI-DIFF-009`); 포트 행은 `PortRow`(vmId 보존, 같은 VM 다중 포트 유지); 레이어 간 간선 생성하지 않음(`// TOPOLOGY-API-UI-DIFF-011`)
- [X] T019 [P] [US2] 배치 상수·기하 `FT/model/layoutConstants.ts`(노드 200×56, 카드 폭 260, 헤더 56, 서브넷 행 24, 포트/VM 행 32, 최대 표시 행 8, 간격 24/72/80, 그룹 패딩 16·헤더 32)와 `FT/model/topologyGeometry.ts`(`nodeSize(node)`: variant+행 수→크기(행 상한 적용), `edgePath(from, to)`: 부모 하단 중앙→자식 상단 중앙 3차 베지어, `bbox(nodes)`, `fitTransform(contentSize, viewportSize, padding)`)
- [X] T020 [US2] 배치 `FT/model/layout.ts` — `layoutGraph(model, visibility): LayoutResult`: 레이어별 row 기반 수직 계층(row0 프로젝트, row1 라우터·게이트웨이·그룹 헤더, row2 네트워크 카드; 그룹 자식은 그룹 내부 row), 형제 x 배치는 서브트리 폭 합(간격 24), row y는 행 최대 높이 + 72, 그룹 박스 = 자식 bbox + 패딩, 네트워크 레이어 위·컴퓨트 아래(간격 80), 좌표 하드코딩 없음, 순수 함수. `PositionedEdge.path` 계산 포함
- [X] T021 [P] [US2] 노드 컴포넌트 `FT/components/nodes/StatusDot.tsx`(점+텍스트, 톤 클래스), `FT/components/nodes/TopologyNode.tsx`(variant node: 유형 라벨 11px gray-300 · 이름 truncate title · 상태 · meta 행; 좌측 4px 레이어 바; `role="button" tabIndex aria-pressed aria-label`; 선택 시 `border-brand ring-2`), `FT/components/nodes/GroupBox.tsx`(점선 박스 + `그룹 · {title}` 헤더, `data-testid="topology-group-{id}"`)
- [X] T022 [P] [US2] 네트워크 카드 `FT/components/nodes/NetworkCard.tsx` — 헤더 + meta + 서브넷 행(이름 + CIDR 칩 `bg-blue-10 text-blue-500 text-[11px]`, gatewayIp null이면 게이트웨이 표기 생략) + 포트 행(VM명 좌 / IP·MAC 우 11px gray-500 + 상태 점) + `ports.length===0`→"포트 없음"(gray-300); 8행 초과 `max-h`+`overflow-y-auto`; `highlightVmId` prop으로 같은 `vmId` 행 강조(`// TOPOLOGY-API-UI-DIFF-011`); 카드 클릭=네트워크 선택(행 클릭도 카드 선택, 포트는 노드가 아님)
- [X] T023 [US2] 캔버스 `FT/components/TopologyCanvas.tsx` — props `{layout, selection, onSelect, viewport}`; 격자 배경; 변환 레이어 `style={{transform: translate(tx,ty) scale(s), transformOrigin:'0 0', width, height}}`; SVG 간선 레이어(`stroke gray-200`, dashed `6 4`, 선택 인접 간선 `brand`, `data-testid="topology-edge-{id}"`); 그룹 박스 → 노드(variant별 컴포넌트, `data-testid="topology-node-{id}"`, 같은 `kind+resourceId` 모두 `selected`); 레이어 라벨 "네트워크 레이어"/"컴퓨트 레이어"; 노드 클릭/Enter/Space→`onSelect`, 빈 영역 클릭→해제; 임시 viewport는 `{scale:1,tx:0,ty:0}`(T033에서 훅 연결)
- [X] T024 [US2] 페이지 연결 `src/pages/IntegratedTopologyPage.tsx` — `graphModel = useMemo(buildGraphModel(tree))`, `layout = useMemo(layoutGraph(graphModel, visibility))`, `selection` 상태 + `onSelect`, tree 데이터 변경 시 `useEffect`로 `selection`이 `layout.nodes`에 없으면 `null`(FR 재조회 정리); `TopologyCanvas` 렌더

**Checkpoint**: 실측 데이터로 네트워크 레이어가 캡처 구조대로 렌더. boundary fixture로 그룹 3종·포트 없음·다중 포트 VM·동명 프로젝트 정상.

---

## Phase 5: US3 컴퓨트 레이어 표시 (P2) — 사용자 단계 5

**Goal**: 가용영역→물리노드→프로젝트 카드(VM 행) + `VM 없는 프로젝트` 그룹. VM 상태 3종+기타를 색·텍스트로 구분.

**Independent Test**: 실측 `GPU(비가용)→rnd-gpu01(up·disabled)→admin→gpu(실행 중)` + projectsWithoutVm 3건 렌더; fixture의 `"RESIZE"` VM이 "기타 · RESIZE"로 표시되고 ACTIVE 색이 아님.

- [X] T025 [US3] 컴퓨트 레이어 변환 `FT/model/graphModel.ts` — `buildComputeLayer(compute)`: zone 노드(`resourceId=name`, 상태 가용/비가용), host 노드(`resourceId=name`, meta `state · status` 2값 병기, HostState 톤), `card-project-vms` 노드(VM 행 `{id, name, status: presentVmStatus}` — `// TOPOLOGY-API-UI-DIFF-018`), 간선 zone→host→project(배열 관계만); `projectsWithoutVm[]`→`DisplayGroup kind:'projects-without-vm'`(컴퓨트 레이어 루트 옆, 자식 `kind:'project'` 노드, resourceId=id); `buildGraphModel`이 두 레이어를 합치고 visibility에 따라 레이어 포함 여부만 결정(데이터 재조회 없음)
- [X] T026 [P] [US3] 프로젝트 VM 카드 `FT/components/nodes/ProjectVmCard.tsx` — 헤더 + VM 행(이름 truncate + StatusDot 텍스트 "실행 중/정지/일시 정지/기타 · {raw}"), 8행 초과 스크롤, VM 행 클릭 → `onSelect({kind:'vm', resourceId: vm.id})` (행이 선택 대상 — 상세 API 있음), 선택 VM 행 강조
- [X] T027 [US3] 캔버스·배치 확장 `FT/components/TopologyCanvas.tsx`, `FT/model/layout.ts` — `card-project-vms` variant 렌더 분기, 컴퓨트 레이어 row 배치(row0 zone, row1 host, row2 project 카드; projectsWithoutVm 그룹은 zone 행 우측), VM 선택 시 네트워크 카드 `highlightVmId` 전달

**Checkpoint**: 두 레이어가 상하로 동시에 표시되고 겹침 없음. `available:false`·`disabled`·미지 VM 상태가 각각 구분된다.

---

## Phase 6: US4 레이어 토글·새로고침 (P2) — 사용자 단계 7

**Goal**: 토글은 로컬 표시만 변경(요청 0), 둘 다 OFF 안내, 새로고침 1건, polling 없음.

**Independent Test**: quickstart S2(요청 0건), S3(1건, 5분 0건).

- [X] T028 [US4] 토글 연결 `src/pages/IntegratedTopologyPage.tsx` — `TopologyToolbar`의 `onVisibilityChange`가 `setVisibility`만 호출; `layoutGraph`가 visibility로 레이어를 생략; 두 토글 OFF → `CanvasStateMessage state="no-layer"`; tree 훅 인자에 visibility가 절대 들어가지 않음을 주석으로 명시(FR-017)
- [X] T029 [US4] 새로고침·재조회 중 표시 `src/pages/IntegratedTopologyPage.tsx`, `FT/components/TopologyCanvas.tsx` — `onRefresh=() => void refetch()`, `isRefreshing=isFetching`; 데이터 있는 상태의 재조회는 기존 그래프 유지 + 우상단 `Loading size="small"`; `refetchInterval`·`refetchOnWindowFocus` 미설정 확인(기본 windowFocus refetch는 TanStack 기본 true → `refetchOnWindowFocus: false`를 tree 훅에 명시해 자동 재조회 방지, FR-019)

**Checkpoint**: DevTools Network에서 토글·탐색 조작 시 요청 0건, 새로고침 1건.

---

## Phase 7: US5 노드 상세 패널 (P3) — 사용자 단계 9·10

**Goal**: 노드 클릭 → 우측 패널; 네트워크는 상세 API로 KV 6행·서브넷 표·포트 표; 라우터·프로젝트·VM·물리노드는 각 상세 API; 게이트웨이·가용영역은 메인 필드만. 페이지로 이동 버튼 없음.

**Independent Test**: quickstart S5·S6. 상세 오류 시 위장 없음, 재조회 후 선택 노드 소멸 시 패널 닫힘.

- [X] T030 [US5] 상세 표현 정의 `FT/model/detailPresentation.ts` — 유형별 KV 빌더(`networkKv(main, detail?)`, `routerKv`, `projectKv`, `serverKv`, `hypervisorKv`, `gatewayKv`, `zoneKv`) 및 표 컬럼 `ColDef[]`(서브넷 6열, 포트 6열 Badge 셀, 인터페이스, 정적 경로, VM, IP, 보안그룹 규칙 — api-contract §4), 포맷터 `ipVersionText`, `usedTotal(used, total, unit)`, `formatDateTime`(로컬), `dashIfUndefined`(undefined만 `-`, 0/false는 값). 메인 파생 값과 상세 값을 구분하는 `source:'main'|'detail'` 플래그
- [X] T031 [P] [US5] 패널 컨테이너 `FT/components/TopologyDetailPanel.tsx` — SidePanel 패턴 직접 구현(`// TOPOLOGY-API-UI-DIFF-015`): 오버레이 `absolute inset-0 bg-black/20`(클릭 닫기) + 패널 `absolute right-0 top-0 z-10 h-full w-[900px] max-w-[60%] flex flex-col bg-white shadow-[-4px_0_6px_rgba(0,0,0,0.15)]`, 헤더(`Badge color="neutral"` 유형 + 이름 16px semibold + `IconButton icon="close" tooltip="닫기"`), 본문 `flex-1 overflow-y-auto p-6 flex flex-col gap-6`, `role="dialog" aria-label`, ESC 키 닫기(`useEffect` keydown), 하단 버튼 영역 없음(`// TOPOLOGY-API-UI-DIFF-005`), `data-testid="topology-detail-panel"`
- [X] T032 [P] [US5] 섹션 표 래퍼 `FT/components/detail/DetailSectionTable.tsx` — `<h3 class="text-[13px] font-semibold text-gray-900">` + `Table usePagination={false} totalCount={rows.length} emptyMessage getRowId`; 상세 로딩 중이면 `Loading size="small"`+"상세 정보를 불러오는 중", 상세 오류면 오류 배너(`text-red-500`)+`Button size="small" color="secondary"` "다시 시도"이고 표는 렌더하지 않음(`data-testid="topology-detail-{loading|error}"`)
- [X] T033 [US5] 유형별 콘텐츠 `FT/components/detail/NetworkDetailContent.tsx`(KV 6행 `KeyValueTable` + 서브넷 표 + 포트 표 — `// TOPOLOGY-API-UI-DIFF-004`; 상세 전 메인 파생 KV 즉시 표시, 상세 전용 행은 로딩 표시), `RouterDetailContent.tsx`(KV + 인터페이스 표 + 정적 경로 표; 정적 경로 수는 메인 `staticRouteCount`), `ProjectDetailContent.tsx`(KV + VM 표), `ServerDetailContent.tsx`(KV + IP 표 + 보안그룹 규칙 표), `HypervisorDetailContent.tsx`(KV만, 사용량 `used/total`), `MainOnlyDetailContent.tsx`(게이트웨이·가용영역 KV — `// TOPOLOGY-API-UI-DIFF-014`, `// TOPOLOGY-API-UI-DIFF-013`)
- [X] T034 [US5] 패널 연결 `src/pages/IntegratedTopologyPage.tsx` — `useTopologyDetailQuery(selection)`; 선택 노드의 메인 도메인 객체 조회(graphModel에서 `displayNodeId`→원본 참조 맵), `TopologyDetailPanel` 렌더(`isOpen = selection !== null`), `onClose=() => setSelection(null)`, `onRetry=detail.refetch`; 재조회 후 선택 노드 소멸 시 T024 effect로 자동 닫힘 확인; 같은 `kind+resourceId` 노드 전체 강조 + VM 선택 시 `highlightVmId`
- [X] T035 [US5] 기존 상세 페이지 이동 확인(사용자 단계 10) — `src/app/router.tsx`의 `/network/subnet/:subnetId`·`/network/ip-address/:ipId`·`/network/zone/:zoneId`·`/asset/virtual` 대상 feature에 `api/` 디렉터리가 없음(fixture 기반)을 재확인하고, 대응 라우트 없음 결론을 `specs/024-integrated-topology/api-ui-differences.md` DIFF-005에 확인일 기재. 버튼·링크 코드를 추가하지 않는다

**Checkpoint**: 네트워크 카드 클릭 → `networks/{id}` 1건, KV 6행·표 2개 값 1:1. 라우터/프로젝트/VM/호스트 각 1건. 게이트웨이·존 0건. ESC/닫기/오버레이로 닫힘.

---

## Phase 8: US6 캔버스 탐색 (P3) — 사용자 단계 8

**Goal**: 휠 줌·드래그 팬·`+ −`·화면 맞춤·미니맵. 요청 0건. 편집 없음.

**Independent Test**: quickstart S4.

- [X] T036 [US6] 뷰포트 훅 `FT/hooks/useCanvasViewport.ts` — `useCanvasViewport(contentSize, containerRef)` → `{viewport, zoomIn, zoomOut, fit, panBy, centerOn, onWheel, onPointerDown/Move/Up}`; scale 0.25~2.0, 휠은 커서 기준 줌(`preventDefault`, passive false로 등록), 빈 영역 pointer drag 팬(노드 클릭과 구분: 이동 거리 < 4px면 클릭), `fit`은 `fitTransform` 사용(padding 24); 콘텐츠 크기 변경(데이터 변경·레이어 토글) 시 fit 1회 실행(`useEffect` on width/height). 데이터 요청·노드 드래그 없음
- [X] T037 [P] [US6] 컨트롤 `FT/components/CanvasControls.tsx` — `absolute left-4 bottom-4 flex flex-col gap-1 rounded border border-gray-75 bg-white p-1`; `IconButton icon="plus" tooltip="확대"`, `icon="minus" tooltip="축소"`, `icon="fullScreen" tooltip="화면 맞춤"`; 잠금 아이콘 미렌더 주석 `// TOPOLOGY-API-UI-DIFF-003`; `data-testid="topology-controls"`
- [X] T038 [P] [US6] 미니맵 `FT/components/CanvasMinimap.tsx` — `absolute right-4 bottom-4 h-[130px] w-[200px] rounded border border-gray-75 bg-white/90`; 콘텐츠 bbox를 축소한 SVG에 노드 `rect`(gray-200)·그룹 `rect`(dashed)·뷰포트 `rect`(brand, 반투명); 클릭/드래그 → `centerOn(contentX, contentY)`; `aria-label="미니맵"`, `data-testid="topology-minimap"`
- [X] T039 [US6] 캔버스 연결 `FT/components/TopologyCanvas.tsx`, `src/pages/IntegratedTopologyPage.tsx` — 훅 결과를 변환 레이어·컨트롤·미니맵에 배선, 컨테이너 `cursor-grab`/드래그 중 `cursor-grabbing`, 휠 리스너 등록; 긴 이름 말줄임 + `title` 전수 확인(노드·카드·행)

**Checkpoint**: 모든 탐색 조작에서 Network 요청 0건. 실측·boundary 데이터 모두 겹침·잘림 없음.

---

## Phase 9: Polish & Cross-Cutting — 사용자 단계 12·13

- [X] T040 차이 주석 전수 대조 — `grep -rn "TOPOLOGY-API-UI-DIFF" src/features/integrated-topology src/pages/IntegratedTopologyPage.tsx` 결과를 `specs/024-integrated-topology/contracts/ui-contract.md` §9 목록 및 `api-ui-differences.md` "코드 위치" 열과 1:1 대조, 누락 주석 추가·위치 열 실제 경로로 갱신
- [X] T041 [P] `api-ui-differences.md` 최종화 — 구현 중 발견한 차이를 DIFF-021 이후로 추가, 미확정 3건(012 externalNetworks 형태·014 게이트웨이 포트 id·007 configured 의미) 백엔드 질의 문구 정리
- [X] T042 [P] 접근성 점검 — Tab 순서(Select→Switch×2→refresh→노드→컨트롤), 노드 `aria-label`에 유형·이름·상태 텍스트 포함, 상태가 색+텍스트 병기인지 `FT/components/nodes/*`·`detail/*` 전수 확인(FR-035·SC-007)
- [X] T043 검증 실행 — `npm run lint`, `npm run build` 오류 0; quickstart S1~S8 수행 결과를 `specs/024-integrated-topology/quickstart.md` 하단 "실행 기록(2026-MM-DD)"에 체크. 특히: 토글 요청 0건, 두 레이어 동시/모두 숨김, 그룹 3종 + externalNetworks(fixture) 표시, `포트 없음`, `gatewayIp null`·`configured false`·`0`·`false` 처리, 동명 프로젝트·다중 포트 VM 충돌 없음, 미지 상태 비정상 표시, 상세 열린 채 재조회 일관성, 검색·별칭 요청 없음, API 오류 시 fixture fallback 없음(`src/`에 fixture import 0건 grep)
- [X] T044 시각 비교 — 캡처 1:33121·425:77843과 구현 화면 스크린샷을 나란히 비교해 구조·정보 배치 차이를 `specs/024-integrated-topology/quickstart.md`에 기록(색·폰트는 기존 토큰 우선이므로 차이로 취급하지 않음), 필요한 배치 상수 조정은 `FT/model/layoutConstants.ts`에서만

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1(T001~T004): 즉시. T002~T004 병렬.
- Phase 2(T005~T013): Phase 1 후. T005 → T006 → T007 → T008 → (T009·T010·T011 병렬) ; T012·T013은 T005 후 병렬.
- Phase 3 US1(T014~T017): Phase 2 후. T014·T015 병렬 → T016 → T017.
- Phase 4 US2(T018~T024): US1 후. T018 → T020; T019·T021·T022 병렬(T018과 독립) → T023 → T024.
- Phase 5 US3(T025~T027): US2 후. T025·T026 병렬 → T027.
- Phase 6 US4(T028~T029): US2 후(컴퓨트 없이도 검증 가능), US3와 병렬 가능.
- Phase 7 US5(T030~T035): US2 후(네트워크 상세), US3 후 전체 유형. T030·T031·T032 병렬 → T033 → T034; T035 독립.
- Phase 8 US6(T036~T039): US2 후. T036·T037·T038 병렬 → T039.
- Phase 9(T040~T044): 전 phase 후. T041·T042 병렬 → T043 → T044.

### User Story Dependencies

- US1 → US2 → {US3, US4, US6}(상호 독립) → US5(US3 후 완성).

### Parallel Opportunities

- Phase 2: T009/T010/T011, T012/T013.
- US2: T019/T021/T022 (T018 진행 중 병렬).
- US5: T030/T031/T032.
- US6: T036/T037/T038.
- US3·US4·US6는 서로 다른 파일 위주라 팀 단위 병렬 가능(공유 파일 `IntegratedTopologyPage.tsx`·`TopologyCanvas.tsx`는 순차 병합).

## Parallel Example: US2

```
T018 graphModel 네트워크 변환 (진행 중)
  ∥ T019 layoutConstants + topologyGeometry
  ∥ T021 StatusDot + TopologyNode + GroupBox
  ∥ T022 NetworkCard
→ T020 layout → T023 TopologyCanvas → T024 페이지 연결
```

## Implementation Strategy

### MVP First (US1)

Phase 1~3 완료 시 실제 API 조회·배포영역 Select·새로고침·5종 상태 구분이 동작한다(그래프 없이 요약). 데이터 계층·오류 처리를 이 시점에 실측으로 굳힌다.

### Incremental Delivery

US2(네트워크 레이어 + 캔버스) → US3(컴퓨트) → US4(토글 검증) → US6(탐색) → US5(상세 패널) 순으로 각 단계마다 quickstart 해당 시나리오 통과 후 진행. US5는 상세 API 6종으로 가장 넓어 마지막에 둔다.

## Notes

- `src/`에 fixture·mock·fallback 금지. 경계 검증은 `specs/…/fixtures/*.json` + DevTools 오버라이드.
- innogrid-ui 컴포넌트는 `className/style`을 받지 않으므로 래퍼 div로 배치한다.
- 상태 매핑에서 미지 값의 기본값을 ACTIVE·good으로 두지 않는다.
- 커밋 메시지 예: `feat: 통합 토폴로지 API 연동·캔버스(024 US1~US2)`.
