# 미정의 화면 설계 결정: 자원 탐색기 (008 Phase 3)

**작성**: 2026-09-15 | ID 형식 `RESOURCE-EXPLORER-UI-DESIGN-0NN` — 구현 시 관련 코드 주석에 완전 표기 + 핵심 이유 1줄. Figma/API 차이는 [api-ui-differences.md](./api-ui-differences.md)(`…-API-UI-DIFF-0NN`)에 따로 기록한다.

**적용 조건 변경 (2026-09-15 사용자 지시)**: 종전 "Figma에 화면 정의가 없으면 준비 중·보류"(FR-038, Clarify Q-1~5·8·9 기본값)를 폐기한다. **탐색 흐름에 필요한 기능은 API가 지원하면 Figma 정의가 없어도 기존 화면·프로젝트 패턴·innogrid UI를 참고해 설계·구현**한다. 단, ① endpoint가 있다는 이유만으로 탐색기와 무관한 관리 기능을 넣지 않고 ② 필드·식별자·enum·단위·집계·업무 규칙은 추측하지 않으며 ③ 구현 전(501)·미제공 식별자는 미지원 상태로 안내한다.

**설계 기준 우선순위**: ① 최신 Figma 정의 화면 → ② 기존 자원 탐색기의 동일 계층·유형 화면 → ③ 프로젝트 다른 목록·상세·모니터링·설정·모달 화면 → ④ innogrid UI MCP 컴포넌트·사용 패턴. 응답 필드는 전부 나열하지 않고 업무에 맞게 요약 카드·목록·상세·차트로 구성한다.

## 공통 참고 패턴 (재사용 원천)

| 패턴 | 원천 | 비고 |
|---|---|---|
| 그룹 개요(상태 카드 + Top 5 + 서버 목록) | `NodeGroupOverview`·`NodeTopFive`·`NodeListSection`·`MetricCard`·`GaugeCell`·`NodeStatusBadge` (Figma 10:44082) | MDC 화면 = Namespace/Infra/NodeGroup 화면의 기준형 |
| 역할형 개요(카드 그리드 + 영역 목록·스택바) | `RoleOverview`·`AreaListSection`·`StatusStackBar` (Figma 10:44313) | Namespace/Infra 목록형 화면 기준형 |
| 개별 자원 개요(주요 지표 카드 + 모니터링 요약 + 정보 표) | `NodeOverview`·`SeriesChart`·`KeyValueTable`(shared) (Figma 10:44796) | VM 개요(009 Figma 10:46612)와 동일 골격 |
| 모니터링 탭(프리셋 + 직접 지정 + 카드별 독립 차트) | `MonitoringTab`·`period.ts` (Figma 10:45975) | metric 세트를 prop으로 받도록 일반화 |
| 서버 목록 상태 | `useListQueryState`·innogrid `Table` server mode | 정렬 컬럼 → 서버 필드 매핑표 필수 |
| 위저드 | `AlarmPolicyWizardPage` + innogrid `Stepper` + `WizardStep*` (010) | 별도 라우트, draft 지역 상태, 단계 검증 후 `showErrors` |
| 삭제 확인 | `PolicyDeleteDialog`(010)·`NetworkZoneDeleteDialog`(005) — innogrid `AlertDialog type="error"` | 요청 중 문구 변경, 성공 시 닫힘 + invalidate |
| 변경 결과 | 공통 `mutationToast`(specs/025)·`meta.toast` | 성공/실패 토스트 1회, 중복 제출은 `isPending` 차단 |
| 상태 분포 | innogrid `DonutChart`(MCP Chart 카테고리 확인) + `StatusStackBar` | 003 GPU 대시보드 도넛 사용 패턴 준용 |
| 트리 노드 표식 | innogrid `Tree.treeNodeIcon` render prop(MCP 확인) | 노드 텍스트 커스텀 불가 → 아이콘 영역에 상태 점 |

## 구현 상태 (2026-09-15)

| ID | 상태 | 비고 |
|---|---|---|
| 001~013 | 구현·대체 응답 검증 완료 | quickstart §C C1~C17 |
| 014 | 구현 | VM GPU는 골격 대신 "구현 전 API" 안내로 단순화(fixture 오인 방지). GPU 상태 패널은 E20~E24 실 연동 |
| 013 편집 | 구현 | 상세 단건 API가 없어 목록(size=100) 첫 페이지에서 프리필 — 100건 초과 노드는 미지원(안내) |

## 결정 목록

### RESOURCE-EXPLORER-UI-DESIGN-001 — 식별자 미제공 시 안내(가상머신 계열 공통 전제) — **2026-09-16 DESIGN-019로 개정(파싱 대체 경로 추가)**

- **사용자 흐름**: 트리에서 NAMESPACE·INFRA·NODE_GROUP·UNCLASSIFIED·VIRTUAL_MACHINE(및 하위 카테고리) 선택.
- **근거 API**: C4~C10·G 8종 — 필수 파라미터 `nsId`·`infraId`·`nodeGroupId`·`nodeId(VM id)`. 트리 응답 `ResourceTreeNodeResponse`에는 해당 필드가 **없음**(Swagger 확인, `resourceId`·`name`만 제공). 사용자 결정(2026-09-15): **필드 제공 전제** — `name`·`resourceId` 파싱 금지 유지.
- **설계**: `resolveSelection`이 조상 체인의 `nsId`(NAMESPACE)·`infraId`(INFRA)·`nodeGroupId`(NODE_GROUP·UNCLASSIFIED=`@unclassified`)·VM `resourceId`를 **트리 필드에서만** 읽는다. 하나라도 없으면 `unsupported(missing-identifier)`: 헤더 + 안내 "이 자원의 조회 식별자를 서버가 제공하지 않아 데이터를 표시할 수 없습니다." 요청 0건. 필드가 추가되면 코드 변경 없이 동작한다(DTO에 optional 필드 선언).
- **상태별 동작**: 필드 있음 → 각 화면 정상 / 없음 → 안내(재시도 없음) / 트리 미갱신 → 60초 갱신 대상 아님(트리 staleTime 5분).
- **수락 조건**: 필드 없는 실서버에서 VM 계열 선택 시 요청 0건·안내 표시. `window.fetch` 대체 트리(필드 포함)에서는 요청이 계약 파라미터로 나간다. 백엔드 요청 항목 B-1을 api-contract §6에 유지.

### RESOURCE-EXPLORER-UI-DESIGN-002 — Namespace 개요 화면

- **흐름**: 역할 > 가상머신(VM_ROOT) > **Namespace** 선택. 탭 = [개요 · 알람].
- **API**: C4 `namespace/summary?nsId`(Infra 수·VM 수·Running/Pending/Stop/Error·`tumblebugUnavailable`), C5 `namespace/infras`(keyword·sort name|tumblebugStatus|vmCount·page). 알람: 010 패널 `areaId=NAMESPACE.resourceId`(A-1 실측 확인).
- **참고**: `RoleOverview`(카드 그리드) + `AreaListSection`(목록·스택바) 골격.
- **구성**: 카드 6(Infra 수·가상머신 수·Running·Pending·Stop·Error, MDC 카드 아이콘 재사용) → "Infra 목록" SectionCard: 컬럼 이름(링크 → 트리 INFRA `findTreeIdByResource(type=INFRA, resourceId=infraId)`)·Tumblebug 상태(원문 텍스트, 매핑 없음)·가상머신 수·가상머신 상태(`StatusStackBar`). 검색(이름)·정렬 3컬럼·페이지 서버 처리.
- **상태**: `tumblebugUnavailable=true` → 카드 영역 상단 `StaleBadge` 문구 "Tumblebug 조회 실패 — 이전 값" (서버 설명 그대로) / 목록 0건 → 빈 문구 / 링크 매칭 실패 → 텍스트.
- **수락**: 진입 요청 2건, 지표 탭 없음, 검색·정렬·페이지가 서버 요청으로 나감, 알람 탭이 `areaId`로 요청.

### RESOURCE-EXPLORER-UI-DESIGN-003 — Infra 개요 화면

