# Query Contract: 자원 탐색기 API 연동 (008 Phase 2)

**작성**: 2026-09-15 | 계약: [api-contract.md](./api-contract.md) · 차이·결정: [../api-ui-differences.md](../api-ui-differences.md) · Clarify 2026-09-15(spec) · 판단: [../research.md](../research.md) R-13~R-16

조회 계층(선택 문맥 → 파라미터 → query key → 훅 → 위젯 상태)의 계약. 여기에 없는 endpoint·필드는 쓰지 않는다.

---

## §1. 계층 분리

```
api/resourceExplorerApi.ts       DTO(서버 키 그대로) + fetch 함수 — apiClient만 사용, 페이지 1-based 변환
api/resourceExplorerMapper.ts    DTO → 화면 모델 (null 보존, 단위 변환 없음, MappingError)
api/resourceExplorerQueries.ts   query key factory, 선택 문맥 → 파라미터, metric 표, retry·오류 분류·문구
model/explorerSelection.ts       트리 노드 + 조상 → ExplorerSelection(판별 유니언), 탭 구성, 기본 탭
model/explorerFormat.ts          표시 변환 공통 계층(B/s 자동 단위, GHz, GB, %, ISO→일시, Unix초→축 라벨, '-')
model/period.ts                  하위 자원 차트 프리셋 → {from,to,step} / interval 옵션 6종
hooks/useResourceExplorerQueries.ts  화면별 조회 훅
(공통 승격) shared/hooks/useWidgetQuery.ts + shared/model/widgetStatus.ts  ← 003 gpu-dashboard에서 승격(§6)
```

- 화면 컴포넌트는 화면 모델·`WidgetStatus`만 안다. 산술·단위 변환은 `explorerFormat.ts`에서만.
- 삭제: `model/fixtures.ts`·`listFilters.ts`, `components/AlarmHistoryTab·AlarmPolicyTab·PolicyTargetModal·AlarmLevelBadge`(010 재사용). fixture fallback 없음(DIFF-001).
- 009 vm 계열 컴포넌트는 fixture 의존을 유지(009 연동 시 교체) — 단, fixtures.ts 삭제로 깨지는 import는 **009 전용 fixture 파일로 격리**(`model/fixtures.vm.ts`, 런타임 fallback이 아니라 미연동 화면의 임시 데이터임을 헤더 주석에 명시, DIFF-030).

## §2. 선택 문맥 (`model/explorerSelection.ts`) — 사용자 요구 "자원 유형별 타입"

```ts
type ExplorerSelection =
  | { kind: 'root' }
  | { kind: 'role';          roleName: string }
  | { kind: 'mdc';           roleName: string; mdcId: string }
  | { kind: 'physicalHost';  roleName: string; mdcId: string | null; nodeId: string }
  | { kind: 'nodeCategory';  roleName: string; nodeId: string; category: 'cpu' | 'fileSystem' | 'gpu' | 'memory' | 'network' }
  | { kind: 'fsMount';       roleName: string; nodeId: string; mountPath: string }
  | { kind: 'gpuDevice';     roleName: string; nodeId: string; gpuId: string }
  | { kind: 'vmScope';       treeType: 'VM_ROOT' | 'NAMESPACE' | 'INFRA' | 'NODE_GROUP' | 'UNCLASSIFIED' | 'VIRTUAL_MACHINE' | 'VM_CATEGORY' | 'VM_GPU_INSTANCE'; roleName: string; treeId: string }  // 009 범위 — 008은 헤더+빈 상태(또는 009 기존 화면)
  | { kind: 'unsupported';   treeType: string }   // HARDWARE·HW_* 등 화면 매핑 없음
```

| 트리 `type` | kind | 식별자 출처(**필드만, 파싱 금지**) |
|---|---|---|
| ROOT | root | — |
| ROLE | role | `node.roleName` (없으면 `resourceId`) |
| PHYSICAL_ROOT | unsupported(헤더+빈 상태) | — |
| MDC | mdc | `node.mdcId` (없으면 `resourceId`), roleName = 조상 ROLE |
| PHYSICAL_HOST | physicalHost | `nodeId = node.resourceId`(A-2), mdcId = 조상 MDC |
| CPU/FILE_SYSTEM/GPU_GROUP/MEMORY/NETWORK (부모 PHYSICAL_HOST) | nodeCategory | nodeId = 조상 PHYSICAL_HOST.resourceId |
| FILE_SYSTEM 하위 leaf(마운트) | fsMount | `mountPath = node.resourceId` — 실측 전 가정(A-2). `name`을 쓰지 않는다 |
| GPU_DEVICE | gpuDevice | `gpuId = node.resourceId` |
| VM_ROOT/NAMESPACE/INFRA/NODE_GROUP/UNCLASSIFIED/VIRTUAL_MACHINE/그 하위 | vmScope | treeId만 보존(nsId/infraId는 트리 필드에 없음 — B-1) |
| 그 외 | unsupported | — |

