# API ↔ UI 차이 대응표: 서브넷 (Phase 2)

**Feature**: 006-subnet | **작성일**: 2026-09-09 | **기준**: Figma Section 444-78073(= Phase 1 노드 1:45440 목록·1:45537 생성 모달·1:48604 상세 — `get_metadata`로 동일 노드 ID·구성 확인, 신규 프레임 없음), spec.md FR-001~028 + Assumptions + Clarifications 2026-09-01, contracts/api-contract.md(2026-09-09 `/v3/api-docs` 재조회·GET 실측), 현재 구현 `src/features/subnet`·`src/pages/SubnetPage.tsx`·`SubnetDetailPage.tsx`, 007 `src/features/ip-address`(IP 탭 컴포넌트 소유)

처리 원칙: API 계약·필수값·서버 검증은 Swagger·실측 기준. 기존 화면 흐름·INNOGRID UI 유지. 근거가 명확한 차이는 AI가 확정(사용자 허용). **계약 모순·의미 불명만 미확정**. API 미지원을 fixture·가짜 성공으로 감추지 않는다. 삭제를 성공시키기 위해 IP 해제·하위 자원 삭제를 임의 실행하지 않는다. 006에 기존 DIFF ID 체계가 없어 `SUBNET-API-UI-DIFF-001`부터 부여한다. 005 Phase 2에서 이미 만든 `features/subnet/api·hooks`(NETWORK-ZONE-API-UI-DIFF-005·006·021)는 그대로 확장한다.

결정 상태: `판단 확정` / `유지` / `미확정(백엔드)` / `미확정(디자인)`.

## A. 데이터 출처·식별자

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| SUBNET-API-UI-DIFF-001 | 1:45440 목록·1:48604 상세 · FR-028 fixture | `GET /network/subnets`(list_4)·`GET /network/subnets/{subnetId}`(get_4) `SubnetSummary` | fixture 12건(`subnet-01`, `zone-01`) ↔ 실서버 정수 id | **판단 확정**: 005 Phase 2가 만든 `subnetApi.fetchSubnets`·`mapSubnets`·`subnetKeys`를 확장(`fetchSubnet`, `subnetKeys.list(zoneId)`·`detail(id)`)해 목록·상세 페이지를 조회로 전환. 006 페이지의 `SUBNET_FIXTURES`·`NETWORK_ZONE_FIXTURES` 참조 제거. **fixture 파일은 007(IP 주소 페이지·IP fixture의 `subnetId` 참조)이 소비 중이라 007 Phase 2까지 유지**(005 DIFF-012와 동일 원칙, fallback 금지) | 로딩·오류 상태 신설 | `features/subnet/api/subnetApi.ts`, `subnetMapper.ts`, `subnetQueries.ts`, `hooks/useSubnetQueries.ts`, `pages/SubnetPage.tsx`, `pages/SubnetDetailPage.tsx`, `model/fixtures.ts`(헤더 주석) |
| SUBNET-API-UI-DIFF-002 | 라우트 `/network/subnet/:subnetId` · FR-026 | path `subnetId` integer. 실측 `999999` → 404 message, `abc` → 403 빈 body | fixture 문자열 id ↔ 정수 | **판단 확정**: `String(id)`를 라우트·query key로. `/^\d+$/` 미충족은 요청 없이 미존재 안내(005 DIFF-011 동일). 404는 기존 "존재하지 않는 서브넷입니다." 문구 유지 | 없음 | `api/subnetQueries.ts SUBNET_ID_PATTERN`, `pages/SubnetDetailPage.tsx` |
| SUBNET-API-UI-DIFF-003 | FR-004 일시 `YYYY-MM-DD HH:mm:ss` | `createdAt/updatedAt` ISO-8601 UTC | 포맷 | **유지(005 DIFF-013·mapper 기존 규칙)**: 로컬 변환, 파싱 불가 원문, 없음 "-". `createdBy/updatedBy` 그대로 | 없음 | `api/subnetMapper.ts formatServerDateTime` |

