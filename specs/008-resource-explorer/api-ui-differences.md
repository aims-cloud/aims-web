# Figma/API 불일치 대응표: 자원 탐색기 (008 Phase 2)

**작성**: 2026-09-15 | 계약: [contracts/api-contract.md](./contracts/api-contract.md) | ID 형식 `RESOURCE-EXPLORER-API-UI-DIFF-0NN` — 구현 시 관련 코드 주석에 **완전 표기**로 남긴다.

**불일치 처리 원칙**: 요청·응답·지원 기능은 확인된 API 계약 기준. 근거가 명확한 차이는 AI가 UI를 조정(아래 "결정"). 의미 불명확·업무 범위 확대는 "확인 필요"로 남기고 확정하지 않는다. 없는 API·데이터·성공 결과를 만들지 않는다.

## 범위 구분 (조사 항목 ≠ 구현 범위)

| 구분 | 항목 |
|---|---|
| **이번에 연동** | 트리(A1) · 전체 자원/역할 화면(B) · 노드 그룹=MDC 화면(C1~C3) · 개별 노드 개요(D1~D3) · CPU/FS/GPU 개요 5화면(E1·E2·E6·E7·E9·E10·E12~E14·E16~E18) · CPU 모니터링(E3) · 수집 서비스 목록(F `GET services`) · 기간·새로고침·자동 갱신 60초 · URL 복원(`?node&tab`) |
| **기존 feature 재사용** | 알람 탭(발생 이력·정책·대상 자원 모달·확인) → **010 alarm**(스코프 파라미터 추가 필요) · vm 그룹/개별 vm/vm GPU 화면·GPU 사이드패널 → **009**(트리 진입만 008) · 공통 `PageResponse`·`apiClient`·`mutationToast` |
| **API 미지원·구현 전** | vm GPU 6종(501) · 트리 노드 status/monitoringStatus 표현(Figma 없음) · GPU 상태 카드 "중지" 상태 |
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
| RESOURCE-EXPLORER-API-UI-DIFF-030 | 009 vm GPU 화면(10:46787·10:46948) | H 6종 **501 구현 전** | 008 트리에서 진입만. 009 연동 시 501을 "구현 전" 오류 상태로 표시(가짜 데이터 금지) | 계약 서술 | 009 |

## E. Phase 3 확장 (2026-09-15)

| ID | 화면 요구 | API 계약 | 결정 | 근거 | 영향 범위 |
|---|---|---|---|---|---|
| RESOURCE-EXPLORER-API-UI-DIFF-031 | 가상머신 계열 화면(Namespace~VM) 탐색 | C4~C10·G 필수 `nsId/infraId/nodeGroupId/nodeId`. 트리 `ResourceTreeNodeResponse`에 해당 필드 **없음**(`resourceId`·`name`만) | **필드 제공 전제**(사용자 결정): 트리 DTO에 optional 필드 선언, 부재 시 `missing-identifier` 안내·요청 0. 파싱 금지 유지. 백엔드 요청 B-1 | Swagger 스키마, Clarify Session 3 | explorerSelection·전 VM 계열 화면 (DESIGN-001) |
| RESOURCE-EXPLORER-API-UI-DIFF-032 | VM Top 5 지표 토글 | C9 설명 "행마다 세 지표 포함, 토글 시 재조회 불필요" | DIFF-011과 동일 — 순위가 요청 metric 기준이라 **토글마다 `metric` 재조회** | 다른 지표 Top-5 보장 불가 | NodeGroupVmOverview |
| RESOURCE-EXPLORER-API-UI-DIFF-033 | FS/GPU 모니터링 차트 세트 | E8·E15 설명 "화면 설계 확정 전으로 지표 세트가 변경될 수 있음" | API별 metric 표를 상수 1곳에 격리, 응답 metric이 표에 없으면 카드 미생성(오류 아님) | 계약 문구 | MonitoringTab 일반화 (DESIGN-009) |
| RESOURCE-EXPLORER-API-UI-DIFF-034 | 서비스 추가 위저드 "생성" 완료 | F POST/PUT 응답 = 설정 저장(`status`/`logStatus`는 별도 수집 상태) | 성공 토스트 "수집 서비스 설정을 저장했습니다" — 수집 시작·수집기 반영으로 표현 금지, 상태 컬럼은 서버 원값 | 사용자 지시 | useCollectServiceMutations (DESIGN-013) |
| RESOURCE-EXPLORER-API-UI-DIFF-035 | 노드 가상머신 탭 컬럼 | D4 응답 `diskUtilization`(FS 아님) | 컬럼 라벨 "Disk"(필드명 준수), 다른 화면의 "File system"과 혼용하지 않음 | 응답 필드 | NodeVmListTab (DESIGN-006) |
| RESOURCE-EXPLORER-API-UI-DIFF-036 | Infra·NodeGroup 알람 탭 | 알람 스코프 파라미터 `areaId`(Namespace 실측)·`resourceType/resourceId`만. Infra/NodeGroup 단위 값 미정의 | Infra·NodeGroup 화면은 알람 탭 없음. Namespace는 `areaId` 사용 | 계약·A-1 실측 | InfraOverview·NodeGroupVmOverview (DESIGN-003·004) |
| RESOURCE-EXPLORER-API-UI-DIFF-037 | VM CPU 카테고리 개요 카드·목록(Figma 009) | `vm/cpu/summary`·`vm/cpu/devices` 응답 스키마 `VmCpuSummaryResponse {}`(필드 없음) | 사용하지 않음 — VM CPU 카테고리는 모니터링 탭만 | 빈 스키마 | VmOverview 카테고리 (DESIGN-005) |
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