- `resolveSelection(treeId, nodesById)`가 조상 체인을 필드로만 따라 만든다. 필요한 필드가 비어 있으면 `unsupported`(이유 코드 `missing-identifier`)로 만들고 화면에 "식별자 없음" 안내 — 요청을 보내지 않는다.
- 헤더 경로 = 조상 `name` 체인(루트 제외).

**탭 구성과 기본 탭**

| kind | 탭 | 기본 |
|---|---|---|
| root, role | 없음 | — |
| mdc | 개요 · 알람 | 개요 |
| physicalHost | 개요 · 가상머신 · 자원 사용 현황 · 알람 · 로그/트레이스 | 개요 |
| nodeCategory(cpu) | 개요 · 모니터링 | 개요 |
| nodeCategory(fileSystem·gpu), fsMount, gpuDevice | 개요 · 모니터링(빈 상태, Q-8 기본값) | 개요 |
| nodeCategory(memory·network) | 없음(빈 상태) | — |

- URL `?node={treeId}&tab={tabId}`. 선택 전환 시 현재 `tab`이 새 kind에 없으면 **기본 탭으로 교체**(URL replace). `node`가 트리에 없으면 안내 후 루트로 교체(FR-040).
- 트리 선택·목록 이름 링크·FS 마운트 링크는 모두 **트리 `id`로 선택을 갱신**한다(같은 자원 = 같은 treeId). 목록 행에서 treeId를 찾는 규칙: `nodeId`(응답) ↔ 트리 `PHYSICAL_HOST.resourceId` / `mountPath` ↔ 마운트 leaf `resourceId` / `gpuId` ↔ `GPU_DEVICE.resourceId` — 매칭 실패 시 링크 대신 일반 텍스트(경고 없음, DIFF-012).

## §3. 요청 파라미터 · 기간

| 화면 | 함수 | 파라미터 |
|---|---|---|
| 트리 | `fetchTree()` | 없음(전체) |
| 전체 자원 | `fetchRootSummary()`, `fetchRoles(page)` | `keyword? page size sort` |
| 역할 | `fetchRoleSummary(roleName)`, `fetchRoleAreas(roleName, page)` | |
| MDC | `fetchMdcSummary(s)`, `fetchMdcTop(s, metric, interval)`, `fetchMdcNodes(s, list)` | `roleName mdcId` + `metric interval limit=5` / `status searchField keyword page size sort` |
| 노드 | `fetchNodeSummary(nodeId)`, `fetchNodeTrends(nodeId, interval)`, `fetchNodeInfo(nodeId)`, `fetchNodeServices(nodeId, list)` | `interval` / `keyword page size sort` |
| CPU | `fetchCpuSummary`, `fetchCpuDevices(page)`, `fetchCpuTrend(nodeId, metric, range)` | `metric from to step` |
| FS | `fetchFsSummary`, `fetchFsMounts(page)`, `fetchFsMountSummary(nodeId, mountPath)`, `fetchFsMountInfo` | |
| GPU | `fetchGpuSummary`, `fetchGpuHealth`, `fetchGpuDevices(page)`, `fetchGpuDeviceSummary/Info/Health(nodeId, gpuId)` | |

**페이지 변환**: UI(TanStack `pageIndex` 0-based) → API `page = pageIndex + 1`; `size = pageSize`; `sort = "{serverField},{asc|desc}"`(컬럼 id → 서버 필드 매핑표는 화면 컴포넌트가 아니라 `resourceExplorerQueries.ts`에). 응답 `totalElements`를 페이지네이션 총건수로, 카드·합계는 **전용 summary API**만 사용(현재 페이지로 계산 금지).

**기간 두 계열(혼용 금지)**

