# API ↔ UI 차이 대응표: 통합 토폴로지

**Feature**: 024-integrated-topology | **작성일**: 2026-09-08 | **기준**: Figma 1:33121(툴바 1:33888·본문 캡처 425:77841)·425:77843(상세 캡처), spec.md FR-001~035, contracts/api-contract.md, Swagger 태그 `통합 토폴로지`, 사용자 실측 `GET /api/v1/topology`

처리 원칙: API 계약은 Swagger + 실측, 현재 범위는 사용자 요청·백엔드 안내, 시각 표현은 캡처 + 기존 디자인 시스템. 근거 있는 차이는 AI가 확정. API 미지원은 fixture·가짜 성공으로 대체하지 않는다. **계약 모순·의미 불명만 미확정**. 코드에는 동일 ID 주석을 남긴다(ui-contract §9).

결정 상태: `판단 확정` / `유지` / `미확정(백엔드)`.

| ID | Figma / FR | API 근거 | 차이 | 판단 결과 | UI 영향 | 코드 위치(예정) |
|---|---|---|---|---|---|---|
| TOPOLOGY-API-UI-DIFF-001 | 1:34566 검색창 · FR-032 | 검색 파라미터 없음 | Figma 툴바 검색창 ↔ API 미지원, 사용자 범위 제외(멀티 OpenStack 확장 시 예정) | **판단 확정(제외)**: 렌더하지 않음. 클라이언트 검색 대체 기능도 없음 | 툴바 좌측 Select만 | `components/TopologyToolbar.tsx` |
| TOPOLOGY-API-UI-DIFF-002 | 1:34510 별칭 표기 토글 · FR-032 | 메인 응답에 alias 없음(대시보드 세대 API에만 존재, 미사용) | 별칭 토글 ↔ 데이터 없음 | **판단 확정(제외)** | 우측 토글 2개(컴퓨트·네트워크) | `components/TopologyToolbar.tsx` |
| TOPOLOGY-API-UI-DIFF-003 | 캡처 좌하단 잠금 아이콘 · FR-027 | — | 용도 미확정(드래그 잠금 추정), 조회 전용 | **판단 확정(제외)**: 컨트롤 3개(+ − fit)만 | | `components/CanvasControls.tsx` |
| TOPOLOGY-API-UI-DIFF-004 | 425:77843 관리 상태·유형·IP 버전·DHCP·포트 수·포트 관리 상태 · FR-020 | `GET /topology/networks/{id}` NetworkDetail: `adminStateUp networkType`, subnets `ipVersion enableDhcp portCount`, ports `adminStateUp` | 메인 응답에 없고 상세 API에 있음 | **판단 확정**: 네트워크 노드 선택 시 지연 조회, 전부 렌더 | 패널 로딩·오류 상태 | `hooks/useTopologyDetailQuery.ts`, `components/detail/NetworkDetailContent.tsx` |
| TOPOLOGY-API-UI-DIFF-005 | 425:77843 `페이지로 이동` 버튼 · FR-023 | 후보 라우트 `/network/subnet/:subnetId`·`/network/ip-address/:ipId`·`/network/zone/:zoneId`·`/asset/virtual`은 fixture 화면(`api/` 없음) | 버튼 ↔ OpenStack 자원 ID와 대응하는 라우트 없음 | **판단 확정(미렌더)**: 대응 화면 API 연동 후 별도 단계 | 패널 하단 버튼 영역 없음 | `components/TopologyDetailPanel.tsx` |
| TOPOLOGY-API-UI-DIFF-006 | 1:33898 배포영역 Select · FR-002·004 | `DeployZone{name,provider,configured}` id 없음. `GET /topology?deployZone` "현재는 무시됨" | 선택 식별자 없음, 파라미터 무시 | **판단 확정**: 값=`name`, `deployZone=name` 전송(Swagger 정의 파라미터), key 포함. 서버 무시 안내 텍스트 표시. 가짜 zoneId 생성 금지 | Select 우측 안내 문구 | `api/topologyApi.ts`, `hooks/useTopologyTreeQuery.ts`, `TopologyToolbar.tsx` |
| TOPOLOGY-API-UI-DIFF-007 | Select 옵션 · FR-003 | `configured: boolean`, 의미 미기재 | `configured=false` 의미 | **판단 확정(해석)**: 연동 미설정 → 옵션 `(미설정)` 표기, 선택 시 tree 미조회 + 안내. 초기 선택 첫 `configured=true`. **의미 검증은 미확정(백엔드)** | 미설정 상태 화면 | `pages/IntegratedTopologyPage.tsx` |
| TOPOLOGY-API-UI-DIFF-008 | US2 라우터 그룹 · FR-011 | `routers[]`/`routersWithoutGateway[]` 동일 RouterNode, 설명 "그룹 3종은 배열로 분리" | null 여부 vs 배열 위치 | **판단 확정**: 배열 위치로 소속 결정. `routers[]`의 gateway null은 게이트웨이 노드 생략 + `console.warn` 없이 DIFF 기록만 | 없음 | `model/graphModel.ts` |
| TOPOLOGY-API-UI-DIFF-009 | US2 외부 네트워크 · FR-030 | 세 그룹은 `NetworkProject` 하위. `externalGateway.networkId`가 외부 네트워크 id | 한 자원이 게이트웨이 노드·외부 네트워크 카드 둘로 표시 | **판단 확정**: 표시 노드 ID(경로) ≠ 자원 ID. 선택 시 같은 `kind+resourceId` 모두 강조 | 강조 다중 | `model/graphModel.ts`, `components/TopologyCanvas.tsx` |
| TOPOLOGY-API-UI-DIFF-010 | FR-029 식별자 | zone·host에 id 없음, `hypervisors/{hostname}` | 이름이 식별자인 자원 | **판단 확정**: zone/host `name`을 resourceId로 사용, 그 외 서버 id. 포트는 `portId` | 없음 | `model/graphModel.ts`, `api/topologyMapper.ts` |
| TOPOLOGY-API-UI-DIFF-011 | 두 레이어 연결 · FR-030·021 | 확정 키 포트 `vmId` ↔ `VmSummary.id`만 | 캡처에 레이어 간 연결선 없음 | **판단 확정**: 연결선 없음, 상하 분리. VM 선택 시 같은 `vmId` 포트 행 강조. 이름 매칭 금지 | 강조만 | `model/graphModel.ts`, `components/nodes/NetworkCard.tsx` |
| TOPOLOGY-API-UI-DIFF-012 | FR-009·012a | Swagger `NetworkNode{serverId,vmName,ip,status}`(실제 소유자는 태그 `토폴로지 > 가상서버 그룹`의 맵 노드 — 022 api-ui-differences 참조) ↔ 실측 네트워크 `{id,name,status,adminStateUp,mtu,shared,external,subnets[]}` | 문서 스키마 이름 충돌 | **판단 확정**: 실측 형태를 DTO로 선언, Swagger NetworkNode 미사용. 런타임 MappingError로 불일치 노출. `externalNetworks[]` 항목 형태는 **미확정(백엔드)**(실측 빈 배열) | 계약 불일치 시 오류 화면 | `api/topologyApi.ts`(DTO 주석), `api/topologyMapper.ts` |
| TOPOLOGY-API-UI-DIFF-013 | US5 비네트워크 노드 · FR-020·022 | routers/projects/servers/hypervisors 상세 존재 | 캡처는 네트워크 패널만 | **판단 확정(사용자 Option B)**: 5유형 지연 조회, KV + 배열 표. 가용영역·게이트웨이·포트 행은 메인 필드만 | 패널 유형 6종 | `components/detail/*` |
| TOPOLOGY-API-UI-DIFF-014 | 게이트웨이 노드 상세 | `ExternalGatewayRef{networkId,networkName,ipAddress}`에 포트 id 없음 → `/topology/ports/{id}` 호출 불가 | 상세 API 있으나 식별자 없음 | **미확정(백엔드)**: 게이트웨이 포트 id 제공 요청. 확인 전 메인 필드(네트워크명·IP)만 KV | KV 2행 | `hooks/useTopologyDetailQuery.ts` |
| TOPOLOGY-API-UI-DIFF-015 | 상세 패널 컨테이너 | 설치본 `Drawer{isOpen,onClose,placement}` 존재하나 **innogrid-ui MCP 문서 46종에 없음** | 미검증 컴포넌트 | **판단 확정**: Drawer 미사용(헌장 I — MCP 미검증 금지). `resource-explorer/components/SidePanel.tsx` 패턴으로 feature 내 직접 구현. 폭은 캡처 1085/1920 → `w-[900px] max-w-[60%]`(기존 SidePanel 780과 절충) | 없음 | `components/TopologyDetailPanel.tsx` |
| TOPOLOGY-API-UI-DIFF-016 | 캡처 기본 정보 1열 KV | — | 공통 `KeyValueTable`은 2열 페어링 | **판단 확정**: 공통 컴포넌트 재사용(2열). 시각 차이만 | KV 2열 | `components/detail/*` |
| TOPOLOGY-API-UI-DIFF-017 | 캡처 포트 표 상태 칩 `Active`/`Down`/`Up` | `status`·`adminStateUp` 자유 문자열/boolean | Badge color 매핑 | **판단 확정**: `ResourceStatus.kind` active→important, down→neutral, error→error, unknown→neutral+원문; adminStateUp true→important "Up", false→neutral "Down" | 없음 | `model/statusPresentation.ts` |
| TOPOLOGY-API-UI-DIFF-018 | 컴퓨트 레이어 노드 형태 | — | 캡처에 컴퓨트 노드 없음 | **판단 확정**: 네트워크와 동일 카드 규격, VM은 프로젝트 카드 내부 행(포트 행과 대칭). 상태 점+텍스트 | | `components/nodes/ProjectVmCard.tsx` |
| TOPOLOGY-API-UI-DIFF-019 | VM 상태 · FR-014 | `status` enum 미기재(실측 `ACTIVE`) | 색상 규칙 | **판단 확정**: `ACTIVE→active(good) SHUTOFF→shutoff(neutral) PAUSED→paused(warning) 기타→unknown(neutral+원문)`. 기존 프로젝트에 ACTIVE/SHUTOFF 선례 없음(vsg는 powered-on/off) → 신규 매핑, ACTIVE로 기본값 금지 | | `model/statusPresentation.ts` |
| TOPOLOGY-API-UI-DIFF-020 | 물리노드 상태 · FR-013 | `state:"up"` `status:"disabled"` 소문자 실측 | VM enum과 별개 | **판단 확정**: `HostState{state,status}` 2값 병기, up∧enabled→good, up∧disabled→warning, down→error, 미지 값→neutral+원문 | | `model/statusPresentation.ts` |