- **흐름**: Namespace > **Infra** 선택. 탭 = [개요]. (알람 스코프 파라미터가 Infra 단위를 정의하지 않아 알람 탭 없음 — DIFF-036)
- **API**: C6 `infra/summary`(VM 수·4 상태·NodeGroup 수·미분류 VM 수·`tumblebugStatus` 원문), C7 `infra/node-groups`(배열, 이름순, 마지막 미분류 행 `@unclassified`).
- **참고**: DESIGN-002와 동일 골격. 목록이 페이지 응답이 아니므로 Table 클라이언트 모드(정렬·페이지 없음, 행 수 표시만).
- **구성**: 카드 6(가상머신 수·NodeGroup 수·미분류 가상머신·Running·Pending·Stop/Error는 2장으로 총 7) — 헤더 우측 Badge에 `tumblebugStatus` 원문. "NodeGroup 목록": 이름(링크 → 트리 NODE_GROUP; 미분류 행은 트리 UNCLASSIFIED)·가상머신 수·상태 스택바. 미분류 행은 이름 "미분류" + 회색 보조 텍스트.
- **상태**: 배열 빈 값 → "NodeGroup이 없습니다" / 미분류 행만 있는 경우 그대로 표시.
- **수락**: 요청 2건, 미분류 행 링크가 UNCLASSIFIED 트리 항목으로 이동(없으면 텍스트).

### RESOURCE-EXPLORER-UI-DESIGN-004 — NodeGroup·미분류 개요 화면 (009 VmGroupOverview 대체)

- **흐름**: Infra > **NodeGroup** 또는 **미분류** 선택. 탭 = [개요]. (알람 탭 DIFF-036과 동일 사유로 제외)
- **API**: C8 `node-group/summary`(nodeGroupId 생략 = Infra 전체 → 화면은 항상 전달, 미분류는 `@unclassified`), C9 `node-group/top?metric&interval&limit=5`, C10 `node-group/vms`(status·searchField NAME|IP(계약 enum에 ALIAS 있으나 설명은 NAME|IP — 설명 기준 2종만 노출)·keyword·sort·page).
- **참고**: `NodeGroupOverview` 그대로(카드 5 · Top 5 · 목록). 009 fixture 화면(`VmGroupOverview`·`fixtures.vm`)은 삭제한다.
- **구성**: 카드 5(가상머신 수·Running·Pending·Stop·Error). Top 5 지표 탭 3종(metric 재조회, DIFF-011·032). 목록 컬럼: 이름(링크 → 트리 VIRTUAL_MACHINE `resourceId=vmId`)·상태(`NodeStatusBadge` + 툴팁 `tumblebugStatus` 원문)·CSP(`provider` 원문)·IP(join)·CPU/Memory/File system 게이지(null → "-")·File system Free/Total GB.
- **상태**: Top 5 부족 → "-" 행 / 미수집 VM 제외는 서버 규칙(안내 문구 없음) / 목록 0건 → 빈 문구.
- **수락**: 진입 3건, 지표 탭 전환 재요청 1건, 상태 필터·검색·정렬·페이지 서버 요청, 이름 링크 → VM 화면.

### RESOURCE-EXPLORER-UI-DESIGN-005 — 가상머신(VM) 개요·카테고리 화면 API 연동 (009 Figma 정의 화면)

- **흐름**: NodeGroup > **VM** 선택. 탭 = [개요 · 모니터링]. VM 하위 CPU·Memory·Network 카테고리 = [모니터링]. Disk·Disk I/O·Process·Process status·Swap·System·GPU(VM) = API 없음/501 → 빈 상태·미지원 안내 유지.
- **API**: G `vm/summary`(카드 5 + 최근 업데이트), `vm/info`(19필드), `vm/metrics/trend?metric&interval`(6종, NETWORK 2시리즈), `vm/cpu/metrics/trend`(9종 %), `vm/memory/metrics/trend`(9종 GB·%), `vm/network/metrics/trend`(8종 원시 단위). ~~`vm/cpu/summary`·`vm/cpu/devices`는 스키마가 비어 있어 사용하지 않는다(DIFF-037)~~ → **2026-09-16 정정**: 두 endpoint는 실제 스키마를 가지며 CPU 카테고리 개요 탭으로 연동한다(DIFF-039·DESIGN-015).
- **참고**: Figma 10:46612(009) 우선, 구현은 `NodeOverview`·`MonitoringTab` 재사용. `FixtureSeriesChart` 삭제 → `SeriesChart`.
- **구성**: 개요 = 주요 지표 카드 5(CPU·Memory·File system·Network 수신/송신·GPU(VRAM Free/Total)) + 모니터링 요약(interval Select, 6차트) + 가상머신 정보 표 — **업무 요약 11항목**: 이름·Namespace·Infra·NodeGroup·상태(Tumblebug 원문)·프로바이더/Connection·Region/Zone·IP·사양(`specName`, vCPU·메모리 GiB·루트 디스크 GB/타입 병기)·OS·생성 시각. `cspResourceId`는 정보 표 하단 1행(복사용). 모니터링 탭 = interval 프리셋만(직접 지정 없음 — VM은 `interval` 계약, DIFF-014 준용) + metric 카드(CPU 9·Memory 9·Network 8, VM 루트 모니터링은 6종).
- **상태**: 카드 null → "-"·미수집 / 빈 시리즈 → "표시할 데이터가 없습니다" / 정보 조회 실패 → 표 영역 오류 + 재시도.
- **수락**: 개요 진입 3건(summary·trend(metric 생략)·info), interval 변경 시 trend 1건 재요청, 모니터링 탭 metric당 1건, DateField 미표시.

### RESOURCE-EXPLORER-UI-DESIGN-006 — 노드 "가상머신" 탭