| 계열 | 대상 | 형식 |
|---|---|---|
| `interval` | Top 5(C2), 노드 모니터링 요약(D2), (009) VM 전부 | enum 6종 Select. 기본 `LAST_10M`. 사용자 지정 from/to **없음** — DateField 미표시 |
| `from/to/step` | 노드 CPU 모니터링(E3) (Q-8 승인 시 FS/GPU/Memory/Network 동일) | 프리셋 `today(기본, from=오늘 00:00 로컬→ISO Z, to=now)`·`1h`·`6h`·`24h`·`7d` + DateField 직접 지정. `step` 표: ≤1h→`60s`, ≤6h→`300s`, ≤24h→`900s`, ≤7d→`3600s`, 그 이상→`21600s`. 새로고침·자동 갱신 시 `to`(및 상대 프리셋의 `from`)를 재계산 |

**metric 표(대상별 분리 — 코드·라벨·단위 원천)**

| 대상 | 코드 | 라벨 | 단위 |
|---|---|---|---|
| 노드 CPU 차트(E3) | `CPU_USAGE`·`CPU_UTILIZATION`·`CPU_USAGE_MHZ`·`CPU_USAGE_TIME`·`CPU_IDLE_TIME`·`CPU_WAIT_TIME` (READINESS 제외) | "CPU Usage"·"CPU Utilization"·"CPU Usage (MHz)"·"CPU Usage Time"·"CPU Idle Time"·"CPU Wait Time" | 응답 `unit` |
| Top 5 | `CPU`·`MEMORY`·`FILE_SYSTEM` | 기존 탭 라벨 | % |
| 노드 요약 차트(D2) | 생략(6종 배열) | 응답 `metric`→ 카드 제목 표 | 응답 `unit` |
| (참고, 009) VM CPU | `CPU_USED…CPU_STEAL` 9종 | — | interval만 |

- Network 카드(D1)는 **전송률(B/s)** — 누적 전송량이 아니므로 캡션 "수신/송신 (초당)". 차트 unit은 서버값.
- Memory: 노드 `MEMORY_FREE`는 계약 설명상 **MemAvailable 기준** → 라벨 "Free (Available 기준)". VM은 Free/Available 별개 코드(009).

## §4. Query Key

```ts
resourceExplorerKeys = {
  all: ['resource-explorer'],
  tree: () => ['resource-explorer', 'tree'],
  root: { summary: () => [...,'root','summary'], roles: (list) => [...,'root','roles', list] },
  role: (roleName) => { summary: [...,'role',roleName,'summary'], areas: (list) => [...,'role',roleName,'areas', list] },
  mdc: (roleName, mdcId) => { summary, top: (metric, interval), nodes: (list) },
  node: (nodeId) => { summary, trends: (interval), info, services: (list) },
  cpu: (nodeId) => { summary, devices: (list), trend: (metric, range) },
  fs: (nodeId) => { summary, mounts: (list), mount: (mountPath) => { summary, info } },
  gpu: (nodeId) => { summary, health, devices: (list), device: (gpuId) => { summary, info, health } },
}
```

- key에 **조회 범위를 결정하는 식별자 전부**(roleName·mdcId·nodeId·mountPath·gpuId)와 필터(`list{status,searchField,keyword,page,size,sort}`·`metric`·`interval`·`range{from,to,step}`)가 들어간다 → 자원 전환·필터 변경은 새 key. 늦은 응답은 구 key에만 기록(덮어쓰기 방지). 추가로 `useQuery`의 `signal`을 fetch에 전달해 관찰자 해제 시 요청 취소.
- 트리: `staleTime 5분`, 새로고침 버튼(트리 패널) 있으면 `invalidate`. 로그아웃 시 `authSession.ts`의 `queryClient.clear()`가 전 캐시를 비운다(확인 완료) → 이전 인증 문맥 노출 없음. 역할 스코프는 서버 결정.
- 목록·요약: `staleTime 0`. 상세 정보(info): `staleTime 60s`.

## §5. 훅 · 조회 수명

| 훅 | enabled | 비고 |
|---|---|---|
| `useTreeQuery()` | 항상 | flatten(children → parentId 평면) 후 adapter |
| `useRootOverview()` / `useRoleOverview(roleName)` | kind 일치 | summary + 목록 별도 쿼리(부분 실패 분리) |
| `useMdcOverview(sel, top{metric,interval}, list)` | kind='mdc' && tab='overview' | 3 쿼리 |
| `useNodeOverview(sel, interval)` | kind='physicalHost' && tab='overview' | summary·trends·info 3 쿼리 |
| `useNodeServices(sel, list)` | tab='logs' | 목록만(FR-039) |
| `useCpuOverview/useFsOverview/useGpuOverview(sel, list)` | kind·tab 일치 | |
| `useCpuTrend(sel, metric, range)` ×6 | tab='monitoring' | 카드별 독립 쿼리(부분 실패는 카드 안) |

