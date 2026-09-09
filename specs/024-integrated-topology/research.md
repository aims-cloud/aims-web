# Research: 통합 토폴로지 (UI + API 연동)

**Feature**: 024-integrated-topology | **Date**: 2026-09-08 | **Spec**: [spec.md](./spec.md)

조사 근거: Swagger `/v3/api-docs`(2026-09-08 실측), 사용자 제공 `GET /api/v1/topology` 실측 응답, Figma `get_design_context`(1:33888 툴바, 425:77843 상세) + 캡처 판독, innogrid-ui MCP(46 컴포넌트, 스냅샷 2026-08-27) + 설치본 `@innogrid/ui@0.0.54` d.ts 대조, 기존 코드(`src/shared/api`, `features/alarm`, `features/network-topology`, `features/virtual-server-group`, `features/resource-explorer`).

## R-01. Figma design context

**Decision**: 툴바만 Figma 코드 구조를 따르고(1:33888), 본문 `image 1`(1631×671)과 상세 425:77843(`image 2` 1085×1024)은 **캡처 이미지**이므로 구조·정보 배치만 판독한다. 이미지 요소를 렌더하거나 구현 완료로 간주하지 않는다(FR-033).

- 툴바(1:33889): 좌측 `배포영역` Select 240px(label 내장 "배포영역") · 구분선 `h-7 w-px`(gray-75) · 검색창 260px(**제외 DIFF-001**). 우측 `별칭 표기`(**제외 DIFF-002**) · `컴퓨트` · `네트워크` 라벨(13px gray-300)+Switch(42×26) 그룹, 구분선, 새로고침 IconButton 32px. 색 토큰: gray-300 #999, gray-600 #525252, gray-75 #DEDEDE, primary #268EFF.
- 본문 캡처 판독(spec "Figma 캡처 판독" 참조): 격자 배경, 프로젝트 노드(최상단 중앙), 외부 게이트웨이 포트 노드(라벨 "외부 게이트웨이 포트" + 이름 + 상태점 + IP 2행), 라우터 노드, 네트워크 카드(헤더: "네트워크" 라벨·이름·상태점 / 본문: `MTU 1442`, `공유 네트워크`, 서브넷 행(이름 + CIDR 파랑 칩) → 포트 행(VM명 좌 / IP·MAC 우 2줄), `포트 없음`), 그룹 박스 "그룹 라우터 미연결 네트워크"(회색 헤더 노드 + 점선 연결). 연결선: 곡선(베지어), 회색. 좌하단 컨트롤 `+ − [fit] [lock]`, 우하단 미니맵(반투명 카드).
- 상세 캡처: spec 판독 그대로. `페이지로 이동` 버튼은 **미렌더(DIFF-005)**.
- Figma asset: 새로고침 아이콘은 innogrid-ui `IconButton icon="refresh"`로 대체(글리프 동일 계열). 기타 Figma svg는 커밋하지 않는다.

**Alternatives**: 캡처를 `<img>`로 깔고 노드를 겹치는 방식 → 금지(FR-033).

## R-02. innogrid-ui 컴포넌트 (MCP 문서 + 설치본 대조)

