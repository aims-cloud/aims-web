# Research: 서브넷 관리 UI

**Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

사전 조사(Figma get_design_context 전 노드, 기존 코드, innogrid-ui MCP, 설치본 교차 검증)의 결과와 설계 결정을 기록한다. Technical Context의 NEEDS CLARIFICATION은 없음(spec 단계에서 3건 해소: Q1 UI 흐름만 / Q2 표준 UI / Q3 링크 스타일만).

## R-00. Figma 조사 — get_design_context 호출 이력

| 노드 | 결과 |
|---|---|
| `1:45440` (목록) | metadata 분할: 툴바 `1:45465`(구역 필터 `1:46006`) · 테이블 헤더 `1:45478` · 행 `1:45484` · 선택 오버레이 `10:110318` · 페이징 `1:45534` · 하단 패널 `1:52784` |
| `1:45537` (생성 모달) | 단일 호출 완료 (`1:45538`) |
| `1:48604` (상세) | metadata 분할: 브레드크럼 `1:48624` · 상단 `1:48626` · 탭 `1:48642` · IP 테이블 헤더 `1:52989` · 행 `1:52998` (IP 툴바 `1:48645`는 metadata상 005 구역 상세 탭 툴바와 동일 인스턴스 구성으로 확인) |

**확인된 화면 사실**(spec FR에 반영): 목록 8컬럼(구역 셀 링크 #0066FF), 구역 필터는 필드 내 라벨("네트워크 구역")+값("전체")형 드롭다운 240px, 하단 패널 탭 상세/IP 주소/행위 이력 + 10필드(IP 이용 막대 포함), 생성 모달 필수 3필드(구역 Select·CIDR·게이트웨이) + 필드 하단 안내문 2건, 상세 하단 IP 주소 탭 = 체크박스 다중 선택 + 상태 칩("할당됨" #DDFAD6/#31AB17) + 자원 종류 아이콘(OpenStack PNG) + 할당된 자원 링크 텍스트. **수정 모달·삭제 확인·Empty/Loading/Error 프레임·행 작업 메뉴는 미정의.**

## R-01. 서브넷 도메인 코드의 소유 — `features/subnet` 신설·이관

**Decision**: `features/subnet`을 신설하고, 005에서 `features/network-zone`에 작성한 서브넷 코드를 이관한다. 이관 대상: `SubnetTable.tsx`(확장), `SubnetToolbar.tsx`(→`SubnetTabToolbar.tsx`로 개명 — 구역 상세 탭 전용), `model/subnetSearch.ts`, `SUBNET_FIXTURES`·`SubnetViewModel`(확장). 기존 파일 수정 범위: `NetworkZoneDetailPage.tsx`(import 경로 교체), `features/network-zone/model/fixtures.ts`(SUBNET_FIXTURES 제거), `features/network-zone/types/networkZone.ts`(SubnetViewModel·SubnetSearchColumn 제거), 이관 원본 파일 삭제.

**Rationale**: 서브넷 페이지와 구역 상세의 서브넷 탭이 같은 데이터·같은 테이블을 보여줘야 하는데 fixture가 이중화되면 화면 간 불일치가 생긴다. 도메인 소유를 서브넷 feature로 옮기는 것이 기능 중심 구조 규칙에 부합.

**Alternatives**: (a) 중복 작성 — 데이터 불일치 위험, 기각. (b) network-zone에 둔 채 subnet이 역참조 — 서브넷 페이지가 구역 feature에 의존하는 어색한 방향 + R-02의 순환 위험, 기각.

## R-02. Feature 간 순환 의존 차단 — zoneName 비정규화 + 페이지 주입

**Decision**: ① `SubnetViewModel`에 `zoneId` + `zoneName`을 함께 담는다(비정규화). ② 구역 목록이 필요한 지점(목록 툴바의 구역 필터 옵션, 생성/수정 모달의 구역 선택지)은 **페이지(pages 계층)가 `features/network-zone`의 `NETWORK_ZONE_FIXTURES`로 `{value,label}` 옵션을 만들어 props로 주입**한다. `features/subnet`은 `features/network-zone`을 import하지 않는다.

**Rationale**: 구역 상세(pages)가 subnet 컴포넌트를 쓰고(R-01), subnet 컴포넌트가 구역 fixture를 직접 쓰면 feature 간 양방향 참조가 된다. zoneName 비정규화로 테이블·상세 표시는 자립하고, 옵션 주입은 "pages가 features를 조합한다"는 아키텍처 규칙 그대로다. 네트워크 구역 링크는 경로 문자열(`/network/zone/${zoneId}`)만 사용하므로 모듈 의존이 없다.

**Alternatives**: 표시 시 구역 fixture 조인(subnet→network-zone import) — 순환, 기각. 구역 옵션을 서브넷 fixture에서 유니크 도출 — 서브넷 없는 구역이 생성 모달에서 선택 불가해짐, 기각.

## R-03. SubnetTable 재사용 방식 — `showZoneColumn` prop 1개

**Decision**: 이관한 SubnetTable에 `showZoneColumn?: boolean` prop을 추가해 서브넷 목록(8컬럼, 구역 링크 셀 포함)과 구역 상세 탭(7컬럼)을 분기한다. 툴바는 구성 차이(구역 필터 240px 유무, excel 유무, 생성 버튼 색·동작)가 커서 통합하지 않고 **목록용 `SubnetToolbar`(신규) / 탭용 `SubnetTabToolbar`(이관·개명)** 2개를 유지한다.

**Rationale**: 컬럼 1개 조건 분기는 요구 범위 내 재사용이고, 툴바 통합은 분기 3개짜리 범용 추상화가 되므로 사용자 지시 4("무리한 범용 추상화 금지")에 따라 배제.

## R-04. 검색·필터 적용 방식 — 페이지 사전 필터링 (005 R-11b 확정 승계)

**Decision**: 구역 필터(AND)와 컬럼 한정 검색은 페이지에서 사전 필터링해 Table `data`로 전달한다. `emptyMessage`는 "필터·검색 조건 존재 여부"로 문구 분기(FR-010).

**Rationale**: 005 실행 검증에서 tanstack table이 `globalFilterFn` 교체를 재계산하지 않음이 확정됨(005 research R-11b). 동일 제약이 그대로 적용된다.

## R-05. 신규 innogrid-ui 사용 요소 — MCP·설치본 검증 완료

| 요소 | MCP 근거 | 설치본(0.0.54) 확인 |
|---|---|---|
| Select `label`(구역 필터의 필드 내 라벨) | Select props: `label` — "컨트롤 왼쪽 보조 라벨", 예 '페이지' | `SelectProps`에 `label?: string` ✔ |
| Input `description`(CIDR·게이트웨이 하단 안내문) | Input 문서의 보조 문구 패턴(SearchInput과 동일 계열) | `InputProps.description?: string` ✔ (직접 열람) |
| **Badge**(IP 상태 칩) | props: children(required)/color, 예제 5건 — Table 셀 내 사용 예제 포함, `meta:{enableTooltip:false}` 병기 | `color?: 'important'\|'error'\|'warning'\|'normal'\|'neutral'\|'purple'\|'pink'`, className/style Omit ✔ |
| **다중 선택**(IP 테이블) | Table "다중 선택" 예제: `useMultiSelect` + select 컬럼 `{id:'select', size:45, header: HeaderCheckbox, cell: CellCheckbox, meta:{enableTooltip:false}}` + `useTableSelection` | `HeaderCheckbox`/`CellCheckbox`/`useTableSelection` export ✔ |
| 링크 셀의 행 선택 차단 | Table spec **TBL-SYS-GUARD**: `<span data-skip-row-click>` — 셀 내부 액션과 행 선택 분리(문서화된 계약) | 런타임 속성이라 타입 무관 — 구현 시 동작 확인(quickstart B) |
| 상태 칩 색 | 문서에 color 값별 색상 매핑 없음 | — → **R-10a 이월**: 렌더 육안 대조로 초록 계열 color 선택 |

단일 선택·정렬·페이징·Modal·AlertDialog·Progress·Tabs·SearchInput·IconButton(excel/refresh)은 005에서 검증·사용 완료 — 재검증 불필요(메모리 innogrid-ui-verified-constraints 참조).

## R-06. 대응 컴포넌트 부재 확인 (직접 구현 허용 대상)

005에서 MCP `list_components` 46종 + 설치본 export 전수 대조로 확인한 부재 목록에 아래를 추가 확인함:

1. **텍스트 링크형 요소** — 부재(005/004에서 기확인, TopologyTable 선례) → 구역 링크·할당된 자원 셀은 `text-status-positive` 셀 렌더러 직접 구현
2. **벤더 로고 아이콘** — IconButton icon union·Icon 컴포넌트에 openstack 등 플랫폼 로고 없음(union 전수 열람) → 원본 PNG asset 커밋(R-08)
3. KeyValueTable·ContentCard·EmptyTabContent — 005에서 부재 확인·직접 구현 완료 → **R-07 shared 승격**

## R-07. 공용 3종의 shared 승격

**Decision**: `KeyValueTable`·`ContentCard`·`EmptyTabContent`를 `features/network-zone/components/` → `src/shared/components/`로 이동한다(코드 무변경, import 경로만).

**Rationale**: 아키텍처 규칙의 공통화 기준 충족 — 2개 feature에서 실사용, 도메인 비종속(라벨-값 표, 헤더 카드, 빈 상태), 동일 책임, 독립 변경 가능성 낮음. shared→features 의존이 없어야 하므로 subnet이 쓰려면 shared 이동이 유일한 규칙 적합 경로(feature 간 컴포넌트 참조를 만들지 않음).

**Alternatives**: network-zone에서 import — feature 간 의존 발생, 기각. 복제 — 중복, 기각.

## R-08. Figma asset 정책 — OpenStack 아이콘

**Decision**: 임시 URL(`figma.com/api/mcp/asset/...`, 7일 만료)을 코드에 남기지 않는다(005 R-10 승계). 자원 종류 셀의 OpenStack 로고 PNG는 구현 시작 시 `get_design_context`(노드 `1:52998`의 `1:21` 인스턴스)로 새 URL을 받아 `src/features/subnet/assets/openstack.png`로 다운로드-커밋하고 `import`로 사용한다(선례: `features/network-topology/assets/dropdown-arrow.svg`). 그 외 아이콘(정렬·검색·화살표·excel·refresh·페이징·브레드크럼·모달 X·필수 별)은 전부 컴포넌트 내장 또는 기존 방식으로 대체 가능 — 잔여 다운로드 필요 건은 이 1건뿐.

## R-09. 라우트·메뉴

**Decision**: menuTree에 `/network/subnet`("서브넷") 리프 기존재(LNB 실행 화면으로 실증) — `router.tsx`의 `pageElements`/`pageHandles` 등록 + 상세 `{ path:'network/subnet/:subnetId', handle:{breadcrumb:['CMP','네트워크','서브넷','상세'], title:'서브넷 상세'} }` 1건 추가. LNB 활성 유지는 `useMenuActivation`의 세그먼트 prefix 매칭으로 보장(005 R-11a에서 로직 열람·실행 검증 완료).

## R-10. 구현 단계 이월 확인 항목 — 구현에서 전부 확정 (2026-09-01)

| ID | 항목 | 확인 결과 |
|---|---|---|
| R-10a | Badge 초록 계열 color | **`color="important"` = #DDFAD6 배경/#31AB17 텍스트** — 설치본 `dist/assets/main.css` 대조로 Figma 칩과 정확히 일치 확인. (참고: normal=파랑 #E5F0FF/#06F, error=빨강, warning=노랑, neutral=회색) |
| R-10b | `data-skip-row-click` 동작 | 구역 링크 클릭 시 즉시 `/network/zone/:zoneId`로 라우팅됨을 실행 검증 — 문서화된 계약(TBL-SYS-GUARD) 적용, 행 선택 부작용 없음 |
| R-10c | 헤더 전체 선택 범위 | 현재 목록 전체(6건) 선택/해제로 동작 — spec "현재 목록" 요구 충족, 편집/삭제 활성 토글 실증 |

**구현 중 추가 발견**: ① IP 이용 세트 200px 고정이 목록의 균등 분할 컬럼(~170px)에서 잘림 — Figma도 목록은 셀 폭 맞춤이므로 `IpUsageIndicator`에 width prop(기본 200, 목록 셀 150) 도입. ② 설치본 Table 콜백의 `row.original`이 any로 평가되어(tanstack 타입 의존 미선언) Record 인덱싱 시 TS7053 발생 — 명시 타입 변수로 우회.

## R-11. Phase 2 — 서브넷 API 조사 (2026-09-09, `/v3/api-docs` 직접 재조회 + GET 실측)

**Decision**: 태그 `네트워크 > 서브넷`의 6 endpoint(목록·생성·상세·편집·삭제·행위 이력)와 `네트워크 > IP 주소`의 `listBySubnet`을 연동 대상으로 확정한다. **Rationale**: 005 오전 조사 때 MCP 스냅샷이 오래되어 변경 API를 놓친 선례가 있어 이번에는 `/v3/api-docs`를 직접 재조회했다. `/ips/subnets`(IP 관리, mdcId)·`/network/vpcs/*/subnets`(Tumblebug)·`SubnetDetail`(토폴로지)은 이름만 비슷한 다른 자원이다. **Alternatives**: `list_5?subnetId=`로 IP 탭 조회 — 결과는 같지만 "하위 탭" 전용 endpoint가 명시되어 있고 동기화 범위가 해당 서브넷으로 한정되므로 기각.

**Decision**: 수정 모달은 구역·CIDR을 읽기 전용으로 잠근다. **Rationale**: `update_4` description "게이트웨이/설명 수정 (CIDR·구역은 불변)". 요청은 `SubnetRequest` 4필드를 현재값으로 전송한다(전체 교체 유실 방지). **Alternatives**: 두 필드를 편집 가능하게 두고 서버 거부에 의존 — 사용자 혼동, 기각.

**Decision**: CIDR·IP 형식·중복·게이트웨이 정책은 클라이언트 검증을 추가하지 않는다(FR-017 유지). **Rationale**: Swagger에 정책 서술이 전혀 없고 Phase 1 Assumptions("네트워크 정책 추측 금지")와 일치. 서버 4xx message를 025 토스트로 안내한다.

**Decision**: 구역 필터는 서버 `zoneId` 파라미터로 보내고 query key를 구역별로 분리한다. **Rationale**: 유일한 서버 필터이며 전체 배열 후 클라이언트 필터와 결과가 같지만 계약을 따른다. 응답 zoneId 교차 필터는 유지(서버가 알 수 없는 파라미터를 무시하는 실측).

**Decision**: 삭제는 DELETE 1회만, 거부 시 message 안내. IP 해제·삭제를 프런트가 실행하지 않는다.

## R-12. Phase 2 — 공통 기반·재사용 확인

| 기반 | 실제 구현 | 재사용 |
|---|---|---|
| API Client·인증 | `src/shared/api`(`apiClient.get/post/put/delete`, envelope 언래핑, `ApiError`) | `features/subnet/api/subnetApi.ts` 확장, `features/ip-address/api/ipAddressApi.ts` 신규 |
| Mutation 토스트 | `src/shared/notification/mutationToast.ts`(025) | `hooks/useSubnetMutations.ts` `meta: mutationToast` |
| 서브넷 조회 계층 | 005 Phase 2가 만든 `subnetApi.fetchSubnets`·`mapSubnets`·`subnetKeys.byZone`·`useZoneSubnetsQuery`(구역 상세 탭 소비 중) | `subnetKeys.list(zoneId|'all')`·`detail(id)`·`histories(id)` 추가, `byZone`은 유지(구역 상세 탭) |
| 구역 옵션 | 005 `useNetworkZonesQuery`(`ZoneSummary{id,name}`) | 페이지에서 옵션 주입(R-02 유지) |
| 행위 이력 임시 표 | 005 `ZoneHistoryTable`·`mapHistories`·`ZoneHistoryViewModel` | `HistoryRow`는 구역·서브넷·IP 공용 → `src/shared/components/HistoryTable.tsx`·`src/shared/api/historyMapper.ts`로 승격(R-07 선례). 005 import 경로만 교체 |
| IP 탭 컴포넌트 | 007 `SubnetIpAddressTable`·`SubnetIpAddressToolbar`·`IpStatusBadge`·`IpAddressViewModel` | 그대로 사용. `status` union에 `'unknown'`, `resourceKind` 필드 추가(007 소유, 최소 변경) |
| 오류 분류·재시도 | 005 `classifyZoneError`·`shouldRetry` 패턴 | `subnetQueries.ts classifySubnetError`로 동형 구현 |

## R-13. Phase 2 — Figma 444-78073 비교

`get_metadata` 결과 3개 프레임(1:45440·1:45537·1:48604)과 하위 구성이 R-00과 동일하다. 신규 프레임·컨트롤 없음. Phase 2 화면 변경은 데이터 출처(API), 수정 모달 2필드 읽기 전용(DIFF-010), 행위 이력 탭 내용(DIFF-017), IP 상태 배지 unknown(DIFF-015)에 한정된다.

## R-14. Phase 2 — 계획 결정 (2026-09-09)

**Decision**: 공용 행위 이력 표(`ZoneHistoryTable`·`mapHistories`·`ZoneHistoryViewModel`)를 `src/shared/components/HistoryTable.tsx`·`src/shared/api/historyMapper.ts`로 이동하고 005는 import 경로만 바꾼다. **Rationale**: `HistoryRow`가 구역·서브넷·IP 공용 감사 행이고 feature 간 import를 금지하므로 shared가 맞다(R-07 선례). **Alternatives**: 006에 복제(중복), features/subnet → network-zone import(순환 위험, 기각).

**Decision**: IP 탭 조회는 `staleTime: Infinity` + 자동 재조회 전면 금지. **Rationale**: `listBySubnet`이 OpenStack 동기화를 수행한다는 description. 명시적 새로고침만 refetch. **Alternatives**: 기본 staleTime 0(탭 재진입마다 동기화 유발, 기각).

**Decision**: 변경 후 005 구역 캐시(`['network-zones','list']`·`['network-zones','detail',zoneId]`·`['subnets','by-zone',zoneId]`)를 key 리터럴 상수로 invalidate한다. **Rationale**: 구역 `subnetCount`와 구역 상세 서브넷 탭이 영향을 받는 실제 query이며, feature import 없이 QueryClient 수준에서 처리. 상수에 005 key 동기화 주석을 남긴다.

**Decision**: `ipUsed/ipTotal`을 nullable로 확장해 미제공을 "-"로 표시한다. **Rationale**: "미제공 값을 0으로 바꾸지 않는다". 실측은 항상 제공되지만 계약이 optional.