공통: `retry: shouldRetry`(401·403·501·MappingError 미재시도, 그 외 1회), `refetchOnWindowFocus/Reconnect: false`, `refetchInterval` 미사용. 탭·자원이 바뀌면 `enabled=false`로 관찰자가 사라지고 in-flight는 `signal`로 취소.

**자동 갱신(FR-041, DIFF-020)**: 페이지 타이머 1개 60초 → `queryClient.invalidateQueries({ queryKey: 현재 selection prefix, refetchType: 'active' })` + from/to 계열은 `range` 상태 재계산(새 key). `document.visibilityState==='hidden'` tick 생략, OFF·언마운트 `clearInterval`, 선택·탭 변경 시 재시작. 수동 새로고침 = 같은 함수 즉시 호출. 성공 토스트 없음.

## §6. 위젯 상태 (003 `useWidgetQuery` 승격 → `shared/hooks`)

| 상태 | 판정 | 표시 |
|---|---|---|
| 로딩 | `isPending` | Skeleton(카드 값)·"불러오는 중"(차트·목록) |
| 유효한 0 | 값 0 | `0` |
| 미수집 | 필드 `null` | `-`(목록 사용률은 바 없음) |
| 조회 결과 없음 | 빈 배열 / `totalElements 0` | 테이블 빈 문구·차트 "표시할 데이터가 없습니다"·Top5 "-" 빈 행 |
| 오류 | `isError && !data` | 문구 + "다시 시도"(해당 쿼리만) |
| 갱신 실패 | `isError && 이전 성공 데이터` | 이전 값 유지 + `Badge neutral` "마지막 갱신 HH:mm · 갱신 실패" |
| **미지원(501)** | `ApiError.status===501` | "구현 전 API입니다" — 재시도 버튼 없음(재시도 무의미) |
| 서버 stale | `tumblebugUnavailable===true`(Namespace) / 트리 `monitoringStatus` | mapper가 보존, 화면 정의된 곳에서만 배지(현재 없음 — 009) |

- 시계열: `dataPoints` timestamp 정렬, `value null` 보존(끊김), 빈 `series` = 결과 없음. 집계값으로 그래프 생성 금지.
- 승격 근거: 003과 008 두 feature가 동일 규칙 사용(공통화 기준 충족). `shared/hooks/useWidgetQuery.ts`·`shared/model/widgetStatus.ts`로 이동하고 003 import 경로만 수정(동작 무변경). 오류 문구 생성 함수는 feature별 주입(`errorMessage: (e) => string`).

## §7. 오류 · 토스트 · 변경 작업

- 조회: 토스트 없음. 401·403은 공통 client 결과만 위젯 문구로. 404(`roleName` 스코프 밖) = "권한 범위 밖 자원입니다" 문구. 반복 오류가 토스트로 쌓이지 않는다(토스트 자체 없음).
- 오류 분류 `classifyExplorerError`: `forbidden(403)` · `notFound(404)` · `unsupported(501)` · `network(0)` · `contract(MappingError)` · `server`.
- **변경 작업: 008 범위에 없음**. 알람 확인·정책 액션은 010 mutation(공통 토스트·invalidate)을 그대로 사용. 수집 서비스 추가/편집/삭제·검증은 별도 feature(버튼 미렌더, FR-039) — 검증 성공≠저장 성공, 저장 성공≠수집 시작 원칙은 그 feature 계약에 승계.

## §8. 010 재사용 계약 (선행 태스크)

- `features/alarm/api/alarmApi.ts`: `HistoryListParams`/`PolicyListParams`를 계약대로 교체 — `roleName? areaId? resourceType? resourceId? searchField?`(기존 `roleId·deploymentId` 제거, mapper·query·UI 옵션 연쇄 수정). 010 spec/차이표에 ALARM DIFF 항목으로 기록.
- `AlarmHistoryPanel`·`AlarmPolicyPanel`에 `scope?: { roleName?: string; areaId?: string; resourceType?: 'node' | 'vm' | 'gpu'; resourceId?: string }` prop 추가. scope가 있으면 역할·배포영역 Select 숨김, 쿼리에 병합(key 포함).
- 008 호출: MDC → `{ roleName, areaId: mdcId }`, 노드 → `{ roleName, resourceType: 'node', resourceId: nodeId }`. 값 형식은 A-1 실측 후 확정(트리 `resourceId` 우선).

## §9. DIFF 주석 위치 (구현 필수 — 완전 표기)