| 화면 요소 | 결정 | 근거 |
|---|---|---|
| 배포영역 Select | `Select` `label="배포영역"` `customSize={{width:240}}` `options=[{value:name,label}]` `isLoading`/`isError`(조회 실패 시 비활성) `isDisabled`(react-select 명명) | MCP props + d.ts `SelectProps = Omit<react-select Props,'className'> & {label,size,customSize,isError,errMessage,description,variant}` |
| 컴퓨트/네트워크 토글 | `Switch checked onCheckedChange aria-label` + `<label>` 텍스트 | MCP `SwitchProps`, 선례 `NetworkMapToolbar.tsx:34` |
| 새로고침 | `IconButton icon="refresh" tooltip="새로고침" isLoading={isFetching}` | MCP 예제 ICB-INTERACTION-PRESS |
| 확대/축소/맞춤 | `IconButton icon="plus"` / `"minus"` / `"fullScreen"` | d.ts icon union에 `plus, minus, fullScreen, standardScreen, expand, reduce, close` 확인. 캡처 fit 글리프는 사각 확장 → `fullScreen` 채택 |
| 잠금 아이콘 | 제외(DIFF-003) | 조회 전용 |
| 상태 Badge | `Badge color` `'important'\|'error'\|'warning'\|'normal'\|'neutral'\|'purple'\|'pink'` | d.ts. `positive/negative` 없음. 선례 `NodeStatusBadge`(running→important) |
| 상세 표 | `Table columns data totalCount usePagination={false}` `emptyMessage` | 선례 `GroupMemberTable`, `PolicyRecipientTable` |
| 상세 KV | `src/shared/components/KeyValueTable` `{items:[{label,value}], fullWidthLastRow}` (2열 페어링) | 캡처는 1열 KV지만 기존 공통 컴포넌트 우선(Principle III). 폭 900px 패널에서 2열 정상 |
| 로딩 | `Loading size="medium"` | MCP props |
| 우측 패널 | **직접 구현** `TopologyDetailPanel` — `resource-explorer/components/SidePanel.tsx` 패턴 승계(`absolute right-0 top-0 z-10 h-full bg-white shadow-[-4px_0_6px_rgba(0,0,0,.15)]`, 닫기 `IconButton icon="close"`) | 설치본에 `Drawer {isOpen,onClose,placement}`가 있으나 **MCP 문서(46개)에 없음** → 미검증 컴포넌트 사용 금지(헌장 I). DIFF-015 |
| 그래프 캔버스·배치·줌·미니맵 | **직접 구현** | innogrid-ui에 그래프/캔버스 컴포넌트 없음(004 R-3.1, 022 R-2 재확인). 기존 `TopologyGraph`·`NetworkMapCanvas`도 줌/팬/미니맵 없음 → 신규 `useCanvasViewport` |
| 툴팁(긴 이름) | `Tooltip trigger="overflow"` 또는 native `title` | MCP `trigger:'overflow'`; 노드 수가 많아 Radix 인스턴스 폭증을 피해 **native `title`** 채택, 상세 패널 표 셀은 Table `meta.enableTooltip` |

주의: 거의 모든 innogrid-ui 컴포넌트가 `className/style`을 제거하므로 배치는 래퍼 div에 Tailwind로 처리한다.

## R-03. 023 공통 Client 재사용

**Decision**: `import { apiClient, ApiError } from '../../../shared/api'`. `apiClient.get<T>(path, { params, signal })`가 envelope `data`를 반환하고, `success:false`·non-2xx는 `ApiError(status, message, {code, body})`, 네트워크 오류는 `ApiError(0)`. 401/403 → 토큰 갱신 1회 + 재시도는 client 내부. 잔여 403은 "권한 없음"으로 분류만 한다. Feature는 토큰·baseUrl·refresh·logout·/login 이동을 **절대 다루지 않는다**.

- 023 tasks: 코드 태스크 전부 `[X]`. 미완 항목은 브라우저 수동 검증(T021·T024·T027·T031·T035~037)만. 사용에 제약 없음.
- 실측: ADMIN 토큰으로 `GET /api/v1/topology` 200 — 010/011의 신규 컨트롤러 403 문제는 토폴로지 태그에는 없다(사용자 실측 2026-09-08). 미인증 403 빈 body.
- QueryClient 기본 옵션 없음(`src/app/queryClient.ts`) → retry·enabled는 훅에서 지정. 선례 `shouldRetry`(401/403/404 무재시도, 그 외 1회)를 feature 내 복제(공유 헬퍼 없음 — 선례 그대로, 공통화는 범위 밖).

## R-04. Query 설계

**Decision**:
- `topologyKeys = { all:['topology'], deployZones:['topology','deploy-zones'], tree:(deployZone)=>['topology','tree',deployZone], networkDetail:(id)=>['topology','network',id], routerDetail, projectDetail, serverDetail, hypervisorDetail:(hostname) }`.
- `useDeployZonesQuery()`와 `useTopologyTreeQuery(deployZone, enabled)`를 분리. tree 쿼리는 **페이지 훅 1곳**에서만 호출하고 두 레이어 컴포넌트는 props로 데이터를 받는다(레이어별 재요청 금지).
- 표시 토글(`layerVisibility`)은 `useState`로 페이지 로컬 관리, query key·enabled에 포함하지 않는다 → 토글로 refetch/remount 없음. 레이어 컴포넌트는 `hidden` 속성 대신 조건부 렌더 가능(데이터는 훅에 보관되므로 재요청 없음).
- `deployZone`은 Swagger에 정의된 파라미터이므로 key에 포함(선택 변경 시 재조회, 서버는 현재 무시 — DIFF-006). `configured=false` 선택 시 `enabled:false`.
- 새로고침: `refetch()`; `isFetching`으로 IconButton `isLoading`. `refetchInterval` 없음.
- 상세: `useTopologyDetailQuery(selection)` — 선택 노드 종류에 따라 endpoint 분기, `enabled: selection !== null && kind has detail`. 같은 노드 재선택은 캐시(기본 staleTime 0이지만 mount 시 refetch는 배경 갱신이며 데이터는 즉시 표시 — SC-010 "캐시 사용" 충족. 필요 시 `staleTime: 30_000`로 배경 재요청 억제 — 채택).

