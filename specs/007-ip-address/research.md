# Research: IP 주소 관리 UI

**Date**: 2026-09-01 (Phase 1) · 2026-09-10 (Phase 2 API 연동 조사 R-11~R-14 추가) | **Spec**: [spec.md](./spec.md)

사전 조사(Figma get_design_context 전 노드, 기존 코드, innogrid-ui MCP, 설치본 교차 검증) 결과와 설계 결정. Technical Context의 NEEDS CLARIFICATION 없음(spec 단계 3건 해소: Q1 UI 흐름만 / Q2 4옥텟 분할 / Q3 라디오 전환만).

## R-00. Figma 조사 — get_design_context 호출 이력

| 노드 | 결과 |
|---|---|
| `1:53572` (목록) | metadata 분할: 툴바 `1:53597`(필터 3종 — 종속 서브넷 `1:55085`는 disabled 시각) · 헤더 `1:55120` · 행 `1:55133` · 하이라이트 `10:110320` · 하단 패널 탭 `1:53714` · 14필드 `1:53717` |
| `3:57269` (생성 모달) | 단일 호출 완료 — 안내 배너·라디오(단일/범위)·구역 Select·비활성 서브넷 필드·4옥텟 IP 입력(`3:57486`)·설명 |
| `3:57597` (상세) | metadata 분할: 상단 `3:57619`(14필드) · 행위 이력 탭 `3:57638`(단독) · 8컬럼 테이블 `3:58517`/`3:58526` |