| DIFF | 파일 |
|---|---|
| 001 | `api/resourceExplorerApi.ts` 헤더, `hooks/useResourceExplorerQueries.ts`, `pages/observability/ResourceExplorerPage.tsx` |
| 002·003·004 | `model/explorerSelection.ts`, `components/ExplorerTreePanel.tsx`, `api/resourceExplorerMapper.ts`(tree) |
| 005·006 | `pages/…Page.tsx`(초기 선택·URL), `components/RoleOverview.tsx`(root 재사용) |
| 007·008·009 | `components/RoleOverview.tsx`, `components/AreaListSection.tsx`, `components/StatusStackBar.tsx` |
| 010·011·012·028 | `components/NodeGroupOverview.tsx`, `NodeTopFive.tsx`, `NodeListSection.tsx`, `GaugeCell.tsx`, `NodeStatusBadge.tsx` |
| 013·014·015 | `components/NodeOverview.tsx`, `model/explorerFormat.ts` |
| 016·018 | `components/NodeOverview.tsx`(탭), `components/NodeServiceList.tsx` |
| 017·025·026 | `components/NodeGroupOverview.tsx`·`NodeOverview.tsx`(010 패널 호출), 010 `AlarmHistoryPanel.tsx`·`alarmApi.ts` |
| 019·020 | `components/MonitoringTab.tsx`, `model/period.ts`, `api/resourceExplorerQueries.ts`(metric 표), 페이지(타이머) |
| 021·027 | `pages/…Page.tsx`(빈 상태 분기) |
| 022 | `components/GpuHealthSummary.tsx`, `api/resourceExplorerMapper.ts` |
| 023·024 | `components/CpuOverview.tsx`·`FileSystemOverview.tsx`·`FileSystemDetail.tsx`·`GpuOverview.tsx`·`GpuDetail.tsx` |
| 029 | `model/explorerFormat.ts` |
| 030 | `model/fixtures.vm.ts`, `pages/…Page.tsx`(vmScope 분기) |

주석 형식: `// RESOURCE-EXPLORER-API-UI-DIFF-0NN: <화면 요구> ↔ <API 근거> → <결정·제한>`


## §10. Phase 3 확장 (2026-09-15) — 선택 kind·key·탭

| kind | 식별자(트리 필드만) | 탭 | key prefix |
|---|---|---|---|
| `physicalRoot` / `vmRoot` | roleName | (없음 — 안내 + 자원 영역 목록) | `['resource-explorer','role',roleName,'areas']` |
| `namespace` | roleName·`nsId`(NAMESPACE 필드) | overview·alarm(`areaId`=NAMESPACE.resourceId) | `['resource-explorer','ns',nsId]` |
| `infra` | + `infraId`(INFRA 필드) | overview | `['resource-explorer','ns',nsId,'infra',infraId]` |
| `nodeGroup` | + `nodeGroupId`(NODE_GROUP 필드 / UNCLASSIFIED=`@unclassified`) | overview | `[…,'infra',infraId,'ng',nodeGroupId]` |
| `vm` | + VM `resourceId` | overview·monitoring(interval) | `[…,'ng',nodeGroupId,'vm',vmId]` |
| `vmCategory(cpu|memory|network)` | 동일 | monitoring(interval) | `[…,'vm',vmId,category,'trend',metric,interval]` |
| `nodeCategory(memory|network)` | nodeId | monitoring(from/to/step) | `['resource-explorer','node',nodeId,category,'trend',metric,from,to,step]` |
| `nodeCategory(fileSystem|gpu)`·`fsMount`·`gpuDevice` | 기존 + monitoring 탭 추가 | overview·monitoring | 기존 prefix + `'trend'` |
| `physicalHost` 탭 `vms`·`usage` | nodeId | — | `['resource-explorer','node',nodeId,'vms',list]` / `[…,'usage',interval,list]` |
| 수집 서비스 변경 | nodeId(+serviceId) | mutation → invalidate `['resource-explorer','node',nodeId,'services']` | `discovered`: `[…,'services','discovered']` |

식별자 필드 부재 → `unsupported(missing-identifier)`(요청 없음). 파싱 금지. 변경 mutation은 `meta.toast`(성공/실패 1회), `validate`는 토스트 없음.

---

## §11. Phase 6 확장 (2026-09-17) — 개명·신규 카테고리·그룹 루트

### §11-1. 요청 파라미터 개명 (DIFF-047)