**Alternatives**: 토글을 query에 넣고 `select`로 걸러내기 → key 변경으로 refetch 유발 위험, 기각. 레이어별 `useQuery` 공유 key(중복 제거는 되지만 mount마다 refetch) → 기각.

## R-05. 실측 계약과 Swagger 충돌

**Decision**: 메인 응답 DTO는 **실측 형태**로 선언한다(DIFF-012). Swagger `NetworkNode{serverId,vmName,ip,status}`는 이름 충돌로 덮어쓰인 스키마이며 사용하지 않는다. 매퍼는 `MappingError(field, reason)`로 필수 구조(`networkLayer.projects` 배열, `computeLayer.zones` 배열, 각 노드 `id`/`name` 문자열)를 검증하고, 선택 필드 부재는 `undefined`로 통과시킨다. `externalNetworks[]` 항목은 네트워크 형태로 매핑을 시도하고 실패 시 MappingError → 오류 상태(빈 데이터로 숨기지 않음).

## R-06. 상태 표현 (서로 다른 enum)

**Decision**: 3개의 독립 타입과 매핑 함수.

| 대상 | 원문(실측/Swagger) | 도메인 타입 | 색(Badge color / 점) | 텍스트 |
|---|---|---|---|---|
| VM `status` | `ACTIVE`·`SHUTOFF`·`PAUSED`·기타 | `VmStatus = {kind:'active'\|'shutoff'\|'paused'\|'unknown', raw}` | active→`important`(녹), shutoff→`neutral`, paused→`warning`, unknown→`neutral` + raw | 실행 중 / 정지 / 일시 정지 / raw |
| 네트워크·라우터·포트·프로젝트 `status` | `ACTIVE`·`DOWN`·`BUILD`·`ERROR`·기타 | `ResourceStatus = {kind:'active'\|'down'\|'error'\|'unknown', raw}` | active→녹 점, down→gray, error→red, unknown→gray + raw | 활성 / 비활성 / 오류 / raw |
| 물리노드 `state`/`status` | `up`/`down` · `enabled`/`disabled` | `HostState = {state:'up'\|'down'\|'unknown', status:'enabled'\|'disabled'\|'unknown', raw}` | up∧enabled→녹, 그 외→warning/gray | 두 값 모두 텍스트 병기 |
| 가용영역 `available` | boolean | boolean | true→녹, false→gray | 가용 / 비가용 |
| `adminStateUp` | boolean | boolean | — | 활성 / 비활성(캡처 "관리 상태") |

색은 점(`size-2 rounded-full`)+텍스트 병기(FR-014). 점 색 클래스는 프로젝트 토큰: 녹 `bg-status-good`(선례 CollectStatusPanel), 회 `bg-gray-200`, 적 `bg-red-500`, 경고 `bg-orange-500`(존재 확인 후, 없으면 임의 hex 금지 → `text-status-*` 확인 태스크).

## R-07. 그래프 데이터 모델·배치

**Decision**: 도메인 트리 → `GraphModel { nodes: DisplayNode[]; edges: DisplayEdge[]; groups: DisplayGroup[] }` 변환 후 결정론적 배치.