**확인된 화면 사실**(spec FR 반영): 목록 12컬럼(체크박스+11, 수정 일시 없음), 구역·서브넷 셀 파란 링크, 상태 칩 "할당됨"(#DDFAD6/#31AB17), 자원 종류=텍스트·할당된 자원=아이콘+링크(서브넷 상세 IP 테이블과 표현 반대), 하단 패널 14필드(할당 자원·포트 그룹은 "(ID)" 병기), 행위 이력 8컬럼(결과=일반 텍스트, 툴바에 작업 버튼 없음). **할당/연결/해제 UI·수정 모달·삭제 확인·행 작업 메뉴·IP 버전/유형·범위 모드 입력 UI·Empty/Loading/Error 프레임 미정의.**

## R-01. IP 도메인 이관 — `features/ip-address` 신설 (006 패턴 재현)

**Decision**: `features/ip-address` 신설. 006에서 `features/subnet`에 만든 IP 코드를 이관: `IpAddressTable`→`SubnetIpAddressTable`(서브넷 상세 탭 전용, 개명), `IpAddressToolbar`→`SubnetIpAddressToolbar`(개명), `IpAddressViewModel`·`IP_ADDRESS_FIXTURES`·`matchesIpAddressSearch`·`IpAddressSearchColumn` 이관(+확장), `assets/openstack.png`→`shared/assets/`(2개 feature 사용·도메인 중립 — 006 R-07과 동일 논리). 기존 수정 범위: `SubnetDetailPage.tsx` import 교체, `features/subnet`의 types/fixtures/subnetSearch에서 IP 관련 제거, 이관 원본 삭제.

**Rationale**: IP 페이지와 서브넷 상세 IP 탭이 같은 fixture를 봐야 화면 간 정합이 유지된다(006 R-01과 동일).

**Alternatives**: 중복 작성(불일치 위험)·subnet 역참조(방향 어색+순환 위험) — 기각.

**목록 테이블과 서브넷 탭 테이블은 통합하지 않는다**: 컬럼 집합(12 vs 10)·순서·표현(자원 종류 아이콘 위치, 수정 일시 유무)이 달라 prop 분기가 3개 이상 필요 — 성급한 범용화 금지(사용자 지시 4). Figma도 별개 노드로 정의.

## R-02. Feature 간 순환 차단 — 비정규화 + 페이지 주입 (006 R-02 승계)

**Decision**: `IpAddressViewModel`에 zoneId/zoneName/subnetId/subnetCidr 비정규화. 구역 옵션·구역별 서브넷 옵션(종속 필터·모달)·상태 옵션은 **페이지가 계산해 주입** — `IpAddressPage`가 `NETWORK_ZONE_FIXTURES`(구역 옵션)와 `SUBNET_FIXTURES`(구역별 서브넷 옵션)를 사용(pages→features 허용 방향). `features/ip-address`는 다른 feature를 import하지 않는다. 링크는 경로 문자열(`/network/zone/:id`, `/network/subnet/:id`)만 사용.

## R-03. Select 비활성 — `isDisabled` 예외 정당화 (plan Complexity Tracking)

**Decision**: 종속 서브넷 필터·모달 서브넷 필드의 "구역 선택 전 비활성"은 react-select의 `isDisabled`로 구현한다. **MCP 문서에 없음(search_docs 0건)** — constitution I 예외로 plan Complexity Tracking에 정당화 기재. `SelectProps`가 react-select `Props` 상속(Omit className만)임은 설치본 타입으로 확인됨.

**Rationale**: Figma가 비활성 시각(gray-10 배경·disabled 화살표)과 조작 차단을 명시. 빈 옵션(비활성 시각 없음)·Input 대체(더 큰 원칙 위반)·미렌더(레이아웃 붕괴) 모두 부적합.

**이월(R-08b)**: isDisabled 렌더 시각이 Figma disabled 표현과 일치하는지 quickstart에서 대조.

## R-04. 필터·검색 — 페이지 사전 필터링 (005 R-11b 확정 승계)

**Decision**: 구역·서브넷·상태 필터와 컬럼 한정 검색은 4조건 AND로 페이지에서 사전 필터링. `emptyMessage`는 조건 존재 여부로 분기. (tanstack `globalFilterFn` 교체 미반영 — 005 실행 검증 확정 사항.)

## R-05. 4옥텟 IP 입력 — `IpOctetInput` 직접 구현

**Decision**: 대응 컴포넌트 부재 확인(MCP `search_docs` "IP 옥텟" 0건 + 46종 목록 + 설치본 export 대조 — NumberField는 단일 수치용) → 직접 구현 허용. 구조: **한 개의 보더 박스**(Figma `3:57486` — 246px, h-32, #DEDEDE 보더) 안에 native `<input>` 4개 + "." 구분자. 동작은 FR-016의 전부: 숫자만, 옥텟당 최대 3자리, 3자리 입력 시 다음 옥텟 포커스. 0~255·완전성 검증 없음.

**Rationale**: innogrid Input 4개를 나란히 두면 보더 4개가 되어 Figma(단일 박스)와 다름. "의미 있는 UI 요소 직접 구현은 대응 부재 시 허용"(design-system rule) 충족 — 부재 확인 완료.

## R-06. 신규 innogrid-ui 사용 요소 — MCP·설치본 검증 완료

| 요소 | MCP 근거 | 설치본(0.0.54) |
|---|---|---|
| **RadioGroupButton**(생성 방식) | props(id/value/label/disabled/standalone…) + 예제 14건 — `options/value/onValueChange/orientation="vertical"` 그룹 예제 확인 | form.d.ts export ✔ |
| **onClickRow + activeRowId**(작업 대상 행) | Table props: `activeRowId` — "**다중 선택 시 작업 대상 행 강조**"(이 화면의 정확한 용도), `onClickRow` 예제(TBL-FEEDBACK-ROW) | type.d.ts ✔ |
| 다중 선택(HeaderCheckbox/CellCheckbox/useMultiSelect) | 006 검증 완료 | ✔ |
| Select `label`/Badge/Modal/AlertDialog/Tabs/Progress 등 | 005/006 검증 완료(메모리 innogrid-ui-verified-constraints) | ✔ |
| 링크 셀 행 클릭 차단 | TBL-SYS-GUARD `data-skip-row-click` — 006 실행 검증 | 런타임 계약 |

## R-07. 직접 구현 허용 대상 (부재 확인 완료)

1. **IpOctetInput** (R-05)
2. **안내 배너**(모달 제목 하단 gray-25 박스) — 46종 대조 부재, 단순 div(Tailwind)
3. **링크 셀 렌더러**(구역·서브넷·할당 자원) — 텍스트 링크 컴포넌트 부재(004~006 기확인)
4. **IpStatusBadge** — Badge 사용 래퍼(직접 구현 아님): status→라벨('할당됨'/'예약됨')·color 매핑을 목록·패널·상세 3곳에서 공유

## R-08. 구현 단계 이월 확인 항목 — 구현에서 전부 확정 (2026-09-01)

| ID | 항목 | 확인 결과 |
|---|---|---|
| R-08a | '예약됨' 칩 color | **`warning`(#FCF5CA/#F5AB00 노랑) 확정** — 렌더 대조 결과 할당됨(초록)과 명확히 구분되고 '예약' 의미에 자연스러움. IpStatusBadge에 매핑 고정 |
| R-08b | `isDisabled` 시각 | 렌더 결과 회색 배경·조작 차단으로 Figma(gray-10) 비활성 표현과 시각적으로 일치 — 실행 화면 대조 통과, 스타일 재정의 없음 |
| R-08c | 클릭 분리 | **완벽 분리 실증** — 체크박스 클릭은 다중 선택만 토글(activeRowId·하단 패널 불변), 행 본문 클릭은 작업 대상만 지정(체크 선택 불변), 링크 셀은 라우팅만. data-skip-row-click 보강 불필요 |
| R-08d | activeRowId 하이라이트 | 렌더 확인 — 연한 강조로 표시(Table 내장 표현 범위 내), 하단 패널과 함께 동작 |

## R-09. 라우트·메뉴

**Decision**: menuTree `/network/ip-address`("IP주소") 리프 기존재(`menuTree.ts:55`) — pageElements/pageHandles 등록 + `{ path:'network/ip-address/:ipId', handle:{breadcrumb:['CMP','네트워크','IP주소','상세'], title:'IP 주소 상세'} }` 1건. LNB 활성은 prefix 매칭 보장(005 검증).

## R-10. Figma asset 정책

**Decision**: 임시 URL 잔존 금지(승계). 이 화면의 시각 요소는 전부 컴포넌트 내장 + **기존 openstack.png(shared 승격)**로 충당 — 신규 다운로드 필요 건 0건. IP 입력의 "." 구분자는 텍스트로 렌더(svg 불필요), 필수 별표는 선례 방식(텍스트 `*`).

## R-11. Phase 2 — IP 주소 API 조사 (2026-09-10, Swagger MCP 스냅샷 + 006 2026-09-09 실측 대조)

**Decision**: 태그 `네트워크 > IP 주소`의 6 endpoint(목록 `list_5`·예약 생성 `reserve`·상세 `get_5`·설명 편집 `update_5`·삭제 `delete_5`·서브넷 단위 행위 이력 `histories_2`)를 연동 대상으로 확정한다. `listBySubnet`은 006 Phase 2가 이미 연동했으므로 그대로 둔다. **Rationale**: `/api/v1/ips*`(IP 관리 `IpAllocation`·allocateIp·releaseIp), `/topology/ports/{id}`(포트), 2026-09-08 이전 스냅샷의 `/network/ips*`(제거된 구 endpoint)는 이름만 비슷한 다른 자원이다. **Alternatives**: 목록을 `listBySubnet`으로 서브넷마다 조회 — 전체 목록·구역 필터·상태 필터·검색 계약이 `list_5`에만 있어 기각.

**Decision**: 생성은 예약 등록이며 범위(ipStart~ipEnd)를 같은 endpoint가 지원한다 → 라디오 "범위"를 실동작시킨다(끝 주소 입력 추가, DIFF-010). **Rationale**: `reserve` description "단일 또는 범위(ipStart~ipEnd) 예약. 예약 상태로 관리되며 자원에 즉시 할당되지 않음"이 Figma 배너 문구와 일치한다. 사용자 지시("범위 API가 없으면 반복 단일 요청으로 대체하지 않는다")의 전제가 충족되어 반복 요청이 아닌 단일 요청으로 처리한다. **Alternatives**: Q3(전환만) 유지 — API가 있는 기능을 UI에서 막는 것이라 기각. 시각은 Figma 미정의라 표준형(같은 `IpOctetInput` 2개 + "~")으로 두고 디자인 후속.

**Decision**: 편집은 설명만(`update_5` "IP 주소 편집 (설명)", `UpdateIpRequest{description}`) → 편집 모달에서 라디오 비표시, 구역·서브넷·IP 읽기 전용(006 DIFF-010 방식). **Alternatives**: 전 필드 편집 가능하게 두고 서버 거부 의존 — 요청 스키마에 필드가 없어 전송 자체가 불가, 기각.

**Decision**: 다중 삭제는 항목별 `DELETE /{ipId}` 순차 호출 + 결과 집계(전부 성공/일부 실패/전부 실패), 실패 대상은 다이얼로그에 남긴다. **Rationale**: 일괄 endpoint·항목별 결과 형식이 없다. 025 토스트의 `success` 함수형·`status:'issue'`가 부분 성공을 표현한다. **삭제를 `releaseIp`·포트 삭제·할당 해제로 대체하지 않고 관련 자원을 자동 해제하지 않는다**(사용자 지시). 할당 IP 삭제 정책은 미기재 → 문구 안내 + 서버 message.

**Decision**: IP별 행위 이력은 계약이 없다(`histories_2`는 `subnetId` 단위, `HistoryRow`에 IP 식별 필드 없음) → 상세·하단 패널 탭에 소속 서브넷의 IP 주소 행위 이력을 안내문과 함께 표시하고, `detail` 문자열 매칭 같은 추측 필터를 만들지 않는다. 백엔드에 IP 단위 파라미터 또는 식별 필드를 요청한다(api-ui-differences §E). **Alternatives**: 탭을 빈 상태로 두기 — 계약이 있는 데이터를 감추는 것이라 기각. IP 문자열로 클라이언트 필터 — 계약 없는 추측, 기각.

**Decision**: 구역·서브넷·상태 필터와 검색(`searchField IP|RESOURCE|DESCRIPTION`)은 서버 파라미터로 보내고 query key에 넣는다("key = 서버가 받는 조건", 006 DIFF-004 원칙). 정렬·페이지·전체 건수는 클라이언트. 검색 컬럼에 서버가 지원하는 "할당된 자원"을 추가한다. 조회가 OpenStack 전체 동기화를 수행하므로 `staleTime: Infinity` + focus/reconnect off — 조건 변경·새로고침만 요청.

**미확정(백엔드)**: IPv6 지원(UI는 IPv4 4옥텟만), 단일 예약 시 `ipEnd` 처리, 범위 포함 여부·상한·부분 성공, `ApiResponseInteger` 의미, 중복·서브넷 범위 밖·예약 불가 주소 정책, 상태별 편집·삭제 제한, `portGroup` 의미와 id, `status`·`resourceType` 전체 enum, 오류 응답 형태(api-contract §4·§E).

**실측 제한**: 조사 시점 백엔드 연결 거부(`ECONNREFUSED`, curl·PowerShell·MCP invoke 모두 실패)로 GET 실측·`/v3/api-docs` 직접 재조회를 못 했다. Swagger MCP 스냅샷(세션 시작 시 로드)과 006의 2026-09-09 직접 조회·실측 기록을 대조해 endpoint·스키마가 동일함을 확인했다. 구현 착수 직전 재조회를 FR-033으로 명시.

## R-12. Phase 2 — 공통 기반·재사용 확인

| 기반 | 실제 구현 | 재사용 |
|---|---|---|
| API Client·인증 | `src/shared/api`(`apiClient.get/post/put/delete`, envelope 언래핑, GET만 인증 갱신 재시도, `ApiError`) | `features/ip-address/api/ipAddressApi.ts` 확장(`fetchIps`·`fetchIp`·`reserveIp`·`updateIp`·`deleteIp`·`fetchIpHistories`) |
| Mutation 토스트 | `src/shared/notification/mutationToast.ts`(025 — `success` 함수형·`status:'issue'` 지원) | `hooks/useIpAddressMutations.ts`(신규) `meta: mutationToast` |
| IP 조회 계층 | 006 Phase 2가 007 feature에 만든 `ipAddressApi.fetchIpsBySubnet`·`mapIpRows`(status unknown·resourceKind 처리)·`ipKeys{all, bySubnet}`·`shouldRetry`·`ipErrorMessage`·`useSubnetIpsQuery` | `ipKeys.list(params)`·`detail(id)`·`histories(subnetId)` 추가, `mapIpRows` 그대로, `classifyIpError` 확장(005/006 동형) |
| 구역 옵션 | 005 `useNetworkZonesQuery`(`ZoneSummary{id,name}`) | 페이지 주입(R-02 유지) |
| 구역별 서브넷 옵션 | 006 `useSubnetsQuery(zoneFilter)`(`subnetKeys.list(zoneId)`, 응답 zoneId 교차 필터) | 페이지가 선택 구역으로 호출해 `{value: String(id), label: cidr}` 주입. 툴바·모달 공용 |
| 행위 이력 매핑 | `shared/api/historyMapper.ts`(`HistoryResponse`·`formatHistoryDateTime`) | `mapIpHistories`: `HistoryResponse[]` → 007 `ActivityLogViewModel[]`(Figma 8컬럼 유지 — shared `HistoryTable`(8컬럼 임시 표)은 007 Figma 컬럼과 달라 사용하지 않음) |
| 오류 분류·재시도 | 005 `classifyZoneError`·006 `classifySubnetError` 패턴 | `ipAddressQueries.ts classifyIpError` 동형 구현 |
| 삭제·편집 다이얼로그 pending 패턴 | 006 `SubnetDeleteDialog`(isPending·`onClickConfirm return false`)·`SubnetFormModal`(edit 잠금) | `IpAddressDeleteDialog`(다중·실패 잔여 표시)·`IpAddressFormModal`(edit 잠금·범위 입력) |
| 캐시 정합 | 006 `RELATED_CACHE_KEYS` 리터럴 상수 방식 | `ipAddressQueries.ts RELATED_CACHE_KEYS = { subnets: ['subnets'] }`로 서브넷 목록·상세·byZone(`usedCount`) invalidate |

## R-13. Phase 2 — Figma 456-78069 비교

`get_metadata` 결과 Section에 3개 프레임(1:53572·3:57269·3:57597)이 그대로 포함되고 하위 구성이 R-00과 동일하다. 신규 프레임·컨트롤 없음(api-ui-differences §F). 모달 IP 입력 `3:57486` 안의 `3:57502`는 hidden 프레임이라 범위 입력 정의로 보지 않는다. Phase 2 화면 변경은 데이터 출처(API), 범위 모드 끝 주소 입력(DIFF-010), 편집 모달 잠금·라디오 비표시(DIFF-011), 삭제 문구·부분 실패 잔여(DIFF-012), 검색 옵션 "할당된 자원"(DIFF-006), 행위 이력 탭 내용·안내문(DIFF-016·017), 옵션·목록 로딩/오류 상태(DIFF-018)에 한정된다.

## R-14. Phase 2 — 계획 결정 (2026-09-10, 조사·명세 단계)

**Decision**: fixture 3종(007 `IP_ADDRESS_FIXTURES`·`ACTIVITY_LOG_FIXTURES`, 005 `NETWORK_ZONE_FIXTURES`, 006 `SUBNET_FIXTURES`)을 제거한다. **Rationale**: 007 페이지 2개가 유일한 소비자(`grep` 확인, 2026-09-10)이고 005 DIFF-012·006 DIFF-001이 "007 Phase 2에서 제거"로 결정해 두었다. fallback 금지.

**Decision**: 목록 query key는 `['ip-addresses','list', {zoneId, subnetId, status, searchField, keyword}]`(생략 값은 넣지 않음). **Rationale**: 서버가 받는 조건만 key에(006 DIFF-004). 상세는 `detail(id)` + 목록·bySubnet 캐시 `initialData`, `staleTime 0`(단건 조회는 동기화 부작용 언급 없음).

**Decision**: 작업 대상 행 해제 판정을 "응답 도착 후"로 옮긴다. **Rationale**: 필터가 서버로 가면 클라이언트 사전 판정(`clearActiveIfFilteredOut`)이 불가하다. 체크 선택은 id 기반 유지.

**Decision**: 행위 이력 표는 007 `ActivityLogTable`(Figma 8컬럼)을 유지하고 shared `HistoryTable`로 교체하지 않는다. **Rationale**: 007은 Figma가 컬럼을 정의했고(005·006은 미정의라 임시 표), `HistoryRow`가 그 컬럼에 대응된다(설명만 대응 없음 → "-").

**이월(구현 단계 확정)**: R-14a 범위 입력 표준형의 시각(폭·"~" 표기) 렌더 대조, R-14b 부분 실패 잔여 다이얼로그 문구, R-14c 서브넷 옵션 로딩 중 Select 표현(`isLoading`), R-14d `ipEnd` 단일 처리(서버 응답으로 확정).

## R-15. Phase 2 — 계획 단계 결정 (2026-09-10, /speckit-plan)

**Decision**: 목록 query key에 정렬·페이지를 넣지 않는다(구역·서브넷·상태·검색만). **Rationale**: 서버 정렬·페이지 파라미터가 없어(api-contract §0-3) key에 넣으면 동일 응답이 조건별로 중복 캐시되고 페이지마다 `list_5`가 재호출되어 OpenStack 재동기화가 남발된다. 사용자 지시 "key에 정렬·페이지 조건 포함"은 서버가 그 조건을 받을 때의 원칙으로 해석하고 차이를 plan에 명시했다. **Alternatives**: 전 조건 key(기각).

**Decision**: 구역 변경 시 이전 구역 서브넷 응답의 덮어쓰기 방지는 TanStack의 구역별 key 분리 + AbortSignal로 충족한다. **Rationale**: `useSubnetsQuery(zoneId)` 응답은 자기 key에만 저장되고 Select는 현재 key만 읽는다. 수동 요청 id 비교는 불필요. 006 `useSubnetsQuery`에 선택적 `enabled` 인자 1개를 추가해 구역 미선택 시 호출을 막는다(006 호출부 무변경).

**Decision**: 다중 삭제는 동시성 1(순차), 자동 재시도 없음, 첫 실패에서 중단하지 않음, 실패 건은 다이얼로그에 남겨 수동 재시도. **Rationale**: 일괄 계약 없음. 순차 처리로 서버 부하·오류 폭주를 막고 결과를 사용자 작업 단위 토스트 1회로 집계한다(025 `success` 함수형·`issue`). **Alternatives**: 병렬(기각), 첫 실패 중단(남은 건 상태 불명, 기각).

**Decision**: 삭제 확인 문구에 "현재 페이지에 표시되지 않는 M건"을 표기한다. **Rationale**: Q2(페이지 이동 시 선택 유지)로 화면에 없는 행이 대상에 포함될 수 있다.

**Decision**: `reserve` 응답(`ApiResponseInteger`)은 동기 완료로 취급해 "예약되었습니다"로 안내한다. 비동기 접수 표현은 쓰지 않는다. **Rationale**: 접수/작업 id 계약이 없다.

**Decision**: IPv4 4옥텟 입력을 유지한다. **Rationale**: Figma 정의이며 서버 IPv6 지원이 미확정(§E). 지원이 확정되면 텍스트 입력 전환을 별도 DIFF로 다룬다 — "IPv6가 지원되면 4옥텟을 강제하지 않는다"는 지시의 전제가 현재 충족되지 않음.

**Decision**: 서버 필드 오류 연결은 오류 스키마 부재로 message 토스트까지만. 필드별 오류 형태가 정의되면 해당 필드 아래 표시로 확장.

**Decision**: 하단 패널 행위 이력 탭은 `renderHistoryTab` slot으로 페이지가 주입한다(006 DIFF-018 `renderIpTab` 동형). **Rationale**: 활성 탭 조건을 페이지가 제어해 패널 렌더마다 조회가 걸리지 않게 한다.

**이월(구현 단계 확정)**: R-15a `HeaderCheckbox`의 실제 선택 범위(현재 페이지 vs 전체) 렌더 검증 → 전체면 페이지 범위로 보정, R-15b `ipEnd` 단일 처리(C24 실측), R-15c 범위 입력 시각(Figma 미정의 표준형) 대조, R-15d get_5 오류 형태 실측(C0).

**구현 판정(2026-09-14)**: R-15a **설치본 `HeaderCheckbox`는 전체 페이지 선택**(82건) → 문서화된 `Checkbox` + TanStack `getIsAllPageRowsSelected/getIsSomePageRowsSelected/toggleAllPageRowsSelected`로 페이지 범위 토글 구성(재검증 10건). R-15b `ipEnd` 단일 처리는 C24(실서버) 대기. R-15c 범위 입력은 246px 고정폭 2개가 480 모달을 넘어 `fullWidth`(컨테이너 맞춤)로 조정. R-15d `get_5` 오류 형태 실측: `999999` → 404 `{success:false,message}`(005·006 동형). **R-15e(추가)**: 삭제 다이얼로그 "비표시 건수"는 Table이 페이지 행 모델을 노출하지 않아 계산 불가 → 대상 IP 전 목록(서브넷 병기) 표기로 대체(DIFF-012). **R-15f(추가)**: 새로고침이 조건 있는 상태에서 캐시된 전체 목록을 재요청하지 않아(staleTime ∞) `removeQueries(list({}))`로 마운트 재요청 유도(DIFF-007). **R-15g(추가)**: 작업 대상 행 해제는 effect 대신 응답 데이터 파생(`activeIp`)으로 처리 — react-hooks/set-state-in-effect 규칙.