## B. 목록 · 구역 필터 · 검색

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| SUBNET-API-UI-DIFF-004 | 1:46006 구역 필터(240px) · FR-007·008·010 | `list_4` query `zoneId?`(int64) — 유일한 서버 필터. 실측 `zoneId=2` 빈 배열, 알 수 없는 파라미터는 무시 | 클라이언트 필터 ↔ 서버 필터 | **판단 확정**: 구역 필터는 **서버 파라미터**로 보낸다 — `subnetKeys.list(zoneId ?? 'all')`로 구역별 캐시 분리, "전체"는 파라미터 생략. 응답 `zoneId` 교차 필터(mapper)는 유지(005 DIFF-021). 검색(CIDR/설명)·정렬·페이지·전체 건수는 클라이언트(전체 배열) | 구역 변경 시 재조회 1건 | `hooks/useSubnetQueries.ts useSubnetsQuery(zoneFilter)`, `api/subnetQueries.ts subnetKeys.list·RELATED_CACHE_KEYS`, `pages/SubnetPage.tsx` |
| SUBNET-API-UI-DIFF-005 | 구역 필터·생성 모달 구역 옵션 · FR-008·016 · research R-02 | `GET /network/zones`(list_3) `ZoneSummary{id,name}` — 005 `useNetworkZonesQuery` 기존 | `NETWORK_ZONE_FIXTURES` 옵션 ↔ 서버 구역 | **판단 확정**: 페이지(pages 계층)가 `useNetworkZonesQuery()`로 `{value: String(id), label: name}` 옵션을 만들어 주입(R-02 "features/subnet은 network-zone을 import하지 않음" 유지). 구역 목록 로딩·오류 시 필터·Select는 `isLoading`/`isError`로 표시하고 옵션은 빈 배열 | 옵션 로딩 상태 | `pages/SubnetPage.tsx`, `pages/SubnetDetailPage.tsx`, `components/SubnetToolbar.tsx`(zonesLoading·zonesError props) |
| SUBNET-API-UI-DIFF-006 | FR-003·006·009 정렬·페이지·검색 컬럼 | 서버 정렬·페이지·검색 파라미터 없음(IP 목록만 `searchField`가 있음) | — | **유지**: 클라이언트 `matchesSubnetSearch`·`useTableSort`·`useTablePagination`. 전체 건수 = 필터 결과 길이 | 없음 | `components/SubnetTable.tsx`, `model/subnetSearch.ts` |
| SUBNET-API-UI-DIFF-007 | FR-011 새로고침 "초기화·전체 복귀" | 조회 API | fixture 재표시 ↔ 재조회 | **판단 확정**: 필터·검색·선택 초기화 + `subnetKeys.list('all')` refetch. 재조회 결과에 선택 행 없으면 패널 해제. 재조회 실패 시 이전 행을 숨기고 오류만 표시(005 DIFF-019) | 새로고침 중 아이콘 비활성 | `pages/SubnetPage.tsx`, `components/SubnetToolbar.tsx isRefreshing` |
| SUBNET-API-UI-DIFF-008 | 1:52784 하단 패널 상세 탭 10항목 · FR-014 | `SubnetSummary` 항목으로 전부 채움(`createdBy/updatedBy` 포함) | — | **유지**: 목록 응답 항목 재사용, 추가 요청 없음. IP 이용은 서버 `usedCount/totalHosts/usagePercent`(DIFF-011) | 없음 | `components/SubnetBottomPanel.tsx` |