- `DisplayNode.id = "${layer}:${path}"` 예 `net:proj/6a13…/router/b3db…/network/e496…`. `resourceId`는 서버 id(`vmId`, `portId`, `networkId` …), `resourceKind` 별도. 같은 자원이 여러 표시 노드가 되어도 충돌 없음(DIFF-009). 가용영역·호스트는 `name`이 resourceId(DIFF-010).
- 간선은 **배열 관계만** 생성: project→router, router→gateway, router→network, group→network/router, zone→host, host→project, project→vm. 이름 매칭 간선 없음. 포트는 네트워크 카드 내부 행이며 노드가 아니다(카드 내부에서 `vmId`로 강조만).
- 배치: 레이어별 **수직 계층 레이아웃**(row 단위). 네트워크 레이어: row0 프로젝트, row1 게이트웨이+라우터+그룹 헤더, row2 네트워크 카드. 카드 폭 고정(네트워크 260px, 노드 200px), 카드 높이는 내용 행 수로 계산(헤더 56 + 서브넷 24/행 + 포트 32/행, 포트 8행 초과 시 내부 스크롤 `max-h`로 상한). 형제 노드는 서브트리 폭 합으로 x 배치(간격 24), 그룹 박스는 자식 bbox + padding. 컴퓨트 레이어는 네트워크 레이어 아래(`gap 80`) 동일 방식(zone→host→project→vm, vm은 프로젝트 카드 내부 행이 아니라 소형 노드 — 캡처에 컴퓨트 형태가 없어 카드 내부 VM 행으로 통일: 스크롤 상한 동일). 두 레이어 모두 OFF면 안내만.
- 좌표는 데이터로부터만 계산, 캡처 좌표 하드코딩 없음. `virtual-server-group/model/networkMapGeometry.ts`의 `edgePath(curved)` 개념을 참고하되 그 모듈은 40px 원형 노드 전제라 **직접 import하지 않고** 토폴로지용 `topologyGeometry.ts`를 둔다(간선 anchor: 부모 하단 중앙 → 자식 상단 중앙, 3차 베지어).

**Alternatives**: 외부 레이아웃 라이브러리(dagre/elk/reactflow) → 패키지 추가 금지(헌장 III), 기각. DOM 측정 기반 배치 → 두 번 렌더·깜빡임, 기각(결정론적 추정 + 내부 스크롤 상한).

## R-08. 줌·팬·화면 맞춤·미니맵

**Decision**: `useCanvasViewport(contentSize, viewportRef)` 훅 — `{scale, tx, ty}` 로컬 상태. 콘텐츠 레이어에 `transform: translate(tx,ty) scale(s)`(`transform-origin: 0 0`). 휠 줌 0.25~2.0 커서 기준(컨테이너는 콜백 ref로 마운트 후 리스너 등록 — 2026-09-09 버그 수정), 빈 영역 pointer drag 팬, `+/−` 1.2배 단계, `fullScreen` = fit(viewport/content 비율, padding 24). 미니맵: 우하단 200×130 카드, 콘텐츠 bbox를 축소한 SVG에 노드 rect + 뷰포트 rect, 클릭/드래그로 중심 이동. 초기 진입·데이터 변경 시 fit 1회. 모든 조작은 데이터 요청 없음(FR-024). 노드 드래그 이동 없음(FR-027).

## R-09. 선택·상세 패널

**Decision**: `selection: {displayNodeId, resourceKind, resourceId} | null` 페이지 로컬 상태. 강조는 `resourceId+kind` 일치 노드 전부(DIFF-009), VM 선택 시 카드 내 포트 행 `vmId` 일치 강조(DIFF-011). tree 데이터가 바뀌면 `useEffect`로 선택 노드 존재 확인 → 없으면 `setSelection(null)`(FR: 재조회 후 사라진 노드 정리). ESC·닫기로 해제. 패널은 캔버스 컨테이너 기준 `absolute right-0`(SidePanel 선례), 폭 `w-[900px] max-w-[60%]`, 내부 `overflow-y-auto`. 상세 로딩 시 `Loading`, 오류 시 오류 문구 + 메인 응답 KV 유지(HTTP 오류를 '-'로 위장 금지).

유형별 데이터 출처(캡처 필드 → 응답 경로)는 `contracts/api-contract.md §4`와 `data-model.md`에 표로 정리.

## R-10. 라우트·페이지 골격

**Decision**: `router.tsx` `pageElements['/topology/integrated'] = <IntegratedTopologyPage />`, `pageHandles`에 breadcrumb·title 항목을 명시 추가(구현 중 확인: 자동 생성되지 않음). 페이지: `flex h-full flex-col gap-4 px-6 pb-6` → 툴바 → `relative min-h-0 flex-1 overflow-hidden rounded-md border border-gray-75 bg-white`(캔버스 컨테이너, 패널·컨트롤·미니맵의 positioning 기준).

## R-11. 검증 명령

`npm run lint`(eslint .), `npm run build`(tsc -b && vite build). 테스트 러너 없음 → quickstart.md 수동 시나리오 + 네트워크 탭 요청 수 확인.