- **흐름**: 물리 노드 > 탭 **가상머신**.
- **API**: D4 `node/{nodeId}/vms?status&keyword&page&size&sort`(응답 vmId·name·alias·status·ipAddresses·cpu/memory/**disk**Utilization).
- **참고**: `NodeListSection`(MDC 노드 목록) 컬럼 구성·상태 필터·검색 패턴. 검색 필드 선택(NAME/ALIAS/IP)은 이 API에 없어 `keyword` 단일 검색.
- **구성**: 상단 툴바(상태 Select 4종·SearchInput) + Table 컬럼: 이름·별칭·상태·IP·CPU·Memory·Disk 게이지(라벨 "Disk" — 응답 필드명 준수, DIFF-035)·전체 N. 이름은 **링크 없음**(vmId ↔ 트리 VM `resourceId` 대응이 계약에 없음 — 텍스트).
- **상태**: 0건 → "이 노드에서 실행 중인 가상머신이 없습니다" / null 사용률 → "-".
- **수락**: 탭 진입 1건, 필터·검색·정렬·페이지 변경마다 서버 요청, URL `tab=vms` 복원.

### RESOURCE-EXPLORER-UI-DESIGN-007 — 노드 "자원 사용 현황" 탭

- **흐름**: 물리 노드 > 탭 **자원 사용 현황**.
- **API**: D5 `node/{nodeId}/usage?interval(LAST_30D 기본)&page&size&sort(date,desc)` → 일자·일간 최대 CPU/Memory/File system 사용률·일간 최대 가상머신 수.
- **참고**: 사용량 표 패턴 = `resource-usage` feature 목록·`HistoryTable`(shared) 스타일; 기간 Select = `INTERVAL_OPTIONS`(period.ts).
- **구성**: 툴바(기간 Select 6종 — 라벨 "조회 기간", 기본 최근 30일) + Table 컬럼: 일자(YYYY-MM-DD)·최대 CPU(%)·최대 Memory(%)·최대 File system(%)·최대 가상머신 수. 정렬 date만 서버 필드 매핑(그 외 컬럼은 정렬 아이콘 비활성 — 계약에 정렬 필드 미기재).
- **상태**: null → "-" / 0건 → "선택한 기간에 집계된 일자가 없습니다".
- **수락**: 진입 1건(`interval=LAST_30D&page=1&size=10&sort=date,desc`), 기간 변경 시 첫 페이지 재요청.

### RESOURCE-EXPLORER-UI-DESIGN-008 — Memory·Network 카테고리 화면(모니터링 전용)

- **흐름**: 물리 노드 > **Memory** 또는 **Network** 선택. 탭 = [모니터링]만(요약·목록 API 없음 → 개요 탭을 만들지 않는다).
- **API**: E4 `memory/metrics/trend`(MEMORY_USED·USED_PERCENT·FREE·FREE_PERCENT·TOTAL — Free는 MemAvailable 기준), E5 `network/metrics/trend`(9종, 원시 단위 B/s·pps·/s).
- **참고**: `MonitoringTab` 일반화(props: `metrics[]`, `fetcher`). 카드 라벨·단위 표기는 `explorerFormat`(B/s 자동 단위·GB).
- **구성**: Memory 5카드(3열) — Free 카드 라벨 "Memory Free (Available)" 서버 설명 반영. Network 9카드(3열) — 전송률(B/s 자동 단위)·패킷(pps)·오류/드롭(/s) 단위 표기.
- **상태**: 카드별 독립 오류·재시도, 빈 시리즈 문구, null 결측 끊김.
- **수락**: 진입 시 metric 수만큼 요청(5/9), 프리셋·직접 지정·자동 갱신 동작 = CPU 모니터링과 동일.

### RESOURCE-EXPLORER-UI-DESIGN-009 — File system 그룹·마운트, GPU 그룹·장치 "모니터링" 탭

- **흐름**: FS 카테고리·/마운트·GPU 카테고리·GPU 장치의 탭 **모니터링**(Phase 2에서 빈 상태였던 탭).
- **API**: E8 `file-system/metrics/trend`(6종, 마운트 합산), E11 `file-system/mount/metrics/trend?mountPath`(6종), E15 `gpu/metrics/trend`(6종, **GPU별 분해 시리즈**), E19 `gpu/devices/{gpuId}/metrics/trend`(6종). 계약 설명 "화면 설계 확정 전으로 지표 세트가 변경될 수 있음" → metric 상수를 API별 표로 분리, 응답 metric이 표에 없으면 카드 미생성(DIFF-033).
- **참고**: DESIGN-008과 같은 일반화 `MonitoringTab`. GPU 그룹은 `SeriesChart` 멀티 시리즈(범례 = 시리즈 `name`).
- **구성**: 카드 6(3열). FS 단위 GB/% , inode %. GPU 단위 %·GB·W·°C·%.
- **상태**: 시리즈 다수(GPU별) → 범례 표시, 시리즈 0 → 빈 문구.
- **수락**: 각 화면 진입 6건, 마운트/장치 화면은 path·param에 트리 `resourceId` 사용.

### RESOURCE-EXPLORER-UI-DESIGN-010 — 전체 자원·역할 화면 상태 분포 카드 — **2026-09-16 DESIGN-016으로 개정(분리 API 존재 확인)**

- **흐름**: 루트 "전체 자원"·역할 선택 화면의 "노드 상태"·"가상머신 상태" 빈 카드(Figma 10:44313 빈 도넛 자리).
- **API**: `root/summary`·`role/{roleName}/summary`는 상태 카운트가 **노드+가상머신 합산 4종**만 제공(노드/VM 분리 없음). `role/{roleName}/areas` 행에는 `nodeStatus`·`vmStatus`가 있으나 페이지 단위라 합산 계산 금지(DIFF-009).
- **참고**: innogrid `DonutChart` + 범례(003 GPU 대시보드 도넛 카드 패턴), 색 = `NodeStatusBadge` 상태 토큰.
- **구성**: 두 카드를 **하나의 "자원 상태(노드+가상머신)" 도넛 카드**로 합친다 — 중앙 총계, 범례 Running/Pending/Stop/Error 카운트. 카드 제목에 "노드+가상머신 합산" 명시(합산 규칙은 서버 설명 그대로). 분리 카운트 API가 생기면 2카드로 복원(DIFF-038).
- **상태**: 총계 0 → 빈 도넛 + "집계된 자원이 없습니다" / 조회 실패 → 카드 오류.
- **수락**: 추가 요청 0건(summary 재사용), 카운트 합 = 총계 표시.

### RESOURCE-EXPLORER-UI-DESIGN-011 — 트리 항목 monitoringStatus 표식

- **흐름**: 트리 전체.
- **API**: 트리 `monitoringStatus` enum NOT_CONFIGURED·COLLECTING·UNAVAILABLE·NO_DATA(Swagger enum 확인).
- **참고**: innogrid `Tree.treeNodeIcon` render prop(노드 텍스트 커스텀 prop 없음 — MCP 확인) → 아이콘 우하단 상태 점 + `title` 툴팁.
- **구성**: COLLECTING·필드 없음 → 표식 없음 / NOT_CONFIGURED 회색 점 "수집 미설정" / NO_DATA 노란 점 "수집 데이터 없음" / UNAVAILABLE 빨간 점 "수집 불가". 헤더 경로 우측에도 같은 라벨 Badge(선택 노드 한정).
- **수락**: 대체 트리에서 4값 표식·툴팁 확인, 실서버(필드 누락)에서 표식 없음.

### RESOURCE-EXPLORER-UI-DESIGN-012 — PHYSICAL_ROOT("노드")·VM_ROOT("가상머신") 선택 화면

- **흐름**: 역할 > **노드** / **가상머신** 그룹 루트 선택.
- **API**: 전용 API 없음. `role/{roleName}/areas`가 kind(MDC|NAMESPACE) 컬럼을 가진 유일한 목록이며 kind 필터 파라미터는 계약에 없다.
- **참고**: `AreaListSection`(역할 화면 자원 영역 목록).
- **구성**: 헤더 + 안내 문구 "이 그룹의 하위 영역은 역할 화면의 자원 영역 목록에서 확인할 수 있습니다" + 역할 화면과 동일한 자원 영역 목록(전체 kind, 서버 페이징) — 서버가 kind 필터를 지원하지 않아 **행을 클라이언트에서 걸러내지 않는다**(부분 페이지 필터는 건수·페이지가 어긋남). kind 필터 API 추가 시 자동 적용 항목으로 B-2 기록.
- **수락**: 진입 `role/{roleName}/areas` 1건, 카드 없음.

### RESOURCE-EXPLORER-UI-DESIGN-013 — 수집 서비스 추가·편집·삭제 (Figma 10:47480·10:51885~52243 정의, 편집·삭제 확인 UI만 미정의)

- **흐름**: 물리 노드 > 로그/트레이스 탭 > [서비스 추가] / 행 선택 후 [편집]·[삭제].
- **API**: F `GET services/discovered`(1단계 옵션: serviceName·description·pid·port·capabilities[]), `POST services/validate`(2단계 "다음" 시 — `valid`·`issues[{field,message}]`), `POST services`(생성), `PUT services/{serviceId}`(편집), `DELETE services/{serviceId}`. 요청 body `CollectServiceRequest{serviceName, description, logCollection{enabled, syslogEnabled, logPaths[]}, traceCollection{enabled, ports[]}}`.
- **참고**: 위저드 = `AlarmPolicyWizardPage`(별도 라우트 `observability/resource-explorer/node/:nodeId/services/create`·`…/:serviceId/edit`, Stepper 3단계, 취소/이전/다음/생성 하단 바) · 삭제 = `PolicyDeleteDialog`(AlertDialog) · 폼 필드 라벨 = 010 `FieldLabel` · 토스트 = `mutationToast`.
- **구성**: 1단계 "서비스 선택" — Select(옵션: 탐지 서비스 이름 + 수집 가능 칩 로그/트레이스, Figma 10:51885). 2단계 "수집 설정" — 안내 박스(서버 규칙 문구 "로그 또는 트레이스 수집 중 하나 이상…") · 로그 수집 Switch → Syslog Switch + 로그 경로 입력 다중(+ 버튼) · 트레이스 수집 Switch → 포트 Select(탐지 포트) + 칩. "다음" = `validate` 호출 → `valid=false`면 `issues.field`를 입력 옆 오류 문구로(필드명 매핑: `logCollection.logPaths`·`traceCollection.ports` 등 응답 `field` 문자열 그대로 매칭, 매칭 실패 시 상단 목록) — Figma 10:52243 오류 상태. 3단계 "요약" — 서비스 선택·수집 설정 KeyValue 2블록, [생성]/[저장]. **편집**: Figma 미정의 → 동일 위저드를 2단계에서 시작(1단계는 읽기 전용 표시, 서비스 변경 불가), 제목 "서비스 편집", 최종 버튼 "저장". **삭제**: AlertDialog(error) "수집 서비스 삭제 — {serviceName}의 로그·트레이스 수집 설정이 삭제됩니다." 정확히 1행 선택 시 활성(Figma 버튼 3종 배치 준수).
- **상태·규칙**: `validate` 성공 ≠ 저장 성공(3단계 진입만). 생성/저장 성공 토스트 문구 **"수집 서비스 설정을 저장했습니다"** — 실제 수집 시작·수집기 반영으로 표현하지 않는다(DIFF-034). 저장 후 목록 invalidate, 상태 컬럼은 서버 `status`/`logStatus` 원값. 요청 중 중복 제출 차단(`isPending`), 실패 시 단계·입력 유지 + 서버 message. `discovered` 0건 → 1단계 안내 "탐지된 서비스가 없습니다"(다음 비활성). 라우트 이탈 시 draft 폐기(010 FR-023 준용).
- **수락**: 위저드 3단계 이동, 2단계 다음 시 `validate` 1건·오류 매핑, 생성 `POST` 1건 후 목록 재조회·토스트 1회, 편집 `PUT`, 삭제 `DELETE` 후 선택 해제. **검증 시 실서버 변경 호출 금지** → `window.fetch` 대체 응답으로만 확인.

### RESOURCE-EXPLORER-UI-DESIGN-014 — API 미지원·범위 외 화면의 안내 규칙

- **VM GPU 6종(501)**: 009 화면(VmGpuGroupOverview·VmGpuInstanceDetail·GPU 사이드패널)은 골격 유지, 데이터 영역은 "구현 전 API입니다"(재시도 없음) — fixture 표시 금지(DIFF-030 개정).
- **VM 하위 Disk·Disk I/O·Process·Process status·Swap·System·HW_***: API 없음 → 헤더 + "지원하는 조회 API가 없습니다"(기존 빈 상태 문구 유지, FR-029 개정).
- **로그/트레이스 서브탭·로그 상세 페이지·트레이스 상세 패널(Figma 정의, API 12종 — 2026-09-16 재확인)**: Clarify 2026-09-15 Q-6 **사용자 결정(B)** 유지 — 별도 feature. 이번 결정(Figma 미정의 조건 폐기)의 대상이 아니다. 로그/트레이스 탭은 수집 서비스 섹션만 렌더하고 서브탭 영역은 렌더하지 않는다.
- **수락**: 위 화면 선택 시 요청 0건(501 화면은 요청 후 501 표시), 가짜 데이터 없음.

---

## 2026-09-16 재검증 후속 설계 (DESIGN-015~018)

**배경**: "API 없음"으로 처리했던 항목을 Swagger 전수 재대조한 결과 3건이 오판정이었다(DIFF-039·040·041). 해당 화면을 기존 자원 탐색기 골격·innogrid 컴포넌트 재사용으로 설계한다. Figma 정의가 없는 부분은 동일 계층 화면(노드 CPU 개요·역할 화면·노드 알람 탭)을 그대로 따른다 — 새 시각 언어를 만들지 않는다.

### RESOURCE-EXPLORER-UI-DESIGN-015 — VM CPU 카테고리 "개요" 탭 (DIFF-039)

- **흐름**: 역할 > 가상머신 > Namespace > Infra > NodeGroup > **VM > CPU** 선택. 탭 = [개요 · 모니터링] (현재 [모니터링]만).
- **근거 API**: `GET /vm/cpu/summary?roleName?&nsId*&infraId*&nodeId*` → `CpuSummaryResponse{usedPercent, ioWaitPercent, systemPercent, stealPercent}` · `GET /vm/cpu/devices`(+`page`(1-based)·`size`·`sort`) → `PageResponse<VmCpuListItemResponse{socket, vendor, model, coreCount, threadCount, collectStatus}>`. 정렬 필드 `socket|vendor|model|coreCount|threadCount`.
- **참고 화면**: 노드 CPU 개요(`CpuOverview`, Figma 10:44963) — 카드 4 + CPU 목록. 응답 형태가 동일하므로 **같은 컴포넌트를 스코프 prop으로 일반화**한다(새 컴포넌트 생성 금지).
- **구성**: 카드 4(CPU Used · CPU I/O Wait · CPU System · CPU Steal, 단위 %, 기존 `card-cpu-*.svg` 재사용) + "CPU 목록" SectionCard(컬럼 소켓·벤더·모델·코어 수·스레드 수·수집 상태, 서버 정렬·페이지). 노드 CPU 목록과 달리 `baseClockGhz`·`lastCollectedAt`이 응답에 없으므로 **해당 컬럼을 만들지 않는다**.
- **상태**: null 지표 → "-"(미수집) / `vendor`·`model` null → "-"(서버 설명: `node_cpu_info` 미수집 시 논리 CPU 수만으로 1행) / 0건 → 빈 문구 / 실패 → 위젯 오류 + 다시 시도.
- **전제**: 트리 `nsId`·`infraId` 필드 제공(DESIGN-001). 미제공 시 종전대로 "식별자 미제공" 안내 — 이 설계로 바뀌지 않는다.
- **수락**: 개요 진입 요청 2건, 정렬·페이지 변경마다 `devices` 1건, 모니터링 탭 회귀 없음.

### RESOURCE-EXPLORER-UI-DESIGN-016 — 노드/가상머신 상태 도넛 분리 (DESIGN-010 개정, DIFF-040)

- **흐름**: 루트 "전체 자원" · 역할 화면.
- **근거 API**: `GET /root/node-status`·`/root/vm-status`(파라미터 없음) · `GET /role/{roleName}/node-status`·`/vm-status` → `ResourceStatusDistributionResponse{resourceKind, totalCount, statusCounts[{status, count}]}`.
- **개정 내용**: DESIGN-010의 "합산 도넛 1장"은 분리 API 부재를 전제로 한 임시안이었다 → **Figma 원안대로 "노드 상태"·"가상머신 상태" 2도넛으로 복원**한다. `StatusDonutCard`를 `{title, totalCount, statusCounts}` 입력으로 일반화해 2회 사용.
- **구성**: 카드 2장(각 중앙 총계 + 범례 Running/Pending/Stop/Error 카운트). 색은 기존 `NodeStatusBadge` 상태 토큰 유지. 총계 캡션은 서버 설명을 그대로 표기 — 루트 노드 도넛 "하이퍼바이저 수", 역할 노드 도넛 "물리 호스트 수", 역할 VM 도넛 "1세부 가상자원 + Tumblebug VM". **합산 규칙을 프론트가 다시 계산하지 않는다.**
- **상태**: `totalCount=0` → 빈 도넛 + "집계된 자원이 없습니다" / 카드별 독립 오류·재시도(요약 카드 쿼리와 분리) / `statusCounts`에 없는 상태는 0으로 표시하지 않고 **범례에서 생략**(서버가 내려준 버킷만).
- **주의**: `role/{roleName}/summary`의 4 상태 카드(합산)는 그대로 둔다 — 도넛과 값이 달라 보일 수 있으므로 도넛 캡션에 집계 대상을 명시해 구분한다.
- **수락**: 각 화면 진입 시 status 요청 2건 추가(총 요청 수 변화 기록), 범례 카운트 합 = 중앙 총계.

### RESOURCE-EXPLORER-UI-DESIGN-017 — 개별 가상머신 "알람" 탭 (DIFF-041)

- **흐름**: NodeGroup > **VM** 선택. 탭 = [개요 · 모니터링 · **알람**].
- **근거 API**: 010 `GET /monitoring/alarms/histories`·`/policies` 의 `resourceType=vm` + `resourceId`. 계약 설명 "resourceId — 자원 탐색기 알람 탭에서 사용", 값 규칙은 A-1 실측(트리 `resourceId` 그대로).
- **참고 화면**: 개별 노드 알람 탭(`AlarmHistoryPanel` scope `{roleName, resourceType:'node', resourceId}`) — **동일 패턴에 `resourceType:'vm'`만 교체**. 008은 알람 API를 직접 호출하지 않는다(DIFF-017 유지).
- **구성**: 노드 알람 탭과 동일(발생 이력 패널). 정책 패널은 노드 탭과 동일 기준으로 노출한다.
- **상태**: 0건 → 010 패널 기본 빈 문구 / 실패 → 010 패널 오류 UI.
- **전제·검증**: VM `resourceId` 실값(`TB:{nsId}/{infraId}/{vmName}` 형태 관찰)이 알람 필터에 실제 매칭되는지 로그인 세션에서 200 + 필터 동작으로 확인한 뒤 탭을 노출한다. 미확인 상태로 빈 목록을 "알람 없음"으로 보이게 하지 않는다.
- **수락**: 탭 진입 시 010 패널 요청이 `resourceType=vm&resourceId=…`로 나감, URL `tab=alarm` 복원.

### RESOURCE-EXPLORER-UI-DESIGN-018 — GPU 장치 알람 탭 (보류, DIFF-042)

- `resourceType=gpu`는 계약에 존재하나 `resourceId` 값 규칙이 정의되지 않았다(A-10). **값 규칙 확인 전까지 탭을 추가하지 않는다** — 잘못된 식별자로 조회하면 "알람 0건"이 사실처럼 표시되기 때문이다.
- 확인되면 DESIGN-017과 동일 구성으로 GPU 장치 화면에 [알람] 탭을 추가한다.

## 구현 상태 (2026-09-16 추가)

| ID | 상태 | 비고 |
|---|---|---|
| 010 | **개정 완료** | 합산 도넛 1장 → DESIGN-016 2도넛으로 교체됨(`StatusDonutCard` 일반화 재사용) |
| 015 | **구현 · 실응답 200 확인** | DIFF-039. 화면 노출은 트리 식별자 필드(B-1) 대기 — 실서버에서는 "식별자 미제공" |
| 016 | **구현 · 실응답 200 확인** | DIFF-040. 서버가 4 상태 버킷을 항상 내려줌 |
| 017 | **구현 · 실응답 + 필터 동작 확인** | DIFF-041. 실알람 1건 조회·오식별자 0건으로 필터 검증(T220 해소). 화면 노출은 B-1 대기 |
| 018 | 보류 | A-10 답변 대기 — GPU 장치 알람 탭 미구현 |

### RESOURCE-EXPLORER-UI-DESIGN-019 — 트리 `id` 파싱으로 가상머신 계열 식별자 확보 (DESIGN-001 개정)

- **배경**: DESIGN-001은 "`name`·`resourceId` 파싱 금지 + 필드 제공 전제"였다. 그러나 2026-09-16 실측에서
  ① 트리 응답에 `nsId`·`infraId`·`nodeGroupId`가 여전히 없고 ② 서버는 `resourceId` 원형을 받지 않으며(404, api-contract §11)
  ③ lazy 트리도 같은 필드만 반환한다는 것이 확인됐다. 필드 제공(B-1)을 기다리면 가상머신 계열 6화면이 무기한 대기한다.
- **결정(사용자, 2026-09-16)**: 트리 **`id`** 를 `:`로 분절해 파싱한다. 대상은 가상머신 계열뿐이며 `resourceId`는 계속 파싱하지 않는다.
- **구조 — 필드 우선 · 파싱 대체**: `nsNode.nsId ?? parseTreeId(nsNode.id)?.nsId ?? 미지원`.
  서버 필드가 오면 항상 그쪽이 이기므로, B-1이 반영되는 순간 파싱 경로는 코드 변경 없이 죽는다.
- **안전 실패**: 접두사와 세그먼트 수를 함께 검증해 어긋나면 `null` → 기존 `unsupported('missing-identifier')` 경로.
  값에 `:`가 섞이면 세그먼트 수가 어긋나 **틀린 값을 만드는 대신 거부**된다. 부분 파싱 값으로 요청하지 않는다.
- **격리**: 파싱은 `model/explorerIdentity.ts` 한 파일에만 둔다. 다른 곳에서 `id.split(':')` 금지.
- **추적**: `identitySource: 'field' | 'parsed'`로 현재 경로를 구분한다(쿼리 파라미터 아님).
- **범위 제외**: 물리 노드 계열(`MDC`·`PHYSICAL_HOST`·마운트·GPU 장치)은 표본이 없어 문법을 모르므로 파싱하지 않는다(C-3).
- **위험 인수**: `id` 문법은 OpenAPI에 없는 서버 내부 표현이다. 변경 시 타입 검사·린트에 걸리지 않고 런타임에서만 드러난다.
  완화는 안전 실패와 출처 추적이며, 근본 해소는 B-1뿐이므로 **백엔드 요청은 철회하지 않는다**.
- **수락 조건**: 실서버에서 Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 6화면이 실제 데이터를 렌더한다.
  형식이 어긋난 트리(대체 응답)에서는 요청 0건 + "식별자 미제공"이 유지된다.

## 구현 상태 (2026-09-16 Phase 5)

| ID | 상태 | 비고 |
|---|---|---|
| 001 | **개정** | 파싱 대체 경로 추가 — DESIGN-019 |
| 019 | **구현 · 실서버 검증 완료** | Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 6화면이 실데이터로 동작. C-2 해소(파싱값이 정답), 파싱 모듈 13케이스 통과. **구현 중 발견**: VM은 `vmId`(순수 id, API용)와 `vmResourceId`(원형, 알람용) 두 값이 필요 — api-contract §13 |

### DESIGN-019 보강 — VM 식별자 이원화 (2026-09-16 구현 중 확정)

"필드 우선 · 파싱 대체"는 `nsId`·`infraId`·`nodeGroupId`에만 적용된다. **VM id는 예외로 파싱값이 1순위**다.
트리 `resourceId`(`TB:ns/infra/vm`)를 `vm/*` API의 `nodeId`에 넣으면 404이고(api-contract §13),
반대로 알람 스코프 `resourceId`에는 그 원형이라야 매칭된다. 따라서 selection이 두 값을 함께 싣는다.
실서버에서 이 구분을 하지 않으면 VM 개요·VM CPU 전체가 404가 되고, 값을 반대로 넣으면 알람이 0건으로 보인다.

---

# Phase 6 설계 결정 (2026-09-17 — Swagger 재조사 반영)

**전제**: 사용자 지시 "[4] 디자인 미정의 화면 — 이번 변경 범위에 필요한 API가 지원되면 확정된 Figma 화면이 없다는 이유로 보류하지 않는다.
기존 자원 탐색기 및 프로젝트의 유사 기획·디자인을 참고하여 데이터 의미에 맞는 카드·목록·상세·탭·차트를 AI가 구성한다. innogrid UI를 최대한 재사용한다."

**설계 근거의 원천** (창작이 아니라 **기존 패턴 이식**임을 밝힌다):
- 카드 그리드 = 기존 `MetricCard` + `NodeOverview`/`CpuOverview` 레이아웃(DIFF-013·024)
- 목록 = 기존 `NodeListSection`/`FileSystemOverview` 서버 정렬·페이징 패턴(DIFF-012·023) + innogrid `Table`
- 모니터링 = 기존 `MonitoringTab` metric 표 구동 그리드(DIFF-033 · DESIGN-009)
- 상태 도넛 = 기존 `StatusDonutCard`(DESIGN-016)
- 정보 표 = 기존 `FileSystemDetail`/`NodeOverview` 정보 섹션(DIFF-015)

**공통 제약**: 서버가 주지 않는 값을 만들지 않는다. `null` → `-`. 빈 시리즈 → 빈 차트 + "수집 데이터 없음". 단순 JSON 덤프·Mock 금지.

**공통 로딩 상태 (DESIGN-021~028 전체 적용)**: 이 feature에 이미 확립된 패턴을 그대로 쓴다 — innogrid `Skeleton`.

- **카드 값**: `CpuOverview`·`FileSystemDetail`의 헬퍼를 재사용한다 —
  `const value = (text: string, pending: boolean) => pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text`.
  카드 **틀·제목·아이콘은 즉시 렌더**하고 값 자리만 Skeleton으로 둔다(레이아웃 점프 방지).
- **목록**: innogrid `Table`의 로딩 상태를 쓰고 헤더·컬럼 폭은 유지한다(`FileSystemOverview` 선례).
- **차트**: `MonitoringTab`의 기존 카드별 로딩 처리를 승계한다 — 카드 틀을 유지한 채 시리즈만 비운다.
- **위젯 단위**: 카드·목록·차트가 **각각 독립적으로** 로딩·성공·실패한다(plan R3 부분 실패와 같은 경계).
  화면 전체를 하나의 로딩으로 덮지 않는다 — 한 위젯이 느려도 나머지는 먼저 읽을 수 있어야 한다.
- **로딩 ≠ 미수집**: `Skeleton`(로딩 중) · `-`(미수집 `null`) · `0`(값 0)은 서로 다른 표기다(FR-066).
  로딩이 끝나기 전에 `-`를 먼저 보여주지 않는다.

헌법 I에 따라 이 로딩 표현을 Tailwind로 직접 구현하지 않는다. `Skeleton`은 `CpuOverview.tsx:2`·`FileSystemDetail.tsx:2`·`FileSystemOverview.tsx:2`에서 이미 검증된 컴포넌트다.

---

## RESOURCE-EXPLORER-UI-DESIGN-020 — 카테고리 화면의 스코프 일반화 (물리 노드 ↔ VM 공용)

- **근거**: DIFF-055 — 신규 카테고리의 응답 schema·metric enum이 노드와 VM에서 **동일 타입**이다.
  노드용·VM용 화면을 따로 만들면 같은 카드·같은 표를 11 × 2 벌 중복 작성하게 된다(CLAUDE.md §5 반복 UI 분리 기준).
- **결정**: 카테고리 화면 컴포넌트는 **스코프에 무관**하게 작성하고, 요청만 어댑터로 주입한다.

  ```ts
  /** 카테고리 조회 스코프 — 물리 노드(path nodeId)와 VM(query nsId/infraId/vmId)의 유일한 차이 */
  type CategoryScope =
    | { kind: 'node'; nodeId: string }
    | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string }
  ```

  `resourceExplorerApi.ts`는 `categoryPath(scope, category, suffix)` 1곳에서 URL과 파라미터를 만든다.
  화면 컴포넌트(`DiskIoOverview` 등)는 `CategoryScope`만 받고 노드/VM을 구분하지 않는다.
- **예외 3가지** (타입으로 드러낸다):
  1. `cpu/devices` 정렬 필드가 다르다 — 노드 9, VM 5 (DIFF-055). → 정렬 필드표를 스코프별로 분리.
  2. Memory·Network metric enum이 다르다 — 노드 Memory 5 / VM 9, 노드 Network 9(`NETWORK_TOTAL` 포함) / VM 8. → 기존처럼 표 분리 유지.
  3. **기간 파라미터 모드가 다르다** — 노드 GPU 2종만 `from/to/step`, 나머지 전부 `interval`(DIFF-050).
- **수락 조건**: 카테고리 화면 컴포넌트 안에 `nodeId`·`nsId` 같은 스코프 필드명이 등장하지 않는다.

## RESOURCE-EXPLORER-UI-DESIGN-021 — Disk I/O 카테고리 (노드·VM 공용, DIFF-051·052)

- **탭**: `개요` · `모니터링`
- **개요 — 카드 8** (`{scope}/disk-io/summary`): 장치 수 / 읽기 B/s / 쓰기 B/s / 읽기 IOPS / 쓰기 IOPS / 읽기 지연(ms) / 쓰기 지연(ms) / 평균 사용률(%)
  - B/s는 기존 네트워크 카드와 같은 **자동 단위 변환**(KB/s·MB/s·GB/s, DIFF-013)을 재사용한다. IOPS는 정수, 지연은 소수 1자리 + `ms`.
  - `deviceCount === 0` → 카드는 0으로 표시하고 목록은 빈 상태("수집된 블록 장치가 없습니다"). 오류로 만들지 않는다(계약: 장치 없으면 0).
- **개요 — 장치 목록** (`/disk-io/devices`): 기존 `NodeListSection` 서버 정렬·페이징 패턴. 컬럼 8종 = 응답 필드 1:1.
  - 사용률 컬럼만 기존 `GaugeCell`(% + 바) 재사용, 나머지는 수치.
  - 지연 `null`(구간 I/O 없음) → `-`. "0"으로 표기하지 않는다(의미가 다르다).
- **모니터링** (`/disk-io/metrics/trend`, 7 metric): 기존 `MonitoringTab` 그리드.
  - **`device` 필터 추가** — 장치 목록 응답의 `device` 값으로 채운 Select. 기본값 "전체 합산"(파라미터 생략).
    계약 설명("생략 시 전체 합산 — 지연은 IOPS 가중, 사용률은 평균")을 Select 옆 보조 문구로 노출해 합산 방식 오해를 막는다.
- **innogrid UI**: `Table`(정렬·페이징) · `Select`(device·interval) · `LineChart` · 기존 `MetricCard`·`GaugeCell`.

## RESOURCE-EXPLORER-UI-DESIGN-022 — Swap 카테고리 (DIFF-051·052)

- **탭**: `개요` · `모니터링` (목록 API 없음 → 목록 없음)
- **개요 — 카드 6** (`/swap/summary`): Total(GB) / Used(GB) / Free(GB) / Used(%) / Swap In(pages/s) / Swap Out(pages/s)
  - **스왑 미구성 VM 표현**: 계약상 `totalGb=0` + `usedPercent=null`. 이때 카드를 숨기지 않고
    상단에 `Badge(neutral)` "스왑 미구성"을 두고 사용률 카드는 `-`. 값 0과 미수집 `null`을 같은 표기로 뭉개지 않는다.
- **모니터링** (6 metric). `SWAP_USED_PERCENT`가 빈 시리즈여도 카드는 남기고 "수집 데이터 없음"(DIFF-033 정정 규칙 준수).

## RESOURCE-EXPLORER-UI-DESIGN-023 — System 카테고리 (DIFF-051·052)

- **탭**: `개요` · `모니터링`
- **개요 — 카드 7** (`/system/summary`): 가동 시간 / Load 1 / Load 5 / Load 15 / 코어 수 / 컨텍스트 스위치(/s) / 인터럽트(/s)
  - `uptimeSeconds`는 **초**다. 표기 변환은 프론트 책임(계약 명시) → `explorerFormat`에 `formatUptime(seconds)` 추가: `12일 3시간` 형태.
    기존 노드 정보의 `uptimeDays`(number)와 **다른 필드**이므로 포맷 함수를 공유하지 않는다.
- **개요 — 시스템 정보 표** (`/system/info`): 호스트명·OS 이름·OS 버전·커널 릴리스·아키텍처·부팅 시각·수집 상태·마지막 수집 (8행)
  - 기존 `FileSystemDetail`의 정보 표 패턴 재사용. `collectStatus=UNAVAILABLE`이면 표 상단에 `Badge(warning)` "수집 불가" + 값은 `-`.
  - **VM에서 이 표와 `vm/info`(G2)는 다른 것이다** — 계약 명시("Tumblebug 이 아는 VM 사양·이미지는 vm/info"). 게스트 OS 실측 ↔ Tumblebug 메타. 화면에서 합치지 않는다.
- **모니터링** (5 metric): Load 3종은 단위 없음(축 단위 표기 생략), 스위치·인터럽트는 `/s`.

## RESOURCE-EXPLORER-UI-DESIGN-024 — Process 카테고리 (DIFF-051·052)

- **탭**: `개요` · `모니터링`
- **개요 — 카드 5** (`/process/summary`): 실행 중 / 블록 / 전체 프로세스 / 스레드 / fork 발생률(/s)
- **개요 — 상태별 프로세스 수** (`processesByState: StateCount[]`): 코드값(R/S/D/Z/T…)이 서버에서 온다.
  - **상태 코드 → 한글 라벨 매핑을 만들지 않는다**(계약에 enum·설명 없음 → 추측 금지). **서버 코드 원값 + 개수**를 칩 목록으로 표시한다.
  - 기존 `StatusStackBar`는 `RUNNING|PENDING|STOP|ERROR` 4버킷 전용이라 **재사용하지 않는다**.
- **콜렉터 미탑재 표현**: `processCount`·`threadCount`가 `null`이고 `processesByState`가 빈 목록이면
  `Badge(neutral)` "`--collector.processes` 미탑재 — 전체 프로세스·스레드·상태별 수집 없음" + 해당 카드는 `-`.
  실행 중·블록·fork 카드는 정상 표시한다(이쪽은 항상 수집된다).
- **모니터링** (5 metric): `PROCESSES_TOTAL`·`THREADS`는 콜렉터 없으면 빈 시리즈 — 카드는 남기고 "수집 데이터 없음".

## RESOURCE-EXPLORER-UI-DESIGN-025 — Service Status 카테고리 (DIFF-051·052)

- **탭**: `개요` · `모니터링`
- **개요 — 카드 6** (`/service-status/summary`): 전체 / active / inactive / failed / activating / deactivating
  - `failed > 0`이면 failed 카드에 `Badge(error)`. 색은 기존 `NodeStatusBadge` 팔레트를 따르되 **상태 enum이 다르므로 매핑을 공유하지 않는다**.
  - `--collector.systemd` 없으면 **전 필드 `null`** → 카드 6장 모두 `-` + 상단 `Badge(neutral)` "systemd 수집 미탑재". 0으로 표시하지 않는다.
- **개요 — systemd 유닛 목록** (`/service-status/units`): 컬럼 3(유닛명·유형·상태) + **서버 필터**
  - `state` Select 5종(`ACTIVE|INACTIVE|FAILED|ACTIVATING|DEACTIVATING`) + `keyword` 검색(유닛명 부분일치)
  - 기존 `NodeListSection`의 서버 필터·검색·정렬·페이징 패턴(DIFF-012)을 그대로 이식. 정렬 `name|type|state`.
  - 상태 셀은 `Badge` 원값. **한글 번역하지 않는다**(systemd 표준 용어).
- **모니터링** (3 metric): 유닛 수 시계열 — 정수 축.

## RESOURCE-EXPLORER-UI-DESIGN-026 — VM File system 카테고리 (DIFF-052)

- **결정**: **노드 File system 화면(E6·E7·E9·E10, DIFF-024)을 그대로 재사용**한다. 응답 schema가 동일하고(DIFF-055) 카드 8·목록 7·마운트 카드 6·정보 4 구성이 같다.
  DESIGN-020의 `CategoryScope` 주입만으로 성립하므로 **새 컴포넌트를 만들지 않는다**.
- **트리 하위 마운트 노드**: 노드와 같이 `FILE_SYSTEM` 자식 = 마운트. `mountPath`는 `resourceId` 필드에서만 얻는다(DIFF-024·A-2 규칙 승계, `name` 파싱 금지).
- **404 처리**: `mount/summary`·`mount/info`는 "표본 없는 마운트"에서 404다(계약 명시).
  → 404를 **오류 토스트로 띄우지 않고** "이 마운트의 수집 표본이 없습니다" 빈 상태로 표시한다. 다른 404(값 오류)와 구분되지 않으므로 **문구를 단정하지 않는다**.
- **기간**: VM은 `interval`, 노드는 이제 `interval`(DIFF-050) — **두 스코프가 같아졌다**. `from/to/step` 분기가 FS에서 사라진다.

## RESOURCE-EXPLORER-UI-DESIGN-027 — 물리 노드 그룹(PHYSICAL_ROOT) 화면 (DIFF-056)

- **DESIGN-012 폐지**: "전용 API 없음 → 역할 자원 영역 목록 재표시"를 **전용 화면**으로 대체한다.
- **역할 `areas` 목록과의 중복은 의도된 계층 구조다**: 역할 화면은 MDC+Namespace를 한 목록으로(`kind` 혼합), 그룹 루트는 각 종류만 따로 보여준다. 같은 자원이 두 계층에 나타나는 것은 트리 구조상 정상이며 어느 쪽도 제거하지 않는다(DIFF-060).
- **탭**: `개요` 단독. (알람 스코프에 그룹 단위 값이 없다 — DIFF-036과 같은 이유로 알람 탭 없음)
- **구성** (위에서 아래로):
  1. **KPI 카드 3** (`physical-root/summary`): MDC 수 / 물리 호스트 수 / 가상자원 수
     - `vmCount`는 계약상 "**호스트 위 1세부 가상자원** 수"다. 라벨을 "가상머신"이 아니라 **"가상자원"**으로 쓴다 —
       가상머신 그룹의 Tumblebug VM과 **다른 모수**이므로 같은 말로 부르면 두 그룹 수치가 안 맞는 것처럼 보인다.
  2. **상태 카드 4** (`summary`의 running/pending/stop/error): 기존 역할 화면 카드 스타일 재사용, Pending 보라(DIFF-010·028)
  3. **노드 상태 도넛 1** (`physical-root/node-status`): 기존 `StatusDonutCard` 재사용(DESIGN-016). 제목 "노드 상태", 총계 = 물리 호스트 수
  4. **MDC 목록** (`physical-root/mdcs`): 컬럼 = MDC 이름 / 노드 수 / 노드 상태 / 가상자원 수 / 가상자원 상태
     - 상태 컬럼은 계약 설명대로 **스택바** → 기존 `StatusStackBar` 재사용(4버킷 = `ResourceStatusSummary`와 일치)
     - 이름 클릭 → 트리 `MDC` 노드 선택(기존 `findTreeIdByResource(items,'MDC',mdcId)` 패턴, DIFF-012). 매칭 실패 시 링크 대신 텍스트
     - `keyword` 검색 + 정렬 `name|nodeCount|vmCount` + 페이징 — 서버 위임
- **도넛 중복에 대한 판단**: `node-status`가 역할 패널과 같은 값이라는 계약 설명이 있으나, **별도 요청을 쓴다**(DIFF-060).
  역할 화면과 그룹 화면은 서로 독립적으로 열리고 캐시 키가 다르며, 같은 값이라는 보장이 계약 설명뿐이라 화면 간 값을 옮겨 쓰지 않는다.

## RESOURCE-EXPLORER-UI-DESIGN-028 — 가상머신 그룹(VM_ROOT) 화면 (DIFF-057)

- **탭**: `개요` 단독 (알람 스코프 없음)
- **구성**:
  1. **KPI 카드 3** (`vm-root/summary`): Namespace 수 / Infra 수 / 가상머신 수
  2. **상태 카드 4**: running/pending/stop/error
  3. **가상머신 상태 도넛 1** (`vm-root/vm-status`): 총계 = **Tumblebug VM 수**(계약 명시) — 부제에 모수를 밝혀 물리 그룹과 혼동을 막는다
  4. **Namespace 목록** (`vm-root/namespaces`): 컬럼 = Namespace 이름 / nsId / Infra 수 / VM 수 / VM 상태(스택바) / 수집 상태
     - 이름 클릭 → 트리 `NAMESPACE` 선택(`nsId` 필드 기준, DIFF-048 이후 필드가 있으므로 파싱 불필요)
     - `keyword`는 **이름과 nsId 양쪽**을 검색한다(계약 명시) → 검색창 placeholder에 "이름 또는 nsId"
     - 행별 `tumblebugUnavailable` → DESIGN-029
     - 정렬 `name|infraCount|vmCount` + 페이징 — 서버 위임
- **물리 그룹과의 구분**: 두 화면은 카드 수·목록 컬럼이 다르므로 공용 컴포넌트로 합치지 않는다.
  공유하는 것은 `MetricCard`·`StatusDonutCard`·`StatusStackBar`·`Table` 등 **기존 공통 부품**뿐이다.

## RESOURCE-EXPLORER-UI-DESIGN-029 — `tumblebugUnavailable` 표시 (DIFF-058)

- **의미**(계약): "이번 갱신에서 Tumblebug 조회가 하나라도 실패해 **이전 값이 섞여 있음**" = 부분 최신성 경고. 오류가 아니다.
- **결정**:
  - 요약(`vm-root/summary`·`namespace/summary`)에서 `true`면 KPI 카드 그룹 위에 `Badge(warning)` + 문구
    "일부 Tumblebug 조회가 실패해 이전 값이 섞여 있을 수 있습니다".
  - 목록 행(`vm-root/namespaces`)에서 `true`면 해당 행에 같은 배지를 **행 단위**로 표시한다.
  - **값을 숨기지 않고, 오류 상태(`WidgetStateNotice`)로 바꾸지 않으며, 재시도 버튼을 붙이지 않는다** — 요청은 성공했다.
- **근거**: 없는 데이터를 만들지 않는 것과 마찬가지로, **있는 데이터를 오류로 위장하지도 않는다**(FR-042·SC-006의 취지).

## RESOURCE-EXPLORER-UI-DESIGN-030 — 트리 식별자 필드 반영과 파싱 폐지 경로 (DIFF-048)

- **배경**: 트리에 `nsId`·`infraId`·`nodeGroupId`·`vmId`가 추가됐다(B-1 충족). DESIGN-019의 `id` 파싱은 존재 이유를 잃는다.
- **결정 — 2단계로 나눈다**:
  1. **지금**: `resolveSelection`의 VM id 취득을 **필드 우선**으로 되돌린다.
     현재는 VM만 "파싱 1순위"였다(DESIGN-019 보강) → `item.vmId ?? parseTreeId(item.id)?.vmId ?? 미지원` 순서로 통일.
     `nsId`·`infraId`·`nodeGroupId`는 이미 필드 우선이라 변경 없다.
  2. **A-12 해소 후**: 실측으로 트리 `vmId` 값이 §13의 순수 id임이 확인되면 `model/explorerIdentity.ts`와 `identitySource`를 **삭제**한다.
- **즉시 삭제하지 않는 이유**: 신규 필드의 **값 형식이 문서에 없다**(A-12). 만약 `vmId`가 `resourceId` 원형이라면
  필드 우선으로 바꾸는 순간 VM 계열 전 화면이 404가 된다(§13에서 실증된 실패 양상). 파싱 fallback은 그 사이의 안전망이다.
- **`vmResourceId`는 남는다**: 알람 스코프에는 여전히 트리 `resourceId` 원형이 필요하다(DESIGN-019 보강 · DIFF-041). 이원화 자체는 폐지 대상이 아니다.
- **수락 조건**: `identitySource === 'field'`가 실서버 전 VM 계열 화면에서 관측되고, 요청이 200이다.

## RESOURCE-EXPLORER-UI-DESIGN-031 — 그룹 루트 캐시 분리 (DIFF-060)

- **문제**: 물리 노드 그룹·가상머신 그룹은 **둘 다 `roleName`만으로 식별**된다. Query Key를 `['resource-explorer','role',roleName,…]`로만 두면
  역할 화면·물리 그룹·가상 그룹 **3화면이 같은 키를 공유**해 물리 KPI 자리에 가상 KPI가 표시될 수 있다.
- **결정**: 키에 계층 리터럴을 반드시 넣는다.
  - 역할: `['resource-explorer','role',roleName,'summary'|'node-status'|'vm-status'|'areas',…]`
  - 물리 그룹: `['resource-explorer','role',roleName,'physical-root','summary'|'node-status'|'mdcs',…]`
  - 가상 그룹: `['resource-explorer','role',roleName,'vm-root','summary'|'vm-status'|'namespaces',…]`
- **무효화 범위**: 자동 갱신(60초, DIFF-020)과 수동 새로고침은 **현재 선택 계층의 prefix만** 무효화한다.
  `['resource-explorer','role',roleName]`으로 무효화하면 세 화면이 함께 재요청되어 불필요한 3배 요청이 발생한다.

---

## 구현 상태 (2026-09-17 Phase 6 — 명세 단계)

| ID | 상태 | 비고 |
|---|---|---|
| 012 | **폐지** | 전용 API 신설(DIFF-056·057) → DESIGN-027·028로 대체 |
| 019 | **해소(모듈 삭제)** | 2026-09-18 실측으로 A-12 해소 → `explorerIdentity.ts`·`identitySource` 삭제, 필드 단독 해석으로 단일화(T361~T365) |
| 020~031 | **명세 확정 · 미구현** | 이번 단계는 소스 구현 없음(사용자 지시). 코드 주석에 **완전 표기**(`RESOURCE-EXPLORER-UI-DESIGN-0NN`)를 남긴다 |

**주석 규약(승계)**: 구현 시 각 결정의 ID를 해당 코드 지점 주석에 **완전 표기**로 남긴다 — 기존 규약(`grep -rn "RESOURCE-EXPLORER-UI-DESIGN" src`)과 동일.
DIFF ID도 같다(`RESOURCE-EXPLORER-API-UI-DIFF-0NN`). 위치는 api-query-contract §11에 지정한다.

### DESIGN-030 해소 기록 (2026-09-18 — T361~T365)

A-12 실측(quickstart §F)으로 트리가 `nsId`·`infraId`·`nodeGroupId`·`vmId`를 **모두 순수 id 필드**로 제공함이 확인돼
파싱 fallback을 삭제하고 **필드 단독 해석**으로 단일화했다.

- **삭제**: `model/explorerIdentity.ts`(파일) · `IdentitySource` 타입 · `ExplorerSelection` 5 kind의 `identitySource` 필드 ·
  `resolveSelection`의 `pick()`·`sources`·`identityOf()`·`source()`
- **유지**: `vmResourceId`(알람 스코프용 `resourceId` 원형) — 이원화 자체는 폐지 대상이 아니다(DIFF-041).
  필드 누락 시 `unsupported('missing-identifier')` 방어 경로도 유지한다(트리 응답이 달라지면 조용히 깨지지 않게).
- **카테고리 노드 주의**: 실측에서 카테고리 노드는 `vmId`가 `null`이고 `resourceId`만 갖는다.
  그래서 조상 체인의 `VIRTUAL_MACHINE`에서 `vmId`를 얻는 구조가 필수다.
- **효과**: OpenAPI에 없는 트리 `id` 문법(api-contract §12)에 대한 **코드 의존이 0**이 됐다.
  §12는 참고 기록으로만 남는다 — 백엔드가 `id` 형식을 바꿔도 화면이 깨지지 않는다.

**검증**(T365): 콘솔에서 VM 계열 5 kind 모두 `identitySource` 키 부재 확인 · 카테고리 노드가 조상에서 `vmId` 취득 ·
필드를 `null`로 만들면 `missing-identifier`로 안전 실패 · 브라우저에서 Namespace·Infra·NodeGroup·VM·VM CPU·VM Swap 렌더 및
알람 스코프가 `resourceId` 원형을 전송 · `Disk` 펼침 전용 동작 유지 · TypeScript·ESLint·build 통과.

## RESOURCE-EXPLORER-UI-DESIGN-032 — VM GPU 화면: 대시보드 집계 API 차용 (2026-09-18)

- **배경**: `resource-explorer/vm/gpu/**` 7 operation은 실측에서 **403 = 미매핑**이다(A-13). 그래서 종전에는 "구현 전 API" 안내만 표시했다.
  사용자 지적으로 전 태그를 재대조한 결과 **`GPU 대시보드` 태그가 `vmId` 필터를 받고 전부 200**임이 확인됐다(DIFF-061).
- **결정(사용자, Q-14 = 옵션 1)**: 집계 지표라도 지금 화면을 연다. `GPU_GROUP`만 대상이며 `GPU_DEVICE`는 안내를 유지한다
  (VM 스코프 개별 GPU 조회 API가 없다).
- **구성** (Figma 미정의 → 기존 카테고리 패턴 이식):
  - **출처 안내 배너**(상시) — 뒤에 서술한 두 한계를 화면에서 밝힌다.
  - 개요: 집계 카드 6(할당·유휴·고활용 GPU 수 / VRAM Utilization / VRAM Used·Total / Peak VRAM)
    + GPU 할당 단위 목록(`rankings/gpus`, 유형·할당 방식·Utilization)
  - 모니터링: metric 4종(`GPU_UTILIZATION`·`VRAM_UTILIZATION`·`VRAM_USED`·`PEAK_VRAM`) × GPU별 계열
- **API 재사용**: 003(`features/gpu-dashboard/api/gpuDashboardApi`)의 DTO·fetch 함수를 그대로 쓴다. 같은 endpoint 계약을
  두 곳에 선언하지 않기 위함이며, 008이 010 알람 패널을 재사용한 선례(DIFF-017)와 같은 방식이다(헌법 III).
- **화면에 반드시 밝히는 한계 2가지**:
  1. **집계다** — `vm/gpu/*`가 주려던 *인스턴스별* util·VRAM·타입·할당 정보가 아니다.
  2. **식별자 미검증(A-14)** — 대시보드 `vmId`가 트리 `vmId`와 같은 체계인지 확인할 표본이 없었다(GPU 장착 VM 0건).
     값이 다르면 GPU가 있어도 0으로 보이므로, 사용자가 "GPU 없음"과 "식별자 불일치"를 구별할 수 있어야 한다.
- **계약 주의**: `from`/`to`는 **ISO 8601 필수**(Unix 초는 403). `step`은 받지 않는다 — 노드 GPU의 `from/to/step`과 다른
  **제3의 기간 모드**라 `MonitoringTab`에 끼우지 않고 화면 안에서 프리셋 Select + `SeriesChart`로 직접 구성했다.
  VRAM 단위는 **MB**다(`*Mb`) — 노드 GPU의 GB와 섞지 않는다.
- **교체 예정**: `vm/gpu/*`가 열리면 이 화면은 **대체된다**. 그래서 query key를 `gpu-aggregate`로 분리해 캐시가 섞이지 않게 했다.
- **구현 중 발견**: innogrid `Table`은 `pagination`/`sorting` 제어 props 없이 렌더하면 `getCanNextPage`에서 런타임 오류가 난다.
  서버 페이징이 없는 목록(`rankings/gpus`는 `limit`만)에도 제어 상태를 지역으로 제공해야 한다.