```ts
// resourceExplorerApi.ts — 유일한 변경 지점
export interface VmScope extends InfraScope {
  /** RESOURCE-EXPLORER-API-UI-DIFF-047: 계약 파라미터명 `vmId`(구 `nodeId`). 값은 순수 id — 트리 resourceId 원형이 아니다(api-contract §13) */
  vmId: string
}

const vmParams = (scope: VmScope): QueryParams =>
  ({ roleName: scope.roleName, nsId: scope.nsId, infraId: scope.infraId, vmId: scope.vmId })
```

**변경 금지 대상**: `nodePath(nodeId)` 이하 전부 · 타 feature(`/resources/nodes/{nodeId}` · `/compute/**` · `/scheduler/**`) · GET 이외 요청.
**문자열 전체 치환 금지** — `nodeId`는 물리 노드 식별자로 계속 유효하다(api-contract §14-1 유지 예외 목록).

### §11-2. 선택 kind 확장

```ts
export type NodeCategory =
  | 'cpu' | 'fileSystem' | 'gpu' | 'memory' | 'network'
  | 'diskIo' | 'process' | 'serviceStatus' | 'swap' | 'system'   // 신규 — DIFF-051

export type VmCategoryKind =
  | 'cpu' | 'memory' | 'network'
  | 'diskIo' | 'fileSystem' | 'process' | 'serviceStatus' | 'swap' | 'system'   // 신규 — DIFF-052
```

| 트리 `type` | 노드 계열 kind | VM 계열 kind | 근거 |
|---|---|---|---|
| `DISK_IO` | `nodeCategory('diskIo')` | `vmCategory('diskIo')` | DIFF-051·052 |
| `PROCESS` | `nodeCategory('process')` | `vmCategory('process')` | 〃 |
| `SERVICE_STATUS` | `nodeCategory('serviceStatus')` | `vmCategory('serviceStatus')` | 〃 |
| `SWAP` | `nodeCategory('swap')` | `vmCategory('swap')` | 〃 |
| `SYSTEM` | `nodeCategory('system')` | `vmCategory('system')` | 〃 |
| `FILE_SYSTEM` | `nodeCategory('fileSystem')` (기존) | `vmCategory('fileSystem')` **신규** + 하위 마운트 = `vmFsMount` | DIFF-052 · DESIGN-026 |
| `DISK` (단독) | `unsupported('no-api')` | `unsupported('no-api')` | **DIFF-054 — 유지** |
| `HW_*` 7종 | `unsupported('no-api')` | 〃 | 〃 |
| `GPU_GROUP`·`GPU_DEVICE` (VM 하위) | — | `vmGpu` (구현 전 501) | **DIFF-053 — 유지** |

신규 kind 2종:

```ts
| { kind: 'vmFsMount'; roleName: string; nsId: string; infraId: string; vmId: string; mountPath: string }   // DESIGN-026
| { kind: 'physicalRoot'; roleName: string }   // 기존 kind 유지 — 화면만 교체(DESIGN-027)
| { kind: 'vmRoot'; roleName: string }         // 기존 kind 유지 — 화면만 교체(DESIGN-028)
```

`physicalRoot`·`vmRoot`는 **kind를 새로 만들지 않는다**. DESIGN-012 시절에도 존재했고, 이번에 바뀐 것은 렌더 대상과 탭뿐이다.

### §11-2-1. 렌더 분기는 exhaustive switch로 (C2 — 2026-09-18 분석)

`ResourceExplorerPage`의 `case 'nodeCategory'`(`:283`)·`case 'vmCategory'`(`:357`)는 현재
`if (cpu) … if (fileSystem) … else Memory·Network` 형태의 **catch-all fallback**이다.
유니언에 카테고리를 추가하면 **타입 검사를 통과한 채 잘못된 metric 표로 렌더**된다 — 오류가 아니라 조용한 오염이다
(예: `swap`이 `VM_NETWORK_TREND_METRICS`로 떨어져 Swap 화면에 Network 차트가 그려진다).

신규 카테고리를 넣기 전에 다음으로 바꾼다:

```ts
switch (selection.category) {
  case 'cpu': …
  case 'diskIo': …
  // … 전 카테고리 명시 …
  default: {
    const _exhaustive: never = selection.category   // 카테고리 추가 시 컴파일 오류로 잡힌다
    return <UnsupportedNotice kind="no-api" detail={_exhaustive} />
  }
}
```

`never` 할당이 **컴파일 타임 게이트**다. 헌법 IV(타입 안전)의 취지이며, 이 조치 없이는 다음 카테고리 추가에서 같은 일이 재발한다.
탭도 같은 이유로 `tabs={tabsFor(selection)}`을 쓴다 — `tabs={['monitoring']}` 하드코딩은 §11-3의 탭 표를 무력화한다.