## 미확정 요약 (백엔드 확인 필요)

1. DIFF-012 `externalNetworks[]` 항목 형태.
2. DIFF-014 외부 게이트웨이 포트 id.
3. DIFF-007 `configured=false` 의미.

## Swagger 실측 vs 백엔드 안내 차이 기록 (FR-034)

| 항목 | 백엔드 안내 | Swagger/실측 | 처리 |
|---|---|---|---|
| 포트 필드 | `vmName, ipAddress, macAddress, status` | 실측 `+ portId, vmId` | 추가 필드 채택(식별·강조 키) |
| 라우터 필드 | `externalGateway{networkName, ipAddress}` | `+ networkId`, `+ adminStateUp` | 채택 |
| 네트워크 필드 | `name, mtu, shared, external, status` | `+ id, adminStateUp` | 채택 |
| 그룹 위치 | 명시 없음 | `NetworkProject` 하위 | 프로젝트별 그룹 박스 |
| Swagger NetworkNode | — | `{serverId,vmName,ip,status}` (충돌) | 미사용(DIFF-012) |
| deploy-zones | `name, provider, configured` | 동일(010 실측의 Map 응답은 구버전) | — |

## 구현 중 확인 사항 (2026-09-08 구현·브라우저 검증)

| ID | 항목 | 내용 | 코드 위치 |
|---|---|---|---|
| TOPOLOGY-API-UI-DIFF-021 | 배포영역 선택 강조 범위 | 게이트웨이 노드의 자원은 외부 네트워크(networkId)이므로 게이트웨이 ↔ 외부 네트워크 카드를 서로 강조한다(DIFF-009 보강). 실측에서 같은 `public` 게이트웨이가 라우터 2개에 각각 노드로 표시되어 둘 다 강조됨 확인 | `components/TopologyCanvas.tsx` selectedNodeIds |
| (기록) 라우트 handle | research R-10의 "menuTree로 breadcrumb·title 자동" 가정은 틀림 — `router.tsx` `pageHandles`에 명시 항목이 필요했다 | `src/app/router.tsx` |
| (기록) Table 높이 | innogrid-ui Table은 가상 스크롤이라 높이 확정 컨테이너가 없으면 행이 렌더되지 않는다(헤더만 표시). 행 수 기반 높이 지정으로 해결 | `components/detail/DetailSectionTable.tsx` |
| (기록) 503 | Vite dev 프록시가 abort된 요청을 503으로 기록(StrictMode 이중 마운트·key 변경). 직접 호출은 200. UI 영향 없음 | quickstart 실행 기록 |

실제 코드 주석 위치(`grep -rn TOPOLOGY-API-UI-DIFF src`): 001·002·006·007(툴바), 003(CanvasControls), 004·013·016(detail/DetailContents), 005·015(TopologyDetailPanel), 006(topologyApi·useTopologyTreeQuery), 007(IntegratedTopologyPage), 008·009·010·011·018(graphModel), 009·011(TopologyCanvas·NetworkCard), 012(topologyApi·topologyMapper), 013·014(useTopologyDetailQuery·detailPresentation), 017·019·020(statusPresentation).