## C. 생성 · 수정 · 삭제

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| SUBNET-API-UI-DIFF-009 | 1:45537 생성 모달(구역*·CIDR*·게이트웨이*·설명) · FR-016·017·019 | `POST /network/subnets` `SubnetRequest{zoneId,cidr,gateway,description}` → `SubnetSummary`. required·형식·prefix·중복 정책 **미기재**(api-contract §4) | Phase 1 "닫힘만" ↔ 실제 저장. 형식 검증 정책 없음 | **판단 확정**: `useCreateSubnet` + 025 토스트. 클라이언트 검증은 Phase 1 그대로 **존재 검증만**(구역·CIDR·게이트웨이 trim 비어 있지 않음, FR-017 유지 — 서버 정책을 추측해 형식 검증을 추가하지 않음). 서버 4xx message(형식·중복·겹침)는 토스트로 안내하고 모달·입력 유지. `zoneId`는 `Number(zoneId)`로 전송. 성공 시 `list('all')`·`list(zoneId)` invalidate, 새 행 선택 | 저장 동작 신설 | `hooks/useSubnetMutations.ts`(신규), `components/SubnetFormModal.tsx`(isSubmitting·onSubmit), `pages/SubnetPage.tsx` |
| SUBNET-API-UI-DIFF-010 | 수정 모달(생성 모달 재사용, 전 필드 편집) · FR-027 | `PUT /network/subnets/{id}` description **"게이트웨이/설명 수정 (CIDR·구역은 불변)"**. body는 `SubnetRequest` 4필드 | UI는 구역·CIDR도 편집 가능 ↔ 서버 불변 | **판단 확정(Clarify 2026-09-09 Q1=A)**: 수정 모달에서 **구역 Select·CIDR 입력을 현재 값으로 채우고 비활성(읽기 전용) + "생성 후 변경할 수 없습니다" 안내**, 게이트웨이·설명만 편집. 요청은 현재 구역·CIDR을 포함한 4필드 전체 전송(전체 교체 유실 방지). 프리필은 최신 조회값(목록 항목/상세 응답). 서버가 불변 필드 변경을 거부하는 status는 미기재 → message 안내 | 수정 모달 2필드 비활성 | `components/SubnetFormModal.tsx`(mode==='edit' 잠금), `hooks/useSubnetMutations.ts useUpdateSubnet` |
| SUBNET-API-UI-DIFF-011 | 삭제 확인 다이얼로그(CIDR 표기) · FR-027 | `DELETE /network/subnets/{id}` `ApiResponseVoid`. 할당·예약 IP 보유 시 정책 **미기재** | 확정 시 닫힘만 ↔ 실제 삭제 | **판단 확정 + 미확정(백엔드) 병기**: `useDeleteSubnet` + 025 토스트. 확인 문구에 "할당·예약된 IP 주소는 함께 삭제되지 않으며, 남아 있으면 서버가 삭제를 거부할 수 있습니다" 추가. 거부(4xx message)는 토스트 + 다이얼로그 유지(`onClickConfirm` `return false`). **IP 해제·삭제를 프런트가 임의 실행하지 않는다.** 성공 시 `detail/ips/histories(id)` 제거 + 목록 invalidate, 목록은 선택 해제·마지막 페이지 보정, 상세는 목록 이동 | 문구 보강 | `components/SubnetDeleteDialog.tsx`(isPending·onConfirm), `hooks/useSubnetMutations.ts useDeleteSubnet` |
| SUBNET-API-UI-DIFF-012 | 025 공통 Mutation 토스트 | 변경 API 3종 | — | **판단 확정**: `meta: mutationToast({success: toastMessages.created('서브넷'), failure: toastMessages.failed('서브넷 생성')})` 등 3종. inline 완료·실패 문구 없음, 성공 시에만 닫기·이동 | 토스트 | `hooks/useSubnetMutations.ts` |
| SUBNET-API-UI-DIFF-013 | FR-017 "CIDR·IP 형식 검증 없음" · Assumptions "네트워크 정책 추측 금지" | IP 버전·prefix·정규화·중복·게이트웨이 필수/null 의미 전부 미기재(api-contract §4) | — | **미확정(백엔드)**: 형식·정책은 서버가 판정한다는 전제로 클라이언트 검증 추가 없음. 응답 `cidr`·`gateway`가 정규화 결과이므로 표시는 응답값 기준. 게이트웨이 null·''·생략은 mapper가 "-"로 관용. 백엔드 확인 요청 항목(§E) | 없음 | `api/subnetMapper.ts`, `components/SubnetFormModal.tsx`(주석) |