### §11-3. 탭 구성 (`tabsFor`)

| kind | 탭 | 근거 |
|---|---|---|
| `physicalRoot` | `['overview']` | DESIGN-027 — ~~안내 + 역할 자원 영역 목록~~ 폐지 |
| `vmRoot` | `['overview']` | DESIGN-028 |
| `nodeCategory('diskIo'\|'process'\|'serviceStatus'\|'swap'\|'system')` | `['overview','monitoring']` | 요약 API 있음 — DIFF-051 |
| `nodeCategory('memory'\|'network')` | `['monitoring']` | **DESIGN-008 유지** — 요약 API 여전히 없음 |
| `vmCategory('diskIo'\|'fileSystem'\|'process'\|'serviceStatus'\|'swap'\|'system')` | `['overview','monitoring']` | DIFF-052 |
| `vmCategory('cpu')` | `['overview','monitoring']` | DESIGN-015 유지 |
| `vmCategory('memory'\|'network')` | `['monitoring']` | DESIGN-008 유지 |
| `vmFsMount` | `['overview','monitoring']` | DESIGN-026(노드 `fsMount`와 동일) |

**알람 탭이 붙지 않는 이유**: 그룹 루트·신규 카테고리 어느 것도 알람 스코프 파라미터(`areaId` / `resourceType`+`resourceId`)에 대응 값이 없다.
DIFF-036과 같은 판단이며, **스코프 값을 추측해 탭을 만들지 않는다**.

### §11-4. Query Key

```ts
keys = {
  // 그룹 루트 — DESIGN-031: 계층 리터럴 필수(역할 키와 충돌 방지)
  physicalRoot: (roleName: string, part: string, ...rest: unknown[]) =>
    ['resource-explorer', 'role', roleName, 'physical-root', part, ...rest] as const,
  vmRoot: (roleName: string, part: string, ...rest: unknown[]) =>
    ['resource-explorer', 'role', roleName, 'vm-root', part, ...rest] as const,
  // 카테고리 — 기존 prefix에 카테고리명 추가(스코프별 prefix는 그대로)
  //   노드: ['resource-explorer','node',nodeId, category, part, ...]
  //   VM  : ['resource-explorer','ns',nsId,'infra',infraId,'vm',vmId, category, part, ...]
}
```

| 대상 | key |
|---|---|
| 물리 그룹 개요 | `['resource-explorer','role',roleName,'physical-root','summary']` |
| 물리 그룹 도넛 | `[…,'physical-root','node-status']` |
| 물리 그룹 MDC 목록 | `[…,'physical-root','mdcs',list]` |
| 가상 그룹 개요 | `['resource-explorer','role',roleName,'vm-root','summary']` |
| 가상 그룹 도넛 | `[…,'vm-root','vm-status']` |
| 가상 그룹 Namespace 목록 | `[…,'vm-root','namespaces',list]` |
| 노드 카테고리 요약 | `['resource-explorer','node',nodeId,category,'summary']` |
| 노드 카테고리 목록 | `[…,nodeId,category,'devices'\|'mounts'\|'units',list]` |
| 노드 카테고리 trend | `[…,nodeId,category,'trend',metric,interval]` — **`from/to/step` 아님**(DIFF-050) |
| 노드 GPU trend | `[…,nodeId,'gpu','trend',metric,from,to,step]` — **유일하게 from/to/step 유지** |
| VM 카테고리 요약 | `['resource-explorer','ns',nsId,'infra',infraId,'vm',vmId,category,'summary']` |
| VM 카테고리 목록 | `[…,vmId,category,'devices'\|'mounts'\|'units',list]` |
| VM 카테고리 trend | `[…,vmId,category,'trend',metric,interval]` |
| Disk I/O trend(device 필터) | `[…,category,'trend',metric,interval,device]` — `device` 생략 시 `null` 자리 유지 |
| 마운트(노드·VM) | `[…,'fileSystem','mount',mountPath,'summary'\|'info'\|'trend',…]` |

**무효화 규칙(DESIGN-031)**: 자동 갱신·새로고침은 **현재 선택 계층의 prefix만** 무효화한다.
`invalidateKeyFor(selection)`에 `physicalRoot`·`vmRoot`를 추가할 때 `['resource-explorer','role',roleName]`을 반환하면 안 된다 — 세 화면이 함께 재요청된다.

