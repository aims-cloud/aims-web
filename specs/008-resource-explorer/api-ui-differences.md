# Figma/API 불일치 대응표: 자원 탐색기 (008 Phase 2)

**작성**: 2026-09-15 | 계약: [contracts/api-contract.md](./contracts/api-contract.md) | ID 형식 `RESOURCE-EXPLORER-API-UI-DIFF-0NN` — 구현 시 관련 코드 주석에 **완전 표기**로 남긴다.

**불일치 처리 원칙**: 요청·응답·지원 기능은 확인된 API 계약 기준. 근거가 명확한 차이는 AI가 UI를 조정(아래 "결정"). 의미 불명확·업무 범위 확대는 "확인 필요"로 남기고 확정하지 않는다. 없는 API·데이터·성공 결과를 만들지 않는다.

## 범위 구분 (조사 항목 ≠ 구현 범위)

| 구분 | 항목 |
|---|---|
| **이번에 연동** | 트리(A1) · 전체 자원/역할 화면(B) · 노드 그룹=MDC 화면(C1~C3) · 개별 노드 개요(D1~D3) · CPU/FS/GPU 개요 5화면(E1·E2·E6·E7·E9·E10·E12~E14·E16~E18) · CPU 모니터링(E3) · 수집 서비스 목록(F `GET services`) · 기간·새로고침·자동 갱신 60초 · URL 복원(`?node&tab`) |
| **기존 feature 재사용** | 알람 탭(발생 이력·정책·대상 자원 모달·확인) → **010 alarm**(스코프 파라미터 추가 필요) · vm 그룹/개별 vm/vm GPU 화면·GPU 사이드패널 → **009**(트리 진입만 008) · 공통 `PageResponse`·`apiClient`·`mutationToast` |
| **API 미지원·구현 전** | vm GPU 8종(501, DIFF-044) · 트리 노드 status/monitoringStatus 표현(Figma 없음) · GPU 상태 카드 "중지" 상태 |
| **~~화면 정의 없어 빈 상태·미표시 기본값~~ → Phase 3 설계·연동(2026-09-15 사용자 지시)** | Namespace/Infra/NodeGroup·VM 계열(C4~C10·G) · 노드 가상머신·자원 사용 현황 탭(D4·D5) · Memory/Network 카테고리·FS/GPU 모니터링(E4·E5·E8·E11·E15·E19) · 상태 도넛 · 트리 monitoringStatus · PHYSICAL_ROOT/VM_ROOT · 수집 서비스 추가/편집/삭제(F 5종) — 결정은 [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-001~014 |

## A. 데이터 소스 · 트리

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-001 | FR-030 표시용 fixture 단일 집합(트리·목록·Top5·카드 정합) | 화면 단위별 endpoint 82종, 트리(A1)는 사용률 미포함 | fixture 계층(`model/fixtures.ts`) 삭제 → `features/resource-explorer/api/*`(DTO·mapper·query key) + TanStack Query. 화면 간 정합은 서버 id로 유지(목록 `nodeId` = 트리 `resourceId`, A-2). API 실패 시 fixture fallback 없음 | CLAUDE.md §9, 003·021 선례 | 전 화면, 페이지 상태(R-07 지역 상태 → Query 캐시) |
| RESOURCE-EXPLORER-API-UI-DIFF-002 | FR-004 트리 계층 `역할 > 노드/가상머신(배포영역: X) > 개별 자원 > 카테고리 > 항목` | `ROLE > PHYSICAL_ROOT > MDC > PHYSICAL_HOST > CPU…` / `ROLE > VM_ROOT > NAMESPACE > INFRA > NODE_GROUP(UNCLASSIFIED) > VIRTUAL_MACHINE > CPU…`. 배포영역 필드 없음(`mdcId`만) | **API 계층을 그대로 렌더**한다(깊이 추가). 라벨은 `name` 그대로 — "(배포영역: X)" 병기 제거. `type`→아이콘 매핑 표(PHYSICAL_ROOT=노드 그룹 아이콘, VM_ROOT=가상머신 그룹, MDC·NAMESPACE·INFRA·NODE_GROUP=그룹 아이콘 재사용, HW_*는 기본 아이콘). 우측 헤더 경로 = 조상 `name` 체인 | 계층을 접어 Figma 형태로 재구성하면 Namespace/Infra 선택이 불가능해지고 데이터 생성이 됨 | ExplorerTreePanel·explorerTree·ContextHeader |
| RESOURCE-EXPLORER-API-UI-DIFF-003 | FR-006 트리 검색 = 클라이언트 필터 | A1 전체 조회(`keyword?`) + A2/A3 lazy + A4 검색(경로 포함) | **A1 1회 조회 + innogrid Tree 내장 검색 유지**(현 구현, **Clarify 2026-09-15 확정**). A2~A4 미사용. URL 복원·링크 이동 시 조상 펼침은 클라이언트. 규모 문제가 확인되면 lazy 전환 — 그때 이 항목 갱신 | 실측 트리 13노드, 사용률 미포함으로 경량. Figma 검색 결과 표현 미정의 | ExplorerTreePanel |
| RESOURCE-EXPLORER-API-UI-DIFF-004 | 트리 항목 = 이름·아이콘만 | `status`, `monitoringStatus(NOT_CONFIGURED\|COLLECTING\|UNAVAILABLE\|NO_DATA)`, `provider` | **미표시**(Figma 없음). DTO에 보존만. 디자인 확인 항목 Q-4 | 화면 정의 없음 | — |
| RESOURCE-EXPLORER-API-UI-DIFF-005 | Q3 초기 선택 = 노드 그룹("노드 (배포영역: Openstack-GPU)") | 어떤 MDC가 있는지 데이터 의존(실측 MDC 0건) | **초기 선택 = 트리 루트 "전체 자원"**(항상 존재). 선택·탭은 URL `?node&tab` 복원(FR-040), 미존재 node → 안내 + 루트 대체 **(Clarify 2026-09-15 확정)** | 고정 대상 없음, 루트는 항상 존재 | 페이지 초기 상태·URL |
| RESOURCE-EXPLORER-API-UI-DIFF-006 | FR-029 "전체 자원" 선택 = 준비 중 빈 상태 | B1 카드 8(역할 수·MDC 수·노드 수·VM 수·Running/Error/Pending/Stop) + B2 역할 목록 + B3·B4 도넛 | **역할 화면(US8) 레이아웃 재사용**: 카드 8 + "역할" 섹션 = B2 테이블(이름·관리자·멤버 수·MDC 수·노드 수·노드 상태 스택바·가상머신 수·가상머신 상태 스택바, 서버 검색·정렬·페이지). 도넛은 DIFF-009와 동일 처리. **확인 필요 Q-1(디자인)** | 카드 구성이 역할 화면과 동형 | RoleOverview 일반화 |

## B. 역할 · 그룹 개요

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-007 | US8 카드 8(멤버 수·배포영역 수·노드 수·가상머신 수·Running·Pending·Stop·Error) | B5 `memberCount, mdcCount, namespaceCount, nodeCount, vmCount, 4 status` (9값) | "배포영역 수" 1장 ↔ `mdcCount`·`namespaceCount` 2값 → **합산하지 않고 카드 2장("MDC 수"·"Namespace 수")으로 분리(총 9장)**. 확인 필요 Q-2(디자인·용어) | 합산은 데이터 생성. 용어 "배포영역"은 API에 없음 | RoleOverview |
| RESOURCE-EXPLORER-API-UI-DIFF-008 | US8 "배포영역" 섹션 = 노드 목록 7컬럼 재사용 | B6 `role/{roleName}/areas` — 종류(MDC\|NAMESPACE)·이름·노드 수·노드 상태(StatusSummary)·가상머신 수·가상머신 상태, 서버 검색(이름)·정렬(name\|kind\|nodeCount\|vmCount)·페이지 | 섹션을 **"자원 영역" 목록(6컬럼)**으로 교체. 상태 컬럼은 Running/Error/Pending/Stop **스택바**(innogrid 대응 컴포넌트 확인 후 부재 시 직접 구현). 행 클릭 → 트리에서 해당 MDC/Namespace 선택(areaId ↔ 트리 `mdcId`/`resourceId` 대응은 A-1과 함께 실측) | 노드 목록 컬럼(IP·사용률)이 응답에 없음 | RoleOverview·신규 AreaListSection·StatusStackBar |
| RESOURCE-EXPLORER-API-UI-DIFF-009 | FR-028 노드 상태·가상머신 상태 카드 = 빈 카드(Figma hidden) | B7·B8 도넛 데이터 존재 `{totalCount, statusCounts[]}` | **빈 카드 유지(기본값)**. 디자인 확정 시 innogrid 도넛(PieChart 계열) 연결 — 확인 필요 Q-3 | Figma hidden = 의도적 미정의 | RoleOverview |
| RESOURCE-EXPLORER-API-UI-DIFF-010 | FR-010 노드 그룹 상태 카드 4(노드 수·Running·Stop·Error) | C1 `totalCount, running, pending, stop, error` — Pending 포함 | **Pending 카드 추가(5장)** — 역할 화면 Pending(보라) 스타일 재사용. 값 0도 표시 | 상태 enum에 PENDING 존재, Figma 역할 화면에 Pending 카드 정의(숨김 아님) | NodeGroupOverview·MetricCard |
| RESOURCE-EXPLORER-API-UI-DIFF-011 | FR-011 Top 5: 지표 탭 3종 + 우측 드롭다운(표시만), 5건 미만 → "미수집" 행 | C2 `metric`(CPU\|MEMORY\|FILE_SYSTEM) `interval`(6종) `limit=5`, 행마다 3지표 포함, **미수집 호스트는 제외** | ① 우측 드롭다운 = **기간(interval) 선택 6종**(기본 `LAST_10M`), 변경 시 재조회 ② **지표 탭 전환 시 `metric`을 바꿔 재조회**한다 — 응답에 3지표가 있어도 순위는 요청 metric 기준이라 상위 5행 재정렬로 다른 지표 Top-5를 보장할 수 없음(계약 설명 "재조회 불필요"는 채택하지 않음, Clarify 2026-09-15 정리) ③ 5건 미만 → **"-" 빈 행**(대상이 그만큼만 있음 — 003 Clarify 선례). "미수집"은 개별 지표 `null`에만 ④ 보조 지표는 나머지 2지표 % | 서버가 미수집을 제외하므로 부족분은 미수집이 아님 | NodeTopFive |
| RESOURCE-EXPLORER-API-UI-DIFF-012 | FR-012·013·014 노드 목록: 클라이언트 AND 필터·정렬·페이지, 게이지 "14 / 254 · 5%" | C3 서버 `status`·`searchField(NAME\|ALIAS\|IP)`·`keyword`·`page/size/sort`, `ipAddresses: string[]`, 사용률 % 3종만(사용/전체 없음) | **서버 필터·검색·정렬·페이지로 전환**(011·017 목록 패턴). 검색 컬럼 Select 옵션 = 이름·별칭·IP(API enum). IP 셀 = 배열 `', '` join. 게이지 = **% + 바만**(보조 수치 제거). `null` 사용률 = "-" + 바 없음. 이름 링크 → 트리 `PHYSICAL_HOST` 선택(`nodeId` 대응 A-2) | 계약 필드 | NodeListSection·GaugeCell·listFilters 삭제 |

## C. 개별 노드

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-013 | FR-015 카드 6: Network Traffic 수신 85·송신 45 **GB**, Memory "Free/Total GB" | D1 `networkTraffic.receiveBytesPerSec/transmitBytesPerSec`(**B/s**), `cpu.coreCount`, `gpu.gpuCount`, `vram{free,total}` | 네트워크 카드 값 = **B/s → 자동 단위(KB/s·MB/s·GB/s) 변환**을 표시 계층 1곳에서. CPU 카드 캡션 "코어 N개", GPU 카드 캡션 "GPU N개", VRAM 캡션 Free/Total 추가(계약 필드 노출). 소수 1자리 | 계약 단위 서술 "단위 변환은 프론트" | NodeOverview·format 계층 |
| RESOURCE-EXPLORER-API-UI-DIFF-014 | FR-016 모니터링 요약 6차트 + 드롭다운(표시만) | D2 `metric?`(생략 시 6종 배열) `interval`(6종), NETWORK 2시리즈(receive/transmit) | 드롭다운 = **interval 6종**(기본 LAST_10M), 변경 시 1회 재조회(`metric` 생략). Network 차트 2계열. x축 = Unix 초 → `HH:mm`(30D·90D는 `MM.DD`) | 계약 | NodeOverview·SeriesChart |
| RESOURCE-EXPLORER-API-UI-DIFF-015 | Assumptions "노드 정보 우측 장식(빨강 아이콘·IaaS 배지)" 의미 미정의 | D3 `provider`, `platformType` — 설명 "우상단 배지용" | 배지 2개 = `provider`·`platformType` 원값 표시(값 집합 A-8). 빨강 아이콘은 계약 필드 없음 → 미표시 | 계약 설명 | NodeOverview |
| RESOURCE-EXPLORER-API-UI-DIFF-016 | FR-024 노드 탭 가상머신·자원 사용 현황 = 준비 중 빈 상태(Figma 미정의) | D4 `node/{id}/vms`(상태·키워드·정렬·페이지) · D5 `node/{id}/usage`(interval, 일자별 최대 사용률·VM 수) | **빈 상태 유지(기본값)** — 화면 정의 없이 테이블을 설계하면 디자인 창작. 확인 필요 Q-5. 승인 시 노드 목록 테이블 패턴 재사용 | 화면 정의 없음 | — |
| RESOURCE-EXPLORER-API-UI-DIFF-017 | FR-023 알람 탭(노드 그룹) = 자체 fixture 테이블, 확인 버튼 no-op, 링크 시각만 | 알람 API에 스코프 `roleName`·`areaId(mdcId / TB:{nsId})`·`resourceType(node\|vm\|gpu)`·`resourceId` — 설명 "자원 탐색기 알람 탭에서 사용" | 008 자체 알람 컴포넌트(AlarmHistoryTab·AlarmPolicyTab·PolicyTargetModal·AlarmLevelBadge) **삭제 → 010 `AlarmHistoryPanel`·`AlarmPolicyPanel` 재사용**에 스코프 prop 추가: 노드 그룹(MDC)=`areaId=mdcId`, 개별 노드=`resourceType=node&resourceId`, 필터 행의 역할·배포영역 Select 숨김(variant). **선행 조건: 010 `HistoryListParams/PolicyListParams`를 현 계약(roleName·areaId·resourceType·resourceId·searchField)으로 갱신**(010 현재 `roleId·deploymentId` — 계약과 불일치). 값 대응 A-1 실측 | CLAUDE.md 재사용 우선, 계약 설명 | 008 알람 4파일 삭제, 010 수정(별도 태스크) |
| RESOURCE-EXPLORER-API-UI-DIFF-018 | FR-024 노드 "로그" 탭 = 빈 상태 | Figma `10:47347`: 탭명 **"로그/트레이스"**, 수집 서비스 목록(추가·편집·삭제)·서비스 추가 위저드 3단계·로그/트레이스 서브탭(KPI 4·추이·최근 에러/트레이스)·로그·트레이스 상세 페이지·트레이스 상세 패널 / API F 16종(POST·PUT·DELETE 포함) | **Clarify 2026-09-15**: 탭 라벨 "로그/트레이스" + **수집 서비스 목록(`GET services`) 조회만 연동**(FR-039). 추가·편집·삭제·위저드·로그/트레이스 서브탭·상세 페이지·패널은 별도 feature — 버튼·링크를 렌더하지 않는다. `status`와 `logStatus` 구분 표시(설정 저장 ≠ 실제 수집) | 사용자 확정(범위) | 탭 라벨 + 신규 목록 섹션 1개 |

## D. 하위 자원 · 모니터링

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-019 | FR-021 CPU 모니터링 차트 9종(Used·Idle·User·System·I/O Wait·Nice·IRQ·Soft IRQ·Steal), 기간 Select+일시 범위 **표시만** | E3 `metric` 7종(`CPU_USAGE\|CPU_UTILIZATION\|CPU_USAGE_MHZ\|CPU_USAGE_TIME\|CPU_IDLE_TIME\|CPU_WAIT_TIME\|CPU_READINESS`), 1 metric = 1 요청, `from/to/step`, READINESS 물리 노드 미지원 | 차트 세트 = **API enum 6종**(READINESS 제외, 노드), 카드 제목 = metric 코드 기반 라벨 + `unit`. 기간 필터 **기능화**: 프리셋 Select(1h·6h·24h·7d → from/to, 기본 **오늘 00시~현재** = API 기본과 동일하게 프리셋 "오늘") + DateField 직접 지정, `step`은 기간별 고정표(1h→60s, 6h→300s, 24h→900s, 7d→3600s). 6 요청 병렬, 카드별 로딩/오류 | 계약 enum·설명 | MonitoringTab |
| RESOURCE-EXPLORER-API-UI-DIFF-020 | FR-021 자동 갱신 토글 = 시각만 | API·Figma 모두 주기 없음 | **Clarify 2026-09-15: 60초** 페이지 타이머 1개(기본 켜짐, hidden tick 생략, 대상·탭 변경 시 재시작, OFF·언마운트 시 정리). `refetchInterval` 미사용 | 사용자 확정(003 선례) | 페이지·MonitoringTab |
| RESOURCE-EXPLORER-API-UI-DIFF-021 | US4 [개요·모니터링] 탭 — FS//data/GPU/GPU 01 모니터링은 빈 상태(Figma 미정의), Memory·Network 카테고리 빈 상태 | E4·E5·E8·E11·E15·E19 시계열 API 존재(metric enum 5~9종) | **빈 상태 유지(기본값)**. 확인 필요 Q-8 — 승인 시 CPU 모니터링 그리드 컴포넌트를 metric enum만 바꿔 재사용 | 화면 정의 없음 | — |
| RESOURCE-EXPLORER-API-UI-DIFF-022 | FR-019 GPU 상태 요약 3단계 + 카드 상태 5종(정상/개수/노랑/빨강/**중지**, 009 10:83962) | E13 `anomalyLevel(NORMAL\|WARNING\|CRITICAL)`, `anomalyGpuCount`, `anomalyMessage`, `HealthCard{level, count}` | 배너 = `anomalyLevel`+`anomalyMessage`(서버 문구, 클라이언트 문구 생성 금지). 카드 = `level`→색, `count`→"N개"(0·NORMAL → "정상"). **"중지" 상태는 계약에 없어 렌더 경로 없음**(009 HealthCardStatus `stopped` 미사용) | 계약 | GpuHealthSummary·009 타입 |
| RESOURCE-EXPLORER-API-UI-DIFF-023 | CPU/FS/GPU 목록 클라이언트 정렬·페이지 | E2·E7·E14 서버 `page/size/sort`(필터·검색 없음) | 서버 정렬·페이지로 전환. `baseClockGhz`→"x.x GHz", `lastCollectedAt` ISO→`YYYY-MM-DD HH:mm:ss`, `collectStatus` 원값 칩(색 매핑은 A-3 확정 후, 기본 neutral) | 계약 | CpuOverview·FileSystemOverview·GpuOverview |
| RESOURCE-EXPLORER-API-UI-DIFF-024 | FS 카드 8·6, 목록 7, 정보 4 (Figma) | E6·E7·E9·E10 필드 1:1(`inodeUsagePercent`, `growth24hGb` number, `maxUsedPercentMountPath`) | 필드 매핑 1:1. Growth = 부호 포함 `+45.0 GB`/`-3.2 GB`(0은 `0 GB`). "수집 불가 값 null" → "-" | 계약 | FileSystemOverview·Detail |
| RESOURCE-EXPLORER-API-UI-DIFF-025 | FR-027 정책 탭 생성·편집·복제·삭제 = 표시만 | 010이 `/observability/alarm/policy/create`·`/:id/edit`·복제·삭제(DELETE ids) 구현 | 010 `AlarmPolicyPanel` 재사용으로 **동작**(라우팅은 010 페이지로 이동, 삭제는 010 다이얼로그). FR-027 폐기 | 재사용 | 008 AlarmPolicyTab 삭제 |
| RESOURCE-EXPLORER-API-UI-DIFF-026 | FR-023 알람 확인 버튼 no-op, SC-004 "확인 상태 전환 없음" | `POST /histories/{id}/acknowledge`(010 `AlarmAckModal` 구현) | 010 재사용으로 확인 **동작**(모달·공통 토스트). SC-004는 "가짜 성공 표시 없음"으로 의미 유지 | 재사용 | — |
| RESOURCE-EXPLORER-API-UI-DIFF-027 | 트리 노드 Namespace/Infra/PHYSICAL_ROOT/VM_ROOT/UNCLASSIFIED 화면 없음 | C4~C8 요약·목록 API 존재 | **헤더 + 준비 중 빈 상태(기본값)** — Figma 미정의. 확인 필요 Q-9(카드+목록 레이아웃 재사용 제안) | 화면 정의 없음 | — |
| RESOURCE-EXPLORER-API-UI-DIFF-028 | NodeStatus `running\|stop\|error` | `RUNNING\|PENDING\|STOP\|ERROR` | 유니언에 `pending` 추가, 칩 색 pending=**purple**(Figma 역할 카드 Pending 보라) | 계약 enum | NodeStatusBadge·types |
| RESOURCE-EXPLORER-API-UI-DIFF-029 | 표시 문자열 fixture("2026. 03. 10 12:43:10", "12.09") | ISO date-time / Unix 초 / `uptimeDays` number / GB·%·W·℃ number | 표시 변환 공통 계층(`model/explorerFormat.ts`): 날짜 `YYYY-MM-DD HH:mm:ss`, 시계열 축 HH:mm·MM.DD, 소수 1자리, null→"-", 0→"0" | 003 선례 | 전 화면 |
| RESOURCE-EXPLORER-API-UI-DIFF-030 | 009 vm GPU 화면(10:46787·10:46948) | H **8종**(6종→8 정정, DIFF-044) **501 구현 전** | 008 트리에서 진입만. 009 연동 시 501을 "구현 전" 오류 상태로 표시(가짜 데이터 금지) | 계약 서술 | 009 |

## E. Phase 3 확장 (2026-09-15)

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-031 | 가상머신 계열 화면(Namespace~VM) 탐색 | C4~C10·G 필수 `nsId/infraId/nodeGroupId/nodeId`. 트리 `ResourceTreeNodeResponse`에 해당 필드 **없음**(`resourceId`·`name`만) | **필드 제공 전제**(사용자 결정): 트리 DTO에 optional 필드 선언, 부재 시 `missing-identifier` 안내·요청 0. 파싱 금지 유지. 백엔드 요청 B-1 | Swagger 스키마, Clarify Session 3 | explorerSelection·전 VM 계열 화면 (DESIGN-001) |
| RESOURCE-EXPLORER-API-UI-DIFF-032 | VM Top 5 지표 토글 | C9 설명 "행마다 세 지표 포함, 토글 시 재조회 불필요" | DIFF-011과 동일 — 순위가 요청 metric 기준이라 **토글마다 `metric` 재조회** | 다른 지표 Top-5 보장 불가 | NodeGroupVmOverview |
| RESOURCE-EXPLORER-API-UI-DIFF-033 | FS/GPU 모니터링 차트 세트 | E8·E15 설명 "화면 설계 확정 전으로 지표 세트가 변경될 수 있음" | API별 metric 표를 상수 1곳에 격리, 응답 metric이 표에 없으면 카드 미생성(오류 아님) | 계약 문구 | MonitoringTab 일반화 (DESIGN-009) |
| RESOURCE-EXPLORER-API-UI-DIFF-034 | 서비스 추가 위저드 "생성" 완료 | F POST/PUT 응답 = 설정 저장(`status`/`logStatus`는 별도 수집 상태) | 성공 토스트 "수집 서비스 설정을 저장했습니다" — 수집 시작·수집기 반영으로 표현 금지, 상태 컬럼은 서버 원값 | 사용자 지시 | useCollectServiceMutations (DESIGN-013) |
| RESOURCE-EXPLORER-API-UI-DIFF-035 | 노드 가상머신 탭 컬럼 | D4 응답 `diskUtilization`(FS 아님) | 컬럼 라벨 "Disk"(필드명 준수), 다른 화면의 "File system"과 혼용하지 않음 | 응답 필드 | NodeVmListTab (DESIGN-006) |
| RESOURCE-EXPLORER-API-UI-DIFF-036 | Infra·NodeGroup 알람 탭 | 알람 스코프 파라미터 `areaId`(Namespace 실측)·`resourceType/resourceId`만. Infra/NodeGroup 단위 값 미정의 | Infra·NodeGroup 화면은 알람 탭 없음. Namespace는 `areaId` 사용 | 계약·A-1 실측 | InfraOverview·NodeGroupVmOverview (DESIGN-003·004) |
| ~~RESOURCE-EXPLORER-API-UI-DIFF-037~~ **(2026-09-16 정정 — DIFF-039)** | VM CPU 카테고리 개요 카드·목록(Figma 009) | `vm/cpu/summary`·`vm/cpu/devices` 응답 스키마 `VmCpuSummaryResponse {}`(필드 없음) | ~~사용하지 않음~~ → **연동 대상**(스키마 존재 확인, DIFF-039·DESIGN-015) | ~~빈 스키마~~ 재확인 결과 필드 있음 | VmOverview 카테고리 (DESIGN-005) |
| RESOURCE-EXPLORER-API-UI-DIFF-038 | 전체 자원·역할 "노드 상태"·"가상머신 상태" 도넛 2장 | `root/summary`·`role/summary` 상태 카운트 = 노드+가상머신 **합산 4종**만 | 도넛 1장 "자원 상태 (노드+가상머신)" — 목록 페이지로 분리 계산 금지(DIFF-009) | 계약 설명 | StatusDonutCard (DESIGN-010) |

## Phase 3 구현 반영 (2026-09-15)

- DESIGN-001~014 전부 코드 주석 반영(`grep -rn "RESOURCE-EXPLORER-UI-DESIGN" src` 14종), DIFF-031~038 주석 반영.
- DIFF-033 표현 정정: 모니터링 카드는 **요청 metric 표 기준으로 생성**되며 응답 metric이 표와 달라도 카드는 남고 시리즈만 빈 상태로 표시된다(카드 미생성 아님).
- 구현 중 수정 2건: (1) 가상머신 계열 요청에 선택 객체의 `kind·areaId·unclassified`가 query param으로 섞임 → 계약 필드만 전송, (2) 삭제 확인·저장·검증의 같은 tick 중복 클릭 → ref 가드.
- GPU 상태 카드 사이드패널(E20~E24) 실 API 연동 — 009 fixture 전량 삭제(`fixtures.vm.ts`·`VmGroupOverview`·`FixtureSeriesChart`·`VmGpuGroupOverview`·`VmGpuInstanceDetail`). VM GPU는 골격 없이 "구현 전 API" 안내(DESIGN-014 조정: 501 화면에 fixture 골격을 두면 표시용 데이터 오인 위험).
- 검증 결과·미검증 항목은 quickstart §C "실행 기록" 참조.

## 확인 필요 (질문 — 근거 없이 확정하지 않음)

> Clarify 2026-09-15: Q-6·7·10·11 해소. ~~Q-1~5·8·9는 빈 상태·미표시 기본값~~ → **Phase 3(2026-09-15 사용자 지시)에서 전부 해소**: Q-1·2 Phase 2 결정 유지, Q-3→DESIGN-010, Q-4→DESIGN-011, Q-5→DESIGN-006·007, Q-8→DESIGN-008·009, Q-9→DESIGN-002·003·004·012, B-1→DIFF-031(필드 제공 전제).

| ID | 질문 | 기본값(미확정 시) | 대상 |
|---|---|---|---|
| Q-1 | "전체 자원" 화면을 역할 화면 레이아웃(카드 8 + 역할 목록)으로 구성해도 되는가? | DIFF-006대로 | 디자인 |
| Q-2 | 역할 카드 "배포영역 수"를 "MDC 수"·"Namespace 수" 2장으로 분리(9장)해도 되는가? 용어(배포영역 vs MDC/Namespace) | DIFF-007대로 | 디자인·업무 |
| Q-3 | 역할/전체 자원의 노드·가상머신 상태 도넛(API 有)을 표시할지 | 빈 카드 유지 | 디자인 |
| Q-4 | 트리 항목의 `monitoringStatus`(NOT_CONFIGURED·UNAVAILABLE·NO_DATA) 표현 | 미표시 | 디자인 |
| Q-5 | 노드 "가상머신"·"자원 사용 현황" 탭(API 有) 화면 정의 | 빈 상태 | 디자인 |
| ~~Q-6~~ | "로그/트레이스"를 별도 feature로 분리하는가? | **해소(2026-09-15)**: 수집 서비스 목록 조회만 008, 나머지 별도 feature | 사용자 |
| ~~Q-7~~ | 자동 갱신 주기 | **해소(2026-09-15)**: 60초 | 사용자 |
| Q-8 | FS//data/GPU/GPU 01 모니터링·Memory/Network 카테고리(API 有) 화면 정의 | 빈 상태 | 디자인 |
| Q-9 | Namespace/Infra/미분류/PHYSICAL_ROOT/VM_ROOT 선택 화면 | 빈 상태 | 디자인 |
| ~~Q-10~~ | 010 알람 파라미터 갱신을 008 선행 작업으로 수행하는가? | **해소(2026-09-15)**: 선행 태스크로 포함 + `scope` prop, 008은 010 패널 재사용 | 사용자 |
| ~~Q-11~~ | 초기 선택·URL 복원 | **해소(2026-09-15)**: 루트 "전체 자원", URL `?node&tab` 복원, 미존재 node 안내+루트 | 사용자 |
| B-1 | VM 계열 API `nsId/infraId/nodeId`를 트리 응답 어느 필드에서 얻는가(트리에는 `resourceId="TB:openstack/…"`만 있음 — 파싱 금지) | 009 연동 시 확인, 008 범위 밖 | 백엔드 |

## 실측 요약 (2026-09-15)

api-contract §5 참조. 물리 노드 0건 → 노드 그룹·노드·CPU/FS/GPU 화면은 실데이터 검증 불가(VM 1건은 009 범위). 트리·전체 자원·역할 API는 응답 확인.

## 구현 반영 (2026-09-15)

- DIFF-001~030 전부 코드 주석으로 반영(`grep -rn "RESOURCE-EXPLORER-API-UI-DIFF" src` 30종 고유 ID). 위치: `resourceExplorerApi.ts`(001·003·011·012·023·030), `resourceExplorerMapper.ts`(009·013·014·022·028·029), `explorerSelection.ts`(002·005·018·021·027), `ResourceExplorerPage.tsx`(001·005·020·021·025·026·027·030), 각 컴포넌트(006~008·010·015~017·019·024).
- A-1 해소(알람 스코프 = 트리 `resourceId`), A-2 미실측(구현 가정 + `missing-identifier` 보호) — api-contract §6.
- 실측 부수 관찰: `vm/gpu/summary` 403 빈 body(501 아님) → DIFF-030의 "501 구현 전" 표시는 009 연동 시 403 권한 문구와 구분해 재확인 필요.
- 구현 중 수정 2건(검증에서 발견): (1) MDC 요청에 선택 객체 `kind`가 query param으로 전송 → `toMdcScope`로 계약 필드만 전송, (2) 미존재 `?node` 안내가 URL 교체 직후 사라짐 → 상태로 고정.
- 검증 결과·미검증 항목은 quickstart §B "실행 기록" 표 참조.

---

## J. 2026-09-16 "API 없음" 판단 재검증 (Swagger 전수 재대조)

**방법**: `http://101.79.72.52:8080/v3/api-docs` 직접 수신(284 path / 354 operation) → 태그·operationId·summary·description·파라미터·참조 schema 전수 덤프 후, 008 코드가 실제로 호출하는 endpoint 집합과 차집합 비교. 자원 탐색기 태그 외 `리소스 모니터링`·`컴퓨팅`·`VM 관리`·`스토리지`·`로그`·`이벤트`·`모니터링 에이전트`·`물리 자산 모니터링`·`대시보드`·`관측 > 알람` 태그도 대체 가능성 기준으로 검토했다.

**실행 검증 한계**: 무인증 GET은 보호 API 전부 `403`(빈 body)이며 이 세션에 로그인 자격이 없다. 따라서 아래 판정은 **문서 계약 기준**이고, 200/501/403 구분은 로그인 세션에서 재확인해야 한다(§확인 필요 A-9). 검증 목적의 생성·수정·삭제 호출은 하지 않았다.

| ID | 대상 | 기존 판단 | 재검증 결과 | 판정 |
|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-039 | VM CPU 카테고리 개요(카드·CPU 목록) | DIFF-037 "`VmCpuSummaryResponse {}` 빈 스키마 → 미사용" | **오판정**. `GET /vm/cpu/summary` → `CpuSummaryResponse{usedPercent, ioWaitPercent, systemPercent, stealPercent}`, `GET /vm/cpu/devices` → `PageResponse<VmCpuListItemResponse{socket, vendor, model, coreCount, threadCount, collectStatus}>`(page 1-based, sort `socket\|vendor\|model\|coreCount\|threadCount`). 파라미터 `roleName? nsId* infraId* nodeId*` — 노드 CPU 개요(E1·E2)와 동형 | **연동 가능** (트리 식별자 필드 제공 전제, DIFF-031) → DESIGN-015 |
| RESOURCE-EXPLORER-API-UI-DIFF-040 | 전체 자원·역할 화면 "노드 상태"·"가상머신 상태" 분리 도넛 | DIFF-009·038 / DESIGN-010 "분리 카운트 API 없음 → 합산 도넛 1장" | **오판정**. `GET /root/node-status`·`/root/vm-status`·`/role/{roleName}/node-status`·`/role/{roleName}/vm-status` 4종 존재. 응답 `ResourceStatusDistributionResponse{resourceKind, totalCount, statusCounts[{status∈RUNNING\|ERROR\|PENDING\|STOP, count}]}`, description 명시 "노드 상태 도넛 / 가상머신 상태 도넛". 루트 totalCount = 하이퍼바이저 수, 역할 노드 = 물리 호스트 수, 역할 VM = 1세부 가상자원 + Tumblebug VM | **연동 가능** → DESIGN-016(합산 도넛 → 2도넛 복원) |
| RESOURCE-EXPLORER-API-UI-DIFF-041 | 개별 가상머신(VM) 알람 탭 | VM 탭 = [개요·모니터링] (알람 탭 없음, 명시 근거 없이 누락) | 알람 API 스코프 `resourceType ∈ node\|vm\|gpu` + `resourceId`("자원 탐색기 알람 탭에서 사용"). VM은 `resourceType=vm`으로 스코프 표현 가능하며, `resourceId` 값 = 트리 `resourceId`(A-1 실측 규칙) | **연동 가능**(값 형식은 VM 실데이터로 재확인) → DESIGN-017 |
| RESOURCE-EXPLORER-API-UI-DIFF-042 | GPU 장치 알람 탭 | GPU 장치 탭 = [개요·모니터링] | `resourceType=gpu` 지원. 다만 `resourceId`에 넣을 값이 트리 GPU_DEVICE의 `resourceId`(=gpuId)인지 `{nodeId}:{gpuId}` 형태인지 계약·실측 근거 없음 | **일부 지원 / 확인 필요(A-10)** — 값 규칙 확인 전 탭 추가 금지 |
| RESOURCE-EXPLORER-API-UI-DIFF-043 | 로그/트레이스 서브탭·로그 상세·트레이스 상세 패널 | DESIGN-014 "Clarify Q-6 사용자 결정 B — 별도 feature" | API **12종 전부 존재·설명 상세**(`logs`·`logs/files`·`logs/summary`·`logs/trend`·`traces`·`traces/{traceId}`·`traces/{traceId}/logs`·`traces/summary`·`traces/trend`·`traces/methods`·`traces/endpoints`·`traces/ports`), Figma `10:47347`도 정의됨. 즉 **"API 없음"도 "화면 미정의"도 아니며, 순수 범위(사용자) 결정** | **연동 가능하나 범위 밖 — 확인 필요(Q-7)**. 사용자 결정 사항이므로 AI가 번복하지 않는다 |
| RESOURCE-EXPLORER-API-UI-DIFF-044 | 가상머신 GPU 화면 | DIFF-030 "vm GPU **6종** 501 구현 전" | endpoint는 **8종**(`summary`·`metrics/trend`·`instances`·`instances/{id}/summary`·`/allocation`·`/info`·`/metrics/trend` = 7 path + 그룹 trend 포함 8 operation). 8종 **전부 description 말미에 "(구현 전 — 501)" 유지**(2026-09-16 문서 기준). 실측(2026-09-15)은 401/403 인증 계층에서 끊겨 **403 빈 body** | **명시적 미구현 유지** — 개수만 6→8 정정. 501/403 구분은 로그인 세션 재확인(A-9) |
| RESOURCE-EXPLORER-API-UI-DIFF-045 | VM 하위 Disk·Disk I/O·Process·Process status·Swap·System 및 `HW_*`(HARDWARE·HW_TEMPERATURE·HW_FAN·HW_POWER·HW_VOLTAGE·HW_HEALTH·HW_EVENTS) | "조회 API 없음" | 284 path 전수 검색 결과 자원 탐색기 계열에 대응 endpoint **없음**. 타 태그 후보도 부적합: `리소스 모니터링`·`컴퓨팅`(`/resources/nodes/{nodeId}`·`/compute/nodes/{nodeId}/performance`)은 물리 노드 식별자 기반이고 VM 하위 지표가 아니며, `VM 관리`(`/vms/{vmName}`)는 `vmName` 키로 탐색기의 `nsId/infraId/nodeId` 스코프와 일치하지 않는다. `물리 자산 모니터링`(`/monitoring/physical/{serverId}`·`power/trend`·`temperature/trend`)은 020 물리 자산 도메인 식별자(`serverId`)로, 트리 `HW_*` 노드와의 대응 규칙이 계약에 없다 | **대응 API 미발견 — 기존 판단 유지**. 단 `HW_*`는 "미발견" 사유를 물리 자산 식별자 대응 미정의로 구체화(B-4) |
| RESOURCE-EXPLORER-API-UI-DIFF-046 | 노드 Memory·Network 카테고리 개요 탭 / PHYSICAL_ROOT·VM_ROOT 전용 화면 / Infra·NodeGroup 알람 스코프 / 수집 서비스 상세 단건 | 각각 "요약 API 없음"(DESIGN-008) · "전용 API 없음"(DESIGN-012) · "스코프 미정의"(DIFF-036) · "상세 단건 없음"(목록 프리필) | 재검색 결과 **전부 사실 확인**. 노드 Memory·Network는 `metrics/trend` 1종씩만, `role/{roleName}/areas`에 `kind` 필터 없음, 알람 스코프는 `areaId`(MDC=mdcId / Namespace=TB:{nsId})까지만이라 Infra·NodeGroup 단위가 없음, `services/{serviceId}` 는 PUT·DELETE만(GET 없음) | **기존 판단 유지(정확)** |

### 재검증으로 확정된 전제 (변경 없음)

- `ResourceTreeNodeResponse` 필드는 여전히 `id, parentId, name, type, resourceId, roleName, mdcId, provider, status, monitoringStatus, leaf, childCount, children` — **`nsId`·`infraId`·`nodeGroupId` 없음**. 따라서 DIFF-031·DESIGN-001·백엔드 요청 B-1은 **유효**하며, DIFF-039·041(가상머신 계열 신규 연동)은 이 필드 제공에 종속된다.
- 트리 lazy/검색 endpoint(`tree/roots`·`tree/{id}/children`·`tree/search`)는 존재하나 DIFF-003의 "전체 1회 + 내장 검색" 결정이 유효하다 — "API 없음"이 아니라 **의도적 미사용**.

### 확인 필요 (추가)

| ID | 질문 | 대상 |
|---|---|---|
| Q-7 | 로그/트레이스 서브탭·상세(API 12종·Figma 10:47347)를 008로 편입할 것인가, 종전 결정대로 별도 feature로 둘 것인가 | 사용자(범위) |
| A-9 | 로그인 세션에서 `vm/gpu/*` 8종이 실제 **501**을 반환하는가(문서는 "구현 전 — 501", 무인증·이전 실측은 403) / DIFF-039·040 신규 endpoint의 실제 200 여부 | 백엔드·실측 |
| A-10 | 알람 `resourceType=gpu` 의 `resourceId` 값 규칙(gpuId 단독 vs 노드 결합 키) | 백엔드 |

### §J 판정 확정 (2026-09-16 로그인 세션 실측 — api-contract §10)

| ID | 확정 |
|---|---|
| DIFF-039 | **확정(200)** — `vm/cpu/summary`·`devices` 실응답이 계약과 일치. 구현 완료(DESIGN-015). 실서버 노출은 B-1(트리 식별자) 대기 |
| DIFF-040 | **확정(200)** — 4 endpoint 실응답 확인. 구현 완료(DESIGN-016). 서버는 4 상태 버킷을 항상(0 포함) 내려준다 |
| DIFF-041 | **확정(200 + 필터 동작)** — `resourceType=vm` + 트리 `resourceId`로 실알람이 걸러짐. 구현 완료(DESIGN-017). 실서버 노출은 B-1 대기 |
| DIFF-044 | **재정정(최종)** — 403은 권한 거부가 아니라 **이 서버의 미매핑 라우트 응답**이다(존재하지 않는 경로도 403 빈 본문, 구현된 라우트의 잘못된 값은 404+message — api-contract §11). 문서의 "구현 전(501)"과 모순 없음 → 화면 문구 "구현 전 API"로 **원복**. B-5는 "미구현·검증 실패·권한 거부가 모두 403이라 구분 불가"로 축소 |
| DIFF-042 (A-10) | 미해소 — GPU 장치 알람 탭 보류 유지 |
| DIFF-043 (Q-7) | 미해소 — 사용자 범위 결정 대기 |
| DIFF-045 (B-4) | 미해소 — `HW_*` ↔ 020 `serverId` 대응 확인 대기 |

### TO-BE 구조(cb-tumblebug) 반영 확인 (2026-09-16)

백엔드가 공유한 계층 변경(AS-IS 탭클라우드잇 → TO-BE cb-tumblebug)을 기준으로 재확인했다.

- **트리 계층은 이미 TO-BE**: 실측 트리가 `ROLE > VM_ROOT > NAMESPACE > INFRA > NODE_GROUP/UNCLASSIFIED > VIRTUAL_MACHINE > 모니터링 항목`으로,
  DIFF-002(“API 계층을 접지 않고 그대로 렌더”) 결정 덕분에 화면 계층과 어긋나지 않는다. **UI 변경 불필요.**
- **DIFF-044(vm GPU 403)는 구조 변경과 무관**: 동일한 TO-BE 스코프 파라미터로 `vm/cpu/summary` 200, `vm/gpu/summary` 403.
  파라미터 의미·계층 해석 문제라면 CPU도 함께 실패해야 한다.
- **DIFF-031/B-1은 구조 변경의 직접 결과**: 계층이 2단계에서 4단계로 깊어지며 레벨별 식별자가 조상 체인으로 분산됐는데,
  트리는 이를 합성 `resourceId` 문자열로만 노출한다. 서버는 순수 id만 받으므로(§11) 필드 추가가 필요하다.
- **B-4(HW_*)는 판단 표본 없음**: `mdc/nodes` 0건 · 트리에 `PHYSICAL_ROOT`/`MDC`/`PHYSICAL_HOST` 미출현.
  TO-BE 설명의 "모니터링 항목은 수집 지원 여부에 따라 구성"을 감안하면 물리 노드 유입 후 재확인해야 한다.

---

## K. 2026-09-17 Swagger 재조사 — 계약 변경·신규 API 반영

**근거**: `http://101.79.72.52:8080/v3/api-docs` 재수집(2026-09-17, 392 operation / 자원 탐색기 태그 27종).
**방법**: §J와 동일한 전수 대조 — path·operationId·tag·summary·description·parameter enum·응답 schema를 코드(`src/features/resource-explorer/**`)와 1:1 대조.
**원칙**: 과거 "미지원" 판단을 재사용하지 않는다(메모리 `resource-explorer-api-recheck` 규칙). 문서 존재 ≠ 실응답 검증 — 판정 열에 구분해 적는다.

> **이번 회차 실응답 검증 한계(A-11)**: 무인증 대조 실험 결과 이 서버는 **보호 라우트·미매핑 라우트·잘못된 값을 모두 403 빈 본문**으로 반환한다
> (`/vm/cpu/summary`·`/vm/swap/summary`·`/vm/gpu/summary`·존재하지 않는 `/vm/nonexistent-route/summary`·`/root/summary` 전부 `403 len=0`).
> §11의 판정 규칙(구현된 라우트 + 잘못된 값 = 404+message)은 **로그인 세션에서만** 성립한다. 저장된 자격증명이 없어 이번 회차는 **문서 기준 판정**이며,
> 실응답 200 확인은 로그인 세션 재실측 과제로 남긴다(A-11). 이 한계를 "API 미지원"으로 해석하지 않는다.

### K-1. 요청 파라미터 개명 — `nodeId` → `vmId`

| ID | 대상 | 이전 계약 | 최신 계약 (2026-09-17) | 결정 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-047 | `vm/*` 전 GET operation의 VM 식별 query parameter | `nodeId`(required) — §1 G·§8-1·§13에 "nodeId = VM id"로 기록 | **`vmId`**(required). `roleName?`·`nsId*`·`infraId*`는 이름·필수 여부 모두 그대로 | **파라미터명만 변경**. 값 체계는 동일(K-2) → `vmParams()` 1곳 수정. 응답은 이미 `vmId`라 변경 없음 | `resourceExplorerApi.ts` `vmParams`(1줄) + `VmScope` 주석 |

**변경 대상 목록 — `vm/*` 27 operation(GPU 7종 제외), 기존 경유 함수 6개**

`vm/*`의 VM 식별 파라미터는 `resourceExplorerApi.ts`의 `vmParams(scope)` **단일 지점**에서만 만들어진다. 따라서 기존 연동분의 코드 변경 대상은 **그 1줄**이다.

| # | endpoint | 경유 함수 | 비고 |
|---|---|---|---|
| 1 | `GET /vm/summary` | `fetchVmSummary` | |
| 2 | `GET /vm/info` | `fetchVmInfo` | |
| 3 | `GET /vm/metrics/trend` | `fetchVmTrends` | `interval` 동반 |
| 4 | `GET /vm/cpu/summary` | `fetchVmCpuSummary` | |
| 5 | `GET /vm/cpu/devices` | `fetchVmCpuDevices` | `page/size/sort` 동반 |
| 6 | `GET /vm/cpu/metrics/trend` | `fetchVmCategoryTrend('cpu')` | |
| 7 | `GET /vm/memory/metrics/trend` | `fetchVmCategoryTrend('memory')` | |
| 8 | `GET /vm/network/metrics/trend` | `fetchVmCategoryTrend('network')` | |
| 9~11 | `GET /vm/disk-io/{summary,devices,metrics/trend}` | **신규**(DIFF-052) | 신규 함수는 처음부터 `vmId`로 작성 |
| 12~17 | `GET /vm/file-system/{summary,mounts,metrics/trend,mount/summary,mount/info,mount/metrics/trend}` | **신규**(DIFF-052) | |
| 18~19 | `GET /vm/process/{summary,metrics/trend}` | **신규**(DIFF-052) | |
| 20~22 | `GET /vm/service-status/{summary,units,metrics/trend}` | **신규**(DIFF-052) | |
| 23~24 | `GET /vm/swap/{summary,metrics/trend}` | **신규**(DIFF-052) | |
| 25~27 | `GET /vm/system/{summary,info,metrics/trend}` | **신규**(DIFF-052) | |
| (참고) | `GET /vm/gpu/**` 7종 | 미연동 | **구현 전(501)** 유지(DIFF-053) — 파라미터는 `vmId`로 기재돼 있으나 요청하지 않는다 |

**유지 예외 목록 (`nodeId`를 그대로 둔다) — 사용자 요청과 최신 계약의 차이 기록**

사용자 요청은 "GET 요청에 사용하던 nodeId 파라미터를 vmId로 변경"이었으나, 최신 Swagger에서 `nodeId`가 **여전히 명시된** 것은 아래와 같다.
전부 **물리 노드 식별자**이며 VM과 다른 식별 체계다. **문자열 전체 치환을 하지 않는 근거가 여기에 있다.**

| 구분 | endpoint / 필드 | 파라미터 위치 | 유지 사유 |
|---|---|---|---|
| 물리 노드 경로 | `…/resource-explorer/node/{nodeId}/**` **60 operation**(GET 56 · POST 2 · PUT 1 · DELETE 1) | path | 물리 호스트 식별자. VM과 무관 |
| 타 feature | `GET /api/v1/monitoring/resources/nodes/{nodeId}` · `GET /api/v1/compute/nodes/{nodeId}/performance` | path | 008 범위 밖(리소스 모니터링·컴퓨팅 태그) — 근거 없이 변경하지 않는다 |
| 타 feature | `GET /api/v1/scheduler/nodes/{nodeId}` · `…/power-efficiency/trend` · `GET /api/v1/scheduler/node-power-specs?nodeId=` | path·query | 017 스케줄러 도메인 |
| 응답 필드 | `NodeTopResponse.nodeId` · `NodeListItemResponse.nodeId` · `NodeInfoResponse.nodeId` | 응답 | 물리 노드 응답 식별자 — 개명 없음 |
| GET 이외 | `POST/PUT/DELETE …/node/{nodeId}/services**` 4 operation | path | 물리 노드 + GET 이외 → 이번 변경 대상 아님 |

**응답 식별자 확인 (별도 점검)** — 요청만 바뀌었고 **응답은 변경 없다**.
`VmInfoResponse.vmId` · `VmListItemResponse.vmId` · `VmTopResponse.vmId` · `NodeVmListItemResponse.vmId` · `VmGpuAllocationResponse.vmId` 는
이전 계약에서도 `vmId`였고 코드(`VmInfoDto.vmId` 등)도 이미 `vmId`를 읽는다. → **mapper·ViewModel 변경 없음.**

**영향 없음을 확인한 계층** (요청 파라미터명은 네트워크 경계에만 존재)

| 계층 | 상태 |
|---|---|
| 선택 자원 모델 `ExplorerSelection` | 이미 `vm`/`vmCategory` kind에 `vmId` 필드 — **변경 없음** |
| 트리 매핑 `explorerSelection.resolveSelection` | 이미 `vmId` 변수명 — **변경 없음**(단 식별자 취득 경로는 DIFF-048로 변경) |
| Query Key `keys.vm(nsId, infraId, vmId, part)` | 이미 `vm`·`vmId` — **변경 없음** → 캐시 무효화 규칙도 그대로 |
| 캐시 무효화 `invalidateKeyFor(selection)` | `['resource-explorer','ns',…,'vm',selection.vmId]` — **변경 없음** |
| 테스트·fixture | `resource-explorer`에 테스트·fixture **없음**(DIFF-001로 fixture 계층 삭제 완료) — **대상 없음** |

### K-2. 식별 체계 동일성 확인 (이름만 바꾸고 틀린 값을 넘기지 않기 위한 점검)

| ID | 확인 항목 | 결과 |
|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-048 | 트리 `ResourceTreeNodeResponse` 필드 | **`nsId`·`infraId`·`nodeGroupId`·`vmId` 4종이 스키마에 추가됐다**(이전: `id,parentId,name,type,resourceId,roleName,mdcId,provider,status,monitoringStatus,leaf,childCount,children`). → **B-1 충족** |

- **값 체계 동일성**: 개명 전 `nodeId` 파라미터에 넣던 값은 §13 실측대로 **순수 id**(`openstack-nodegroup-01-1`)였고,
  트리 `resourceId` 원형(`TB:ns/infra/vm`)을 넣으면 404였다. `vmId`는 **같은 자리의 같은 값**을 받는 파라미터이며 required 여부·타입(string)도 동일하다.
  → **개명은 값 의미 변경을 수반하지 않는다.**
- **다만 신규 트리 필드 `vmId`의 값 형식은 문서에 없다**(예시·description 없음). 순수 id인지 `resourceId` 원형인지 **미확정** → **A-12**.
  따라서 DIFF-048 반영 시 `explorerIdentity.parseTreeId`를 **즉시 삭제하지 않고**, 필드 우선 · 파싱 대체 구조를 유지한 뒤
  실측으로 필드값이 순수 id임이 확인되면 삭제한다(DESIGN-030).

| ID | 항목 | 이전 판단 | 최신 계약 | 결정 |
|---|---|---|---|---|
| ~~RESOURCE-EXPLORER-API-UI-DIFF-031~~ **(DIFF-048로 해소 진행)** | 트리에 VM 계열 식별자 필드 없음 → 요청 0건 안내 | `resourceId`·`name`만 | 4 필드 추가 | `missing-identifier` 안내 경로는 **유지**(필드 누락 방어)하되 정상 경로에서는 발생하지 않아야 한다 |
| ~~RESOURCE-EXPLORER-UI-DESIGN-019~~ **(2026-09-18 해소·삭제)** | 트리 `id` 파싱으로 VM 식별자 대체 | 서버 미제공 | 서버 제공 + **값이 순수 id임을 실측 확인**(§K-8 A-12) | `parseTreeId`·`identitySource` **삭제 완료**(T361~T365). 계약에 없는 `id` 문법에 대한 코드 의존 0 |

### K-3. 노드(물리) 계열 계약 변경 — 사용자 요청 범위 밖이나 **현재 코드가 계약과 어긋난다**

재조사에서 발견한 **기존 연동분의 계약 드리프트**다. 요청 3건과 독립적이나 같은 화면을 망가뜨리므로 함께 기록한다.

| ID | 대상 | 코드 현재 값 | 최신 계약 | 판정 | 영향 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-049 | `node/{nodeId}/cpu/metrics/trend` 의 `metric` enum | `CPU_TREND_METRICS` = `CPU_USAGE·CPU_UTILIZATION·CPU_USAGE_MHZ·CPU_USAGE_TIME·CPU_IDLE_TIME·CPU_WAIT_TIME`(DIFF-019, READINESS 제외 6종) | `CPU_USED·CPU_IDLE·CPU_USER·CPU_SYSTEM·CPU_IO_WAIT·CPU_NICE·CPU_IRQ·CPU_SOFT_IRQ·CPU_STEAL` **9종** — VM CPU와 **동일** | **현행 6 코드 전부 계약에서 사라졌다**(부분 치환 아님, 전면 교체). DIFF-019의 "노드와 VM은 코드가 다르다"는 전제도 소멸 | `CPU_TREND_METRICS` 교체 → `VM_CPU_TREND_METRICS`와 **통합**. DIFF-019 폐기 |
| RESOURCE-EXPLORER-API-UI-DIFF-050 | 노드 CPU·Memory·Network·File system(그룹·마운트) trend의 **기간 파라미터** | `from`/`to`/`step`(`TrendRangeParams`, DIFF-019 기간 프리셋 + DateField 직접 지정 + step 고정표) | **`interval`**(`LAST_10M\|LAST_1H\|LAST_6H\|LAST_24H\|LAST_30D\|LAST_90D`). 버킷 간격은 서버 기본값(30s/5m/15m/1h/1d/3d) — 클라이언트 `step` 없음 | 노드 GPU(그룹·장치) trend **만** `from/to/step`을 유지한다 → 대상별 기간 모드가 갈린다 | `fetchCpuTrend`·`fetchMemoryTrend`·`fetchNetworkTrend`·`fetchFsTrend`·`fetchFsMountTrend` 5함수 + `MonitoringTab` 기간 UI(DateField 직접 지정은 GPU에만 남는다) + `model/period.ts` |
| RESOURCE-EXPLORER-API-UI-DIFF-051 | 노드 하위 **신규 카테고리 5종** — Disk I/O(3) · Process(2) · Service Status(3) · Swap(2) · System(3) = **13 operation** | 트리 `DISK_IO·PROCESS·SERVICE_STATUS·SWAP·SYSTEM` 선택 시 `unsupported('no-api')` | 전용 태그 5개 신설(`관측 > 자원 탐색기 (노드 Disk I/O)` 등), 전 operation description 상세 | **오판정 아님 — 신규 추가**. `no-api` 사유가 소멸 | `NodeCategory` 유니언 확장 · 화면 5종 신설(DESIGN-021~025) |

### K-4. VM 카테고리 재검증 (요청 [2]) — 전수 대조 결과

**이전 판단(DIFF-045)**: "VM 하위 Disk·Disk I/O·Process·Process status·Swap·System 및 `HW_*` — 대응 endpoint 없음".
**재검증**: 아래 6 카테고리가 **신규 추가**됐다. DIFF-045는 **부분 정정**(트리 `DISK` 단독·`HW_*`는 유지).

| ID | 카테고리 | 최신 endpoint (tag) | 지원 범위 | metric enum | 정렬·페이징 | 판정 |
|---|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-052 | **VM Disk I/O** | `vm/disk-io/summary` · `/devices` · `/metrics/trend` (`관측 > 자원 탐색기 (VM Disk I/O)`) | 개요 KPI 8 + 장치 목록 + 모니터링 | `DISK_READ_BYTES·DISK_WRITE_BYTES·DISK_READ_IOPS·DISK_WRITE_IOPS·DISK_READ_LATENCY·DISK_WRITE_LATENCY·DISK_UTILIZATION` (7) | `sort=device,asc` 기본, 정렬 8필드, `page` **1-based**, `size=10`. trend에 `device?` 필터(생략 시 전체 합산 — 지연은 IOPS 가중, 사용률은 평균) | **문서 지원**(실응답 A-11) |
| 〃 | **VM File system** | `vm/file-system/summary` · `/mounts` · `/metrics/trend` · `/mount/summary` · `/mount/info` · `/mount/metrics/trend` (6) | 그룹 KPI 8 + 마운트 목록 7컬럼 + 개별 마운트 KPI 6·정보 4·모니터링 | `FS_USED·FS_USED_PERCENT·FS_FREE·FS_FREE_PERCENT·FS_TOTAL·FS_INODE_USAGE_PERCENT` (6) | `sort=mountPath,asc`, 7필드. 개별 마운트는 `mountPath*`(required query) | **문서 지원** |
| 〃 | **VM Process** | `vm/process/summary` · `/metrics/trend` | 개요 KPI 5 + 상태별 개수 목록(R/S/D/Z/T…) + 모니터링 | `PROCS_RUNNING·PROCS_BLOCKED·PROCESSES_TOTAL·THREADS·FORKS_RATE` (5) | — | **문서 지원** |
| 〃 | **VM Service Status** | `vm/service-status/summary` · `/units` · `/metrics/trend` | 개요 KPI 6 + systemd 유닛 목록 3컬럼 + 모니터링 | `ACTIVE_UNITS·FAILED_UNITS·INACTIVE_UNITS` (3) | `state` 필터(`ACTIVE\|INACTIVE\|FAILED\|ACTIVATING\|DEACTIVATING`)·`keyword`(유닛명 부분일치, 대소문자 무시)·`sort=name,asc`(`name\|type\|state`) | **문서 지원** |
| 〃 | **VM Swap** | `vm/swap/summary` · `/metrics/trend` | 개요 KPI 6 + 모니터링 | `SWAP_USED·SWAP_USED_PERCENT·SWAP_FREE·SWAP_TOTAL·SWAP_IN·SWAP_OUT` (6) | — | **문서 지원** |
| 〃 | **VM System** | `vm/system/summary` · `/info` · `/metrics/trend` | 개요 KPI 7 + 시스템 정보 8 + 모니터링 | `LOAD_1·LOAD_5·LOAD_15·CONTEXT_SWITCHES·INTERRUPTS` (5) | — | **문서 지원** |
| RESOURCE-EXPLORER-API-UI-DIFF-053 | **VM GPU** | `vm/gpu/summary` · `/metrics/trend` · `/instances` · `/instances/{instanceId}/{summary,metrics/trend,info,allocation}` | — | `GPU_UTILIZATION·VRAM_UTILIZATION·VRAM_USED·GPU_POWER·GPU_TEMPERATURE·FAN_SPEED` (6) | `sort=instanceId,asc` | **구현 전(501) 유지** — 7 operation 전부 description 말미 `(구현 전 — 501)`. DIFF-044의 "8 operation"은 **7로 재정정**. 스키마는 완비(`VmGpuGroupSummaryResponse`·`VmGpuInstanceListItemResponse`·`VmGpuInstanceInfoResponse`·`VmGpuAllocationResponse`)이므로 곧 열릴 가능성 → A-13 |
| RESOURCE-EXPLORER-API-UI-DIFF-054 | **트리 `DISK` 단독 · `HW_*` 7종**(`HARDWARE·HW_TEMPERATURE·HW_FAN·HW_POWER·HW_VOLTAGE·HW_HEALTH·HW_EVENTS`) | 없음 | — | — | — | **DIFF-045 유지** — 392 operation 전수 검색에도 대응 endpoint 없음. `HW_*`는 B-4(020 `serverId` 대응 미정의) 그대로 |

**공통 파라미터·단위·nullable (VM 신규 6 카테고리 전부 동일)**

- 스코프: `roleName?` · `nsId*` · `infraId*` · `vmId*` (DIFF-047 개명 반영)
- 기간: `interval` 6종, `from/to/step` **없음**. 버킷 간격은 서버 기본값 → **클라이언트가 `step`을 보내지 않는다**
- 수집 근거: "VM 안 node_exporter 를 `tb_ns/tb_infra/tb_node` 라벨로 조회" — **미수집 값은 `null`, 미수집 시계열은 빈 시리즈**
- 콜렉터 의존 nullable(추측 금지 — description 명시분만):
  - Process: `PROCESSES_TOTAL`·`THREADS`·상태별 목록은 `--collector.processes` 있는 VM만, 없으면 `null`/빈 목록
  - Service Status: `--collector.systemd` 없으면 **전 필드 `null`**
  - Swap: 스왑 없는 VM은 용량 0 + 사용률 `null`. 사용률이 정의되지 않으면 시계열은 빈 시리즈
  - Disk I/O: `loop·ram·dm-·sr` 장치 제외, I/O 없는 구간의 지연은 `null`, 장치 없으면 장치 수 0
  - File system: `tmpfs·overlay` 제외, 표본 없는 마운트는 **404**(`mount/info`·`mount/summary`)
  - System: `node_uname_info`·`node_os_info` 표본 없으면 `collectStatus=UNAVAILABLE`
- 단위(프론트 변환 책임): Disk I/O `B/s`·`IOPS`·`ms`·`%` / Network `B/s`·`pps`·`/s`(원시 단위 — "표기 변환은 프론트가 담당") / Swap `GB`·`%`·`pages/s` / System `uptimeSeconds`(초 → 프론트가 일·시간 표기)·부하 단위없음·`/s` / FS `GB`·`%`

| ID | 항목 | 내용 |
|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-055 | **노드 ↔ VM 카테고리 응답 스키마 동형** | 신규 6 카테고리의 응답 schema는 노드와 **같은 타입을 공유**한다 — `CpuSummaryResponse`·`DiskIoSummaryResponse`·`DiskIoDeviceListItemResponse`·`SwapSummaryResponse`·`SystemSummaryResponse`·`SystemInfoResponse`·`ProcessSummaryResponse`·`ServiceStatusSummaryResponse`·`ServiceUnitListItemResponse`·`FileSystemGroupSummaryResponse`·`FileSystemMountListItemResponse`·`FileSystemMountSummaryResponse`·`FileSystemMountInfoResponse`. metric enum도 동일(Memory·Network만 예외: 노드 Memory는 `MEMORY_FREE_PERCENT`, VM은 `MEMORY_AVAILABLE`·`MEMORY_AVAILABLE_PERCENT`·`MEMORY_CACHED`·`MEMORY_BUFFERED`·`MEMORY_SHARED`를 더 가진 9종 / 노드 Network는 `NETWORK_TOTAL` 포함 9종, VM은 8종). → **DTO·mapper·화면 컴포넌트를 스코프만 바꿔 공유**한다(DESIGN-020). 나머지 차이는 `node/cpu/devices`(`CpuDeviceListItemResponse` 9 정렬필드) ↔ `vm/cpu/devices`(`VmCpuListItemResponse` 5 정렬필드)뿐 |

### K-5. 물리 노드 그룹 · 가상머신 그룹 (요청 [3])

**개념 확정 — 기존 MDC·NodeGroup과 다른 계층이다.** 이름이 비슷하다는 이유로 합치지 않는다.

| 명칭 | 트리 `type` | endpoint prefix | tag 설명 | 식별자 | 기존 개념과의 관계 |
|---|---|---|---|---|---|
| **물리 노드 그룹** | `PHYSICAL_ROOT` | `…/role/{roleName}/physical-root/**` | "역할 하위 **물리 노드 그룹 루트** — KPI 카드, 노드 상태, MDC 목록" | `roleName` **만**(path). 그룹 자체 id 없음 | **MDC의 부모**. MDC(`mdcId`)는 이 그룹의 *자식 목록*이다. `관측 > 자원 탐색기 (MDC)`와 별개 태그 |
| **가상머신 그룹** | `VM_ROOT` | `…/role/{roleName}/vm-root/**` | "역할 하위 **가상머신 그룹 루트** — KPI 카드, 가상머신 상태, Namespace 목록" | `roleName` **만**(path). 그룹 자체 id 없음 | **Namespace의 부모**. Tumblebug `NodeGroup`(`nodeGroupId`, Infra 하위)과 **무관** — 계층이 3단계 떨어져 있다 |

> **"노드 그룹"은 이 프로젝트에서 세 가지를 가리킨다 — 반드시 구분한다(M1)**
>
> | 표기 | 실체 | 트리 `type` | 계층 | 코드 |
> |---|---|---|---|---|
> | **노드 그룹** (기존 용어, spec US2) | **MDC** | `MDC` | 물리 노드 그룹의 **자식** | `NodeGroupOverview.tsx` |
> | **물리 노드 그룹** (신규) | 역할 하위 물리 루트 | `PHYSICAL_ROOT` | MDC의 **부모** | `PhysicalRootOverview.tsx` |
> | **NodeGroup** (Tumblebug) | Infra 하위 VM 묶음 | `NODE_GROUP` | Infra의 자식, 위 둘과 **3단계 이상 떨어짐** | `NodeGroupVmOverview.tsx` |
>
> 기존 문서·Figma의 "노드 그룹"은 전부 **MDC**를 뜻한다(US2·DIFF-010~012). 신규 화면은 반드시 **"물리 노드 그룹"** 으로 풀어 쓰고 줄이지 않는다.
>
> **명칭 주의**: 백엔드 tag는 가상 쪽을 "가상**머신** 그룹"이라 부른다. 사용자 요청의 "가상노드 그룹"과 같은 대상으로 판단하되(역할 하위 가상 루트가 이것뿐),
> 문서·코드 용어는 **API tag 명칭("가상머신 그룹")**을 따른다. Tumblebug `NODE_GROUP`과의 혼동을 피하기 위함이다.

| ID | 대상 | 이전 판단 | 최신 계약 | 결정 |
|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-056 | 물리 노드 그룹 화면 | ~~DESIGN-012: "전용 API 없음 → 역할 자원 영역 목록 재표시"~~ | **전용 3종 신설** — `physical-root/summary`(MDC 수·물리 호스트 수·호스트 위 1세부 가상자원 수 + 호스트 Running/Pending/Stop/Error) · `physical-root/node-status`(노드 상태 도넛) · `physical-root/mdcs`(MDC 테이블 `mdcId,name,nodeCount,nodeStatus,vmCount,vmStatus` + `keyword`·`sort=name\|nodeCount\|vmCount`·page 1-based·size 10) | **오판정 아님 — 신규**. DESIGN-012 폐지 → 전용 화면(DESIGN-027) |
| RESOURCE-EXPLORER-API-UI-DIFF-057 | 가상머신 그룹 화면 | ~~DESIGN-012 동일~~ | **전용 3종 신설** — `vm-root/summary`(Namespace 수·Infra 수·VM 수 + VM 상태 4 + `tumblebugUnavailable`) · `vm-root/vm-status`(VM 상태 도넛, 총계 = Tumblebug VM 수) · `vm-root/namespaces`(Namespace 테이블 `nsId,name,infraCount,vmCount,vmStatus,tumblebugUnavailable` + `keyword`(이름·nsId)·`sort=name\|infraCount\|vmCount`) | **오판정 아님 — 신규**. DESIGN-012 폐지 → 전용 화면(DESIGN-028) |
| RESOURCE-EXPLORER-API-UI-DIFF-058 | `tumblebugUnavailable` 플래그 | 계약에 없던 필드 | `VmRootSummaryResponse`·`VmRootNamespaceListItemResponse`·`NamespaceSummaryResponse`에 존재. description: "이번 갱신에서 Tumblebug 조회가 하나라도 실패해 **이전 값이 섞여 있음**" | **부분 성공 경고를 표시**한다 — 값을 숨기지도, 오류로 바꾸지도 않는다(DESIGN-029) |
| RESOURCE-EXPLORER-API-UI-DIFF-059 | 그룹 루트의 `404` 규칙 | — | `physical-root/summary`·`vm-root/summary` description: "`roleName` 이 현재 사용자 토큰의 역할이 아니면 **404**" | 404를 "권한 없음"으로 단정하지 않고 **"역할 범위 밖"**으로 표시한다. 권한 규칙 자체는 추측하지 않는다(Q-12) |
| RESOURCE-EXPLORER-API-UI-DIFF-060 | 기존 그룹 화면 대체 여부 | — | `physical-root/node-status` description: "역할 패널 node-status 와 **같은 값**" | **기존 화면은 어느 것도 대체되지 않는다.** 역할 화면(ROLE)은 그대로 유지하고, 물리 그룹 도넛이 역할 도넛과 동일값이어도 **계층 전용 endpoint를 쓴다**(계층별 캐시 분리, DESIGN-031). `mdc/*`·`namespace/*`·`infra/*`·`node-group/*` 화면도 유지 — 그룹 루트는 그 **위** 계층이다 |

**탐색 흐름 (그룹 선택 → 개요/목록 → 개별 자원 → 카테고리)**

```
ROOT  (root/summary·node-status·vm-status·roles)
└ ROLE  (role/{roleName}/summary·node-status·vm-status·areas)
  ├ PHYSICAL_ROOT   ← 신규 화면 (physical-root/summary·node-status·mdcs)
  │ └ MDC           (mdc/summary·top·nodes)
  │   └ PHYSICAL_HOST (node/{nodeId}/summary·info·metrics/trend·vms·usage·services)
  │     └ 카테고리 10종  CPU·Memory·Network·File system·GPU
  │                    + Disk I/O·Process·Service Status·Swap·System  ← 신규 DIFF-051
  └ VM_ROOT         ← 신규 화면 (vm-root/summary·vm-status·namespaces)
    └ NAMESPACE     (namespace/summary·infras)
      └ INFRA       (infra/summary·node-groups)
        └ NODE_GROUP | UNCLASSIFIED  (node-group/summary·top·vms)
          └ VIRTUAL_MACHINE (vm/summary·info·metrics/trend)
            └ 카테고리 9종  CPU·Memory·Network
                          + Disk I/O·File system·Process·Service Status·Swap·System  ← 신규 DIFF-052
                          + GPU(구현 전 501, DIFF-053)
```

**식별 문맥·캐시 분리 (물리 ↔ 가상이 섞이지 않게)**

| 계층 | 조회 식별자 | Query Key 접두 |
|---|---|---|
| 역할 | `roleName`(path) | `['resource-explorer','role',roleName, …]` |
| 물리 노드 그룹 | `roleName`(path) | `['resource-explorer','role',roleName,'physical-root', …]` |
| 가상머신 그룹 | `roleName`(path) | `['resource-explorer','role',roleName,'vm-root', …]` |

두 그룹은 **같은 `roleName`만으로 식별**되므로 key에 `physical-root`/`vm-root` 리터럴을 반드시 넣는다.
넣지 않으면 역할 화면과 두 그룹 화면이 **같은 키로 충돌**해 물리 KPI 자리에 가상 KPI가 표시될 수 있다(DESIGN-031).

### K-6. 확인 필요 (이번 회차 추가 — 근거 없이 확정하지 않음)

| ID | 질문 | 확인 대상 |
|---|---|---|
| A-11 | 신규·기존 자원 탐색기 endpoint가 **로그인 세션에서 실제 200**인가. 무인증은 보호·미매핑·값오류가 모두 403 빈 본문이라 문서 기준 판정만 가능하다(§11의 404 판정 규칙은 인증 후에만 성립) | 실측(토큰 필요) |
| A-12 | 트리 신규 필드 `vmId`의 **값 형식** — §13의 순수 id(`openstack-nodegroup-01-1`)인가, `resourceId` 원형(`TB:ns/infra/vm`)인가. 같은 질문이 `nsId`·`infraId`·`nodeGroupId` 필드에도 적용된다(API 파라미터에 그대로 쓸 수 있는 형태인가) | 실측 — 해소 시 `explorerIdentity.parseTreeId` 삭제(DESIGN-030) |
| A-13 | `vm/gpu/**` 7종이 로그인 세션에서 **501**인가(문서는 "구현 전 — 501") — A-9의 계속. 스키마가 완비돼 있어 곧 열릴 가능성 | 백엔드·실측 |
| B-6 | 노드 CPU trend의 metric 코드·기간 파라미터 변경(DIFF-049·050)이 **의도된 계약 변경**인가, 문서 정리 과정의 사고인가. 구 코드(`CPU_USAGE` 등)를 서버가 아직 받는 과도기 호환이 있는가 | 백엔드 |
| B-7 | 물리 노드 그룹·가상머신 그룹에 **그룹 자체 식별자**가 생길 예정인가(현재는 `roleName`만). "역할당 그룹 각 1개" 전제가 유지되는가 | 백엔드 |
| Q-12 | 그룹 루트 `404`(토큰 역할 불일치)를 화면에서 어떻게 표현할지 — "권한 없음"인지 "역할 범위 밖"인지. **권한 규칙은 추측하지 않는다** | 사용자·백엔드 |
| Q-13 | 신규 카테고리 11종(노드 5 + VM 6)·그룹 루트 2종의 화면이 Figma에 없다. 사용자 지시(2026-09-15 "Figma 미정의 → 보류 조건 폐기", 2026-09-17 "[4] 디자인 미정의 화면")에 따라 AI가 기존 패턴으로 구성한다 — 레이아웃 사후 승인 여부 | 사용자(사후 검토) |

### K-7. 이전 판정의 갱신

| 이전 ID | 갱신 |
|---|---|
| DIFF-019 | **폐기** — 노드 CPU metric enum(6종)·기간 `from/to/step` 모두 계약에서 사라졌다 → DIFF-049·050으로 대체 |
| DIFF-031 / DESIGN-001 / B-1 | **해소 진행** — 트리에 `nsId·infraId·nodeGroupId·vmId` 추가(DIFF-048). 값 형식 확인(A-12) 후 완전 해소 |
| DESIGN-019 / D-57·D-58 | **축소** — `id` 파싱은 A-12 해소까지의 fallback으로만 남는다(DESIGN-030) |
| DIFF-044 / A-9 | **개수 재정정** 8 → **7 operation**. "구현 전(501)" 판정은 유지 → DIFF-053 · A-13 |
| DIFF-045 / DESIGN-014 | **부분 정정** — VM Disk I/O·File system·Process·Service Status·Swap·System은 **신규 지원**(DIFF-052). 트리 `DISK` 단독·`HW_*` 7종은 **미지원 유지**(DIFF-054) |
| DESIGN-012 | **폐지** — PHYSICAL_ROOT·VM_ROOT 전용 API 신설(DIFF-056·057) → DESIGN-027·028 |
| DESIGN-008 | **부분 유지** — 노드·VM Memory·Network는 여전히 `metrics/trend` 1종씩(요약 API 없음) → 모니터링 탭만. 단 "요약 없는 카테고리"는 이제 이 2종뿐이다 |
| DIFF-036 | **유지** — Infra·NodeGroup 알람 스코프 여전히 미정의(`areaId`는 MDC·Namespace까지) |
| DIFF-046 | **유지** — `role/{roleName}/areas`에 `kind` 필터 없음, `services/{serviceId}` GET 없음 재확인 |
| DIFF-042(A-10) · DIFF-043(Q-7) · B-4 | **미해소 유지** |
| DIFF-001·003·011·012·023·028·029·030·032~035·037~041 | **변경 없음** — 재대조에서 계약 일치 확인 |


### K-8. 2026-09-18 로그인 세션 실측 — 판정 확정

전 항목 GET만, 서버 변경 0건. 상세는 [quickstart.md §F 실측 기록](./quickstart.md).

| ID | 판정 |
|---|---|
| **A-11** | **해소(200)** — VM 신규 6 카테고리 전부 실데이터. 노드 5종은 라우트 매핑 확인(404 "노드를 찾을 수 없습니다"), 표본 0이라 데이터 미검증 |
| **A-12** | **해소** — 트리 `vmId` = **순수 id**(`openstack-nodegroup-01-1`), `resourceId`는 원형 별도 유지. DIFF-048 필드 우선 전환 확정, plan 중단 조건 해당 없음. **T361(파싱 모듈 삭제) 조건 충족** |
| **A-13** | **해소** — `vm/gpu/**` 403 빈 본문 = **미매핑(구현 전)**. 대조 실험으로 확정(매핑+값오류는 404+message). DIFF-053 "연동 안 함" 유지가 옳다 |
| **B-6** | **해소(호환 없음)** — 구 `CPU_USAGE`는 **403 거부**, 신규 `CPU_USED`는 수용. DIFF-049를 고치지 않았다면 노드 CPU 모니터링이 전부 실패 중이었다 |
| **Q-12** | **부분 해소** — 미존재 역할은 404 + 서버 message(`역할을 찾을 수 없습니다: NOPE`). 서버 문구를 덮어쓰지 않도록 `groupRootErrorMessage` 수정. 단일 역할 계정이 없어 "타 역할 404"는 미재현 |
| **A-2**(물리 노드) | **미해소 유지** — 트리에 물리 노드 0건(`PHYSICAL_ROOT` 부재, `physical-root/summary` 전부 0) |

**부수 확인**: 실트리에서 `DISK`는 `DISK_IO`·`FILE_SYSTEM`을 자식으로 갖는 **그룹 노드**이며 대응 API가 없다 —
2026-09-18 "Disk 클릭 시 펼침/접힘만" 변경이 실제 구조와 일치한다. `GPU_GROUP` id 접두는 `cat:`이 아니라 `gpus:`다.

### K-9. VM GPU 노드 메트릭 재조사 (2026-09-18 — 사용자 지적으로 재검토)

**지적**: "자원 탐색기에서 GPU 노드를 선택했을 때 나타나는 메트릭" — 실서버 트리에서 클릭 가능한 GPU 노드는
VM 하위 `GPU_GROUP`(id 접두 `gpus:`)이고, 현재 "구현 전 API" 안내만 표시된다.

**이전 판단의 결함**: A-13에서 `resource-explorer/vm/gpu/**` **한 태그만** 확인하고 "API 없음"으로 결론냈다.
`GPU 대시보드`·`컴퓨팅`·`리소스 모니터링` 태그에 **`vmId`를 받는 GPU endpoint가 존재**하는데 대조하지 않았다.
DIFF-045에서 다른 카테고리에는 전 태그 대조를 했으면서 GPU에는 하지 않은 누락이다.

| ID | 내용 |
|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-061 | **VM GPU 대안 API 존재 확인** — `GPU 대시보드` 태그의 6 endpoint가 `vmId`(array) 필터를 받고 **전부 200**이다. `vm/gpu/**`(403 미매핑)와 달리 **매핑돼 동작한다** |

**실측 (2026-09-18, ADMIN 토큰 · GET만 · 서버 변경 0)**

| endpoint | 결과 |
|---|---|
| `GET /dashboards/gpu/filter-options` | **200** — `{roles:[],deploymentIds:[],vms:[],gpuTypes:[],allocationTypes:[]}` |
| `GET /dashboards/gpu/summary?vmId=openstack-nodegroup-01-1` | **200** — `{allocatedGpuCount:0,idleGpuCount:0,highUtilizationGpuCount:0,vramUtilization:0,vramUsedMb:0,vramTotalMb:0,peakVramMb:0}` |
| `GET /dashboards/gpu/rankings/gpus?metric=GPU_UTILIZATION&vmId=…` | **200** — `[]` |
| `GET /dashboards/gpu/distributions/vms?vmId=…` | **200** — `[]` |
| `GET /dashboards/gpu/trends/gpus?metric=…&from=&to=&vmId=…` | **200** — `[]` (단 **`from`/`to`는 ISO 8601 필수**, Unix 초는 403) |
| `GET /dashboards/gpu` (통합) | **200** — summary 0 + 전 배열 빈 값 |
| `GET /compute/gpu` · `GET /monitoring/resources/gpu` | **200** — 전 지표 0.0 |
| `GET /monitoring/resource-explorer/vm/gpu/summary` | **403** — 미매핑(A-13 유지) |

**결론: 연동 가능하지만 지금은 검증할 수 없다.**

1. **대안 API는 살아 있다** — `vm/gpu/**`와 달리 200이고 `vmId` 스코프를 받는다.
2. **그러나 이 환경에 GPU가 한 대도 없다** — `filter-options.vms`가 **빈 배열**이고 `compute/gpu`·`resources/gpu`도 전 지표 0.0.
   즉 GPU 장착 VM이 0건이다.
3. **따라서 대시보드 `vmId`가 트리 `vmId`와 같은 식별 체계인지 확인할 수 없다.** 비교할 데이터가 없다.
   대시보드는 `role`·`deploymentId`로 스코프를 잡고 자원 탐색기는 `roleName`·`nsId`·`infraId`를 쓴다 — 어휘가 달라
   같다고 가정할 근거가 없다(DIFF-045에서 대안 API를 기각한 것과 같은 사유).
4. **트리는 GPU가 없는 VM에도 `GPU_GROUP` 노드를 내려준다** — 노드 존재가 GPU 보유를 뜻하지 않는다.

**미해소 (신규)**

| ID | 질문 | 확인 대상 |
|---|---|---|
| A-14 | `dashboards/gpu`의 `vmId` 값이 트리 `VIRTUAL_MACHINE.vmId`와 같은 체계인가 | **GPU 장착 VM 표본** 필요. `filter-options.vms[].id`를 트리 `vmId`와 대조하면 즉시 판정된다 |
| Q-14 | 대안 API를 VM GPU 화면에 차용할지 | **사용자 결정**. 응답 성격이 다르다 — 대시보드는 *할당·유휴·고활용 GPU 수 / VRAM 집계 / Top N*, `vm/gpu/*`는 *인스턴스별 util·VRAM·타입·할당 정보*. 같은 화면 요구를 만족하지 않는다 |

**현재 조치**: "구현 전 API" 안내 **유지**. 근거가 ①에서 ②로 바뀌었으므로 안내 문구의 의미도 정정해 기록한다 —
`vm/gpu/**`는 여전히 미구현이고, 대안 API는 있으나 식별자 검증이 불가능하다.