## D. 상세 · IP 주소 탭 · 행위 이력

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| SUBNET-API-UI-DIFF-014 | 1:52989/1:52998 상세 IP 주소 탭 11컬럼 · FR-022~025 · (Clarify: 표는 전체 주소가 아닌 **등록된 할당·예약 주소 목록** — 실측 70건 = usedCount) | `GET /network/ip-addresses/by-subnet/{subnetId}`(listBySubnet, "서브넷의 IP 목록 (하위 탭)", "해당 서브넷만 동기화 후 반환") `IpRow` | 007 `IP_ADDRESS_FIXTURES` 필터 ↔ 전용 endpoint | **판단 확정**: `listBySubnet`을 사용(하위 탭 전용으로 명시, 해당 서브넷만 동기화). `list_5?subnetId=`도 같은 결과지만 전체 동기화 부작용 가능성이 있어 미사용. 조회가 OpenStack 동기화를 유발하므로 자동 재조회(window focus·polling) 금지, 탭 활성 시 1회 + 명시적 새로고침만. IP 탭 검색은 클라이언트(`matchesIpAddressSearch`) 유지 | 탭 활성 시 조회 | `features/ip-address/api/ipAddressApi.ts`(신규, 007 소유)·`ipAddressMapper.ts`·`hooks/useIpAddressQueries.ts useSubnetIpsQuery`, `pages/subnet/SubnetIpAddressPanelTab.tsx`(신규, 상세·하단 패널 공용) |
| SUBNET-API-UI-DIFF-015 | 007 `IpAddressViewModel` · FR-023 상태 pill · FR-024 자원 종류 아이콘 | `IpRow.status` description enum `RESERVED\|ALLOCATED`(실측 둘 다). `resourceType` 실측 `INSTANCE`·`network:router_interface`·`network:distributed`·null(RESERVED). `alias`·`portGroup`·`macAddress`·`description` null 다수. `portGroupId` 없음 | ViewModel `status 'allocated'\|'reserved'`, `resourceType 'openstack'\|null`, `ip`, `subnetCidr`, `portGroupId` | **판단 확정**: mapper — `ALLOCATED→'allocated'`, `RESERVED→'reserved'`, 그 외 값은 **`'unknown'`** 을 union에 추가해 원문 병기 배지(중립색)로 표시(ACTIVE 위장 금지, 022 DIFF-016 준용). `resourceType`: 서버 값이 있으면 `'openstack'`(동기화 출처 `openstack-sync`·OpenStack 자원 종류)로 아이콘 표시하고 **원문 종류(`INSTANCE` 등)는 `resourceKind` 필드에 보존해 텍스트로 표시**, null → "-". `ip=ipAddress`, `subnetCidr=cidr`, `portGroupId=null`(계약 없음), null 필드 → "-" | 상태 배지 종류 1개 추가(unknown), 자원 종류 텍스트 = 서버 원문 | `features/ip-address/types/ipAddress.ts`(status union·resourceKind 추가), `components/IpStatusBadge.tsx`(unknown), `api/ipAddressMapper.ts` |
| SUBNET-API-UI-DIFF-016 | 1:48645 IP 탭 툴바 생성·편집·삭제·내보내기 · FR-025 | IP 예약 생성 `POST /network/ip-addresses`(ReserveIpRequest), 설명 편집 `PUT /{ipId}`, 삭제 `DELETE /{ipId}` — **계약 존재** | UI 노출까지만(Phase 1) | **유지(007 범위)**: 006에서는 버튼 비활성 유지(검색·새로고침만 실동작). 다중 선택은 표시용 — 페이지 이동 시 유지, 검색·새로고침 시 초기화(Clarify 2026-09-09 AI 결정). IP 변경 계약은 007 Phase 2에서 007 모달·다이얼로그와 함께 연동. 내보내기 API 없음 | 없음 | `features/ip-address/components/SubnetIpAddressToolbar.tsx` |
| SUBNET-API-UI-DIFF-017 | 1:48643 상세 행위 이력 탭, 1:52786 하단 패널 행위 이력 탭 · FR-014·021 | `GET /network/subnets/{id}/histories`(histories_1) `HistoryRow` 200 실측 1건(`SUBNET`·`CREATE`) | 빈 상태 ↔ 계약 존재. 005가 같은 `HistoryRow`를 임시 표로 표시 중 | **판단 확정(005 DIFF-004·008 준용)**: 상세·하단 패널 행위 이력 탭에 임시 8컬럼 표. `HistoryRow`는 구역·서브넷·IP 공용 감사 행이므로 005의 `ZoneHistoryTable`·`mapHistories`·`ZoneHistoryViewModel`을 **`src/shared`로 승격**(`shared/components/HistoryTable.tsx`, `shared/api/historyMapper.ts` — R-07 shared 승격 선례, feature 간 import 금지 유지) 후 005·006이 함께 사용. `GET /network/ip-addresses/histories?subnetId=`(IP 단위 이력)는 007 범위 | 탭 내용 신설 | `src/shared/components/HistoryTable.tsx`·`src/shared/api/historyMapper.ts`(이동), `features/subnet/api/subnetApi.ts fetchSubnetHistories`, `hooks/useSubnetQueries.ts useSubnetHistoriesQuery`, `components/SubnetBottomPanel.tsx`, `pages/SubnetDetailPage.tsx` |
| SUBNET-API-UI-DIFF-018 | 하단 패널 IP 주소 탭 · FR-014 | `listBySubnet` 가능 | Figma 하단 패널은 상세 탭만 내용 정의 | **판단 확정(Clarify 2026-09-09 Q2=A, 개정)**: 하단 패널 IP 주소 탭에 상세 화면과 같은 `SubnetIpAddressTable`(007)을 표시. 조회는 **탭이 활성일 때 1회**(`useSubnetIpsQuery(subnetId, active)`, 상세와 같은 query key 공유), 자동 재조회 없음, 새로고침만. 행 선택만으로는 호출하지 않아 동기화 부작용을 제한. 툴바 작업 버튼은 비활성(DIFF-016) | 하단 패널 IP 탭 내용 신설 | `components/SubnetBottomPanel.tsx`(Tabs 제어 상태·`renderIpTab` slot), `pages/SubnetPage.tsx`, `pages/subnet/SubnetIpAddressPanelTab.tsx` |
| SUBNET-API-UI-DIFF-019 | FR-004·014·020 IP 이용 표시 | 서버 `ipRangeFirst/Last`·`totalHosts`·`usedCount`·`usagePercent`. 실측 `usedCount`에 RESERVED 포함(subnet 3: RESERVED 12 = usedCount 12) | — | **유지(005 DIFF-006 mapper)**: 표시 = 서버 값, 백분율 `floor(usagePercent)`. "사용 수"는 할당+예약 합계라는 의미를 spec Key Entities에 명시. CIDR로 계산하지 않음 | 없음 | `api/subnetMapper.ts numberOrNull`, `components/IpUsageIndicator.tsx`, `components/SubnetTable.tsx`(정렬값 -1) |
| SUBNET-API-UI-DIFF-020 | Assumptions "Loading/Error 제외" · FR-026 | 404 message·403 빈 body·네트워크 0 | Phase 1 발생 경로 없음 | **판단 확정**: 목록·상세·IP 탭·이력 탭 Table `isLoading/isError/errorMessage`(005 DIFF-016 동일 분류: 404 미존재/403 권한/0 네트워크/MappingError/그 외). 상세 페이지 5상태 분기. 빈 목록 위장 금지 | 로딩·오류 표시 | `api/subnetQueries.ts classifySubnetError`, `pages/SubnetPage.tsx`, `pages/SubnetDetailPage.tsx` |
| SUBNET-API-UI-DIFF-021 | 유사 자원 혼동 금지 | `/ips/subnets`(IP 관리·mdcId), `/network/vpcs/*/subnets`(Tumblebug), `SubnetDetail`(토폴로지 OpenStack 서브넷), `IpAllocation.status AVAILABLE` | — | **판단 확정**: 006 서브넷은 `/network/subnets*`, IP 탭은 `/network/ip-addresses/by-subnet`만 사용. 다른 자원 endpoint·enum 혼용 금지(api-contract §0-5) | 없음 | `api/subnetApi.ts`(주석) |