### §11-5. 기간 파라미터 분기 (DIFF-050 — 타입으로 드러낸다)

```ts
/** 자원 탐색기의 기간 모드는 두 가지뿐이다. 새 카테고리를 추가할 때 이 유니언에서 고른다. */
type TrendPeriod =
  | { mode: 'interval'; interval: IntervalCode }                    // 기본 — 노드·VM 전 카테고리
  | { mode: 'range'; from: number; to: number; step: string }       // 노드 GPU(그룹·장치) **뿐**
```

- `interval ∈ LAST_10M|LAST_1H|LAST_6H|LAST_24H|LAST_30D|LAST_90D`. **클라이언트가 `step`을 계산·전송하지 않는다**(서버 기본 버킷).
- `MonitoringTab`의 **DateField 직접 지정은 `mode:'range'`에서만** 렌더한다 — `interval` 모드에서 렌더하면 동작하지 않는 UI가 된다
  (기존 규칙 승계: "interval 모드는 프리셋 Select만", `MonitoringTab.tsx`).
- `model/period.ts`의 기간→`step` 고정표는 **노드 GPU 전용**으로 범위를 좁힌다.

### §11-6. 스코프 어댑터 (DESIGN-020)

```ts
export type CategoryScope =
  | { kind: 'node'; nodeId: string }
  | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string }

/** 카테고리 endpoint의 URL·파라미터를 만드는 유일한 지점 */
function categoryRequest(scope: CategoryScope, category: string, suffix: string) {
  return scope.kind === 'node'
    ? { url: `${BASE}/node/${encodeURIComponent(scope.nodeId)}/${category}/${suffix}`, params: {} }
    : { url: `${BASE}/vm/${category}/${suffix}`, params: { roleName: scope.roleName, nsId: scope.nsId, infraId: scope.infraId, vmId: scope.vmId } }
}
```

- 화면 컴포넌트는 `CategoryScope`만 받는다. 컴포넌트 안에 `nodeId`·`nsId`·`vmId` 필드명이 등장하면 안 된다.
- **어댑터로 흡수하지 않는 차이 3종**(각각 별도 표·타입): `cpu/devices` 정렬 필드 · Memory/Network metric enum · 기간 모드(§11-5).

### §11-7. DIFF·DESIGN 주석 위치 (구현 필수 — 완전 표기)

기존 §9 규약을 승계한다. 이번 회차 ID의 지정 위치:

| ID | 파일 |
|---|---|
| DIFF-047 | `api/resourceExplorerApi.ts` — `VmScope.vmId` · `vmParams` |
| DIFF-048 · DESIGN-030 | `types/explorer.ts`(트리 DTO 신규 4필드) · `model/explorerSelection.ts`(VM id 필드 우선 복귀) · `model/explorerIdentity.ts`(fallback 축소·삭제 예정 사유) |
| DIFF-049 · DIFF-050 | `api/resourceExplorerQueries.ts`(`CPU_TREND_METRICS` 교체·통합, 기간 표) · `api/resourceExplorerApi.ts`(5 trend 함수) · `model/period.ts` · `components/MonitoringTab.tsx` |
| DIFF-051 · DIFF-052 · DIFF-055 · DESIGN-020 | `api/resourceExplorerApi.ts`(`categoryRequest`) · `model/explorerSelection.ts`(kind 확장) |
| DESIGN-021~025 | 각 신규 컴포넌트 `components/{DiskIo,Swap,System,Process,ServiceStatus}Overview.tsx` |
| DESIGN-026 | `components/FileSystemOverview.tsx`·`FileSystemDetail.tsx`(스코프 주입 지점) |
| DIFF-053 | `pages/observability/ResourceExplorerPage.tsx` `case 'vmGpu'` — **7 operation으로 개수 정정** |
| DIFF-054 | `model/explorerSelection.ts` `unsupported('no-api')` 반환 지점 — `DISK`·`HW_*`만 남는다는 사유 |
| DIFF-056 · DESIGN-027 | `components/PhysicalRootOverview.tsx`(신규) |
| DIFF-057 · DESIGN-028 | `components/VmRootOverview.tsx`(신규) |
| DIFF-058 · DESIGN-029 | 위 두 컴포넌트 + `components/NamespaceOverview.tsx` |
| DIFF-059 | 404 처리 지점(`resourceExplorerQueries.ts` 상태 분류) |
| DIFF-060 · DESIGN-031 | `api/resourceExplorerQueries.ts` `keys`·`invalidateKeyFor` |