## E. 백엔드 확인 요청 (미확정)

| 항목 | 내용 | 관련 |
|---|---|---|
| `SubnetRequest` 정책 | required(특히 gateway), IPv6 지원, 허용 prefix 범위, 네트워크 주소 정규화(호스트 비트 입력 시 400 vs 정규화), 중복·겹침 CIDR 허용 범위, 게이트웨이 null/''/생략 의미, 오류 status·message 형태 | DIFF-009·013 |
| 편집 불변 필드 처리 | `zoneId`·`cidr`가 현재값과 다르면 400인지 무시인지 | DIFF-010 |
| 삭제 정책 | 할당·예약 IP 보유 서브넷 삭제 시 거부(409?)/연쇄 여부와 message | DIFF-011 |
| `IpRow.status`·`resourceType` enum | status 전체 값 목록(RESERVED·ALLOCATED 외), resourceType 값 목록과 표시명 | DIFF-015 |
| 조회 동기화 부작용 | `listBySubnet`·`list_5` 호출이 OpenStack 동기화를 수행 — 호출 빈도 제한 필요 여부 | DIFF-014 |

## F. Figma 444-78073 신규 기능 식별

Section 444:78073은 Phase 1 참조 노드 3개(1:45440·1:45537·1:48604)를 그대로 포함하며 툴바(3버튼·구역 필터 240·검색 컬럼 140·검색창 260)·8컬럼·하단 패널 탭 3종·모달 입력 4종·상세 탭 2종·IP 표 11컬럼 구성이 research R-00과 동일하다. **신규 추가 기능 없음.** Swagger에만 있는 기능(IP 예약 생성·설명 편집·삭제, IP 단위 행위 이력, 서버 IP 검색 `searchField`)은 007 범위로 기록하고 006에서 확장하지 않는다.

> SUBNET-API-UI-DIFF-001 후속(2026-09-14): 007 Phase 2에서 마지막 소비자(007 페이지)가 제거되어 `model/fixtures.ts`를 삭제했다(IP-ADDRESS-API-UI-DIFF-001).
