# API ↔ UI 차이 대응표: 네트워크 구역 (Phase 2)

**Feature**: 005-network-zone | **작성일**: 2026-09-09 | **기준**: Figma Section 439-78069(= Phase 1 노드 1:40444 목록·1:41004 생성 모달·1:43528 상세 — `get_metadata`로 동일 노드 ID 확인, 신규 프레임 없음), spec.md FR-001~026 + Assumptions, contracts/api-contract.md(2026-09-09 실측), 현재 구현 `src/features/network-zone`·`src/pages/NetworkZonePage.tsx`·`NetworkZoneDetailPage.tsx`

처리 원칙: API 계약·필수값·서버 검증은 Swagger·실측 기준. 기존 화면 흐름·INNOGRID UI 유지. 근거가 명확한 차이는 AI가 확정(사용자 허용). **계약 모순·의미 불명만 미확정**. API 미지원을 fixture·가짜 성공으로 감추지 않는다. 하위 자원 연쇄 삭제를 프런트가 임의로 수행하지 않는다. 005에 기존 DIFF ID 체계가 없어 `NETWORK-ZONE-API-UI-DIFF-001`부터 부여한다.

결정 상태: `판단 확정` / `유지` / `미확정(백엔드)` / `미확정(디자인)` / `차단(백엔드)`.

## A. 계약 부재·차단

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| NETWORK-ZONE-API-UI-DIFF-001 | 1:40444·1:43528 전체 · FR-026 fixture | `네트워크 구역` 태그 4 endpoint 전부 GET, 응답 `Map<String,Object>` | fixture 12건 ↔ 실서버 조회. 필드 키는 Swagger에 없고 실측으로만 확정 | **판단 확정**: `api/networkZoneApi.ts`·`Mapper`·`Queries.ts`(022/010 패턴)로 조회 전환. mapper는 실측 키(`id,name,description,createdBy,updatedBy,createdAt,updatedAt,subnetCount,interfaceCount`) 기준, 필수 구조(배열·`id`·`name`) 외 선택 필드는 관용. 005 페이지의 fixture import 제거. FR-026 개정 | 로딩·오류 상태 신설 | `model/fixtures.ts`(005 페이지에서 참조 제거 — DIFF-012 참조), `pages/NetworkZone*Page.tsx` |
| NETWORK-ZONE-API-UI-DIFF-002 | 1:41004 생성 모달, 1:40472~74·1:44596/44602 생성·편집·삭제 버튼 · FR-015~018, FR-024~025 | `POST/PUT/DELETE /network/zones*` **없음**(Swagger 전수) | 화면은 생성·편집·삭제 흐름 완비 ↔ 서버 계약 없음 | **판단 확정(2026-09-09 오후 갱신본으로 연동)**: 오전에는 계약 부재로 차단(Clarify Q1=A 비활성)했으나 사용자 지적 후 `/v3/api-docs` 재조회에서 `POST/PUT/DELETE /network/zones` 확인 → `useCreateZone/useUpdateZone/useDeleteZone` + 025 공통 토스트로 연동, 버튼은 Figma대로 활성(편집·삭제는 선택 시). `ZoneRequest`에 required·길이 없음 → 클라이언트 검증은 이름 필수(trim)만, 서버 4xx message는 토스트로 안내하고 모달·입력 유지. 편집은 PUT 전체 교체지만 필드가 name·description 둘뿐이라 유실 없음(최신 조회값 프리필). 오전 결정(비활성+사유 문구, `model/unsupported.ts`)은 폐기 | Figma 일치(비활성 해제) | `hooks/useNetworkZoneMutations.ts`, `components/NetworkZoneToolbar.tsx`, `NetworkZoneFormModal.tsx`, `NetworkZoneDeleteDialog.tsx`, 페이지 2종 |
| NETWORK-ZONE-API-UI-DIFF-003 | 하위 자원 삭제 정책 | 삭제 API 없음. 구역 응답에 `subnetCount`·`interfaceCount` 제공 | — | **유지(연동 후에도 원칙)**: `DELETE /network/zones/{zoneId}` 1회만 호출. 하위 서브넷·인터페이스 보유로 서버가 거부하면 4xx message를 토스트로 안내하고 다이얼로그를 유지한다. 프런트가 하위 자원을 연쇄 삭제하지 않는다. 확인 문구에 "소속 서브넷·인터페이스는 함께 삭제되지 않음" 명시 | 확인 문구 보강 | `NetworkZoneDeleteDialog.tsx`, `hooks/useNetworkZoneMutations.ts useDeleteZone` |
| NETWORK-ZONE-API-UI-DIFF-004 | 1:44314 행위 이력 탭, 1:46546 하단 패널 행위 이력 탭 · FR-011·FR-021 | 오전: history endpoint 없음 → 오후 갱신본: `GET /network/zones/{zoneId}/histories` → `HistoryRow{performedBy,clientIp,target,action,result,detail,startedAt,completedAt}` 200 실측 | 계약은 생겼으나 Figma에 표 디자인 없음 | **판단 확정(사용자 지시 2026-09-09, 디자인 미정·임시 표)**: 상세 화면 행위 이력 탭에 innogrid Table 표준형 8컬럼(시작 일시/완료 일시/수행자/클라이언트 IP/대상/동작/결과/상세)으로 조회 표시. `action·result·target`은 enum 미기재라 서버 원문 그대로(라벨·색 추측 금지). 탭 활성 시 조회, 편집 성공 시 invalidate. 하단 패널 행위 이력 탭은 Figma대로 내용 없음(상세 안내 문구). 디자인 확정 시 컬럼·상태 표현 조정 | 탭 내용 신설(임시 표) | `src/shared/components/HistoryTable.tsx`·`src/shared/api/historyMapper.ts mapHistories`(006 Phase 2에서 `ZoneHistoryTable`·`mapHistories`를 shared로 승격, 2026-09-09), `api/networkZoneApi.ts fetchZoneHistories`, `hooks/useNetworkZoneQueries.ts`, `pages/NetworkZoneDetailPage.tsx` |

## B. 하위 자원 조회

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| NETWORK-ZONE-API-UI-DIFF-005 | 1:48062/1:48072 상세 서브넷 탭 · FR-022 | `GET /network/zones/{id}/subnets`(getZoneSubnets, summary "상세 — 서브넷 탭") **실측 403 빈 body**(ADMIN, id 2·3). `GET /network/subnets?networkId=`(listSubnets, "networkId로 필터 가능") 200 | 전용 endpoint 사용 불가 ↔ 대체 endpoint 존재 | **판단 확정(오후 갱신본)**: 전용 endpoint는 갱신본에서 **제거**되어 `GET /network/subnets?zoneId=`(list_4)가 유일한 계약이다. 응답 `zoneId` 교차 필터 유지(DIFF-021). 오전의 403 확인 요청은 해소(endpoint 삭제) | 없음(동일 7컬럼) | `features/subnet/api/subnetApi.ts fetchSubnets`, `subnetMapper.ts mapSubnets` |
| NETWORK-ZONE-API-UI-DIFF-006 | 1:48072 IP 주소 범위·IP 주소 이용 셀 · FR-022·FR-023 | Subnet `ipRangeFirst`·`ipRangeLast`·`totalHosts`·`usedCount`·`usagePercent(소수 2자리)` | ViewModel `ipRange`(단일 문자열)·`ipUsed/ipTotal`·백분율 클라이언트 버림 계산 | **판단 확정**: mapper가 `ipRange = "${first} ~ ${last}"`, `ipUsed=usedCount`, `ipTotal=totalHosts`. 백분율은 서버 `usagePercent`를 **버림(floor)** 해 표시(Figma 14/254=5% 표기 관행·006 `ipUsagePercent` 동일 규칙). `usagePercent` 부재 시 `used/total`로 계산, `total<=0`이면 0 | 없음 | `api/networkZoneMapper.ts`, `features/subnet/model/ipUsage.ts`(재사용) |
| NETWORK-ZONE-API-UI-DIFF-007 | FR-022 서브넷 탭 7컬럼 | Subnet 응답에 `zoneName`·`createdBy`·`updatedBy` 추가 제공 | 화면 미표시 필드 | **유지**: 7컬럼 그대로, 추가 필드 미표시(006 상세에서 사용) | 없음 | — |
| NETWORK-ZONE-API-UI-DIFF-008 | 1:46546 하단 패널 서브넷·네트워크 인터페이스 탭 · FR-011 · Assumptions | #4·#5로 조회 가능 | Figma 하단 패널은 상세 탭만 내용 정의 | **판단 확정(개정, 사용자 요구 2026-09-09)**: 하단 패널 행위 이력 탭은 상세 화면과 동일한 임시 표(`ZoneHistoryTable`, `useZoneHistoriesQuery` — 같은 query key 공유)를 탭 활성 시 조회해 표시한다. 서브넷·네트워크 인터페이스 탭은 Figma대로 빈 상태 유지(API가 있다는 이유로 확장하지 않음) | 하단 패널 행위 이력 탭 내용 신설 | `components/NetworkZoneBottomPanel.tsx` |
| NETWORK-ZONE-API-UI-DIFF-009 | 1:44314 상세 네트워크 인터페이스 탭 · FR-021 · Assumptions | `GET /network/zones/{id}/interfaces` 200 `{id,deployZone,networkName,openstackNetworkId,datacenter}` | 탭 내용 Figma 미정의 ↔ 계약 존재·실측 완료 | **판단 확정(Clarify 2026-09-09 Q2=B, 디자인 미정·임시 표)**: innogrid Table 표준형 4컬럼(배포영역 `deployZone` / 네트워크 이름 `networkName` / OpenStack 네트워크 ID `openstackNetworkId` / 데이터센터 `datacenter`, null→"-")으로 조회 표시. 툴바 없음, 정렬·클라이언트 페이지네이션·빈 상태·로딩·오류는 서브넷 탭 규칙 준용. 디자인 확정 시 컬럼만 조정 | 탭 내용 신설(임시 표) | `api/networkZoneApi.ts fetchZoneInterfaces`, `components/ZoneInterfaceTable.tsx`(신규), `pages/NetworkZoneDetailPage.tsx` |
| NETWORK-ZONE-API-UI-DIFF-010 | 1:44317 서브넷 탭 툴바 생성·편집·삭제·내보내기 · FR-022 | 서브넷 CRUD·export endpoint 없음(`/network/vpcs/{vpcName}/subnets`는 Tumblebug VPC 서브넷 — 다른 자원) | UI 노출까지만(Phase 1) | **유지(006 범위)**: 오후 갱신본에 `POST/PUT/DELETE /network/subnets*`가 추가되었으나 006 Phase 2 범위이므로 005에서는 버튼 비활성 유지(API 존재만으로 006 기능을 확장하지 않음). Tumblebug VPC 서브넷 API로 대체하지 않음 | 없음 | `features/subnet/components/SubnetTabToolbar.tsx` |

## C. 식별자·형식·조회 정책

| ID | Figma / FR | Swagger 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| NETWORK-ZONE-API-UI-DIFF-011 | 라우트 `/network/zone/:zoneId` · data-model `id: string` | `id` 정수, path `networkId` string. 비숫자 `abc` → 403 빈 body, 미존재 → 404 message | fixture `zone-01` 형식 ↔ 숫자 | **판단 확정**: `String(id)`를 라우트·query key로 사용. 상세 진입 시 `/^\d+$/` 미충족은 요청 없이 미존재 화면(403이 권한 오류와 구분되지 않기 때문). 404는 서버 message 대신 기존 "존재하지 않는 네트워크 구역입니다." 문구 유지 | 없음 | `api/networkZoneQueries.ts ZONE_ID_PATTERN`, `pages/NetworkZoneDetailPage.tsx` |
| NETWORK-ZONE-API-UI-DIFF-012 | FR-026 fixture · 006 `SubnetPage`·`SubnetDetailPage`의 `NETWORK_ZONE_FIXTURES` import | — | 006(Phase 1, fixture)이 005 fixture로 구역 필터 옵션을 만든다 | **판단 확정**: 005 페이지는 fixture 참조를 제거하되 `model/fixtures.ts` 파일은 **006 Phase 2까지 유지**(006이 소비 중, 삭제 시 006 빌드 깨짐). 파일 주석에 "005 운영 경로 미사용·006 Phase 2에서 제거" 명시. fallback 용도 사용 금지 | 없음 | `model/fixtures.ts`, `pages/SubnetPage.tsx:4`, `pages/SubnetDetailPage.tsx:9` |
| NETWORK-ZONE-API-UI-DIFF-013 | FR-004 일시 `YYYY-MM-DD HH:mm:ss` | `createdAt/updatedAt` ISO-8601 UTC `Z` | 포맷 문자열 ↔ ISO | **판단 확정**: mapper에서 로컬 시간대 `YYYY-MM-DD HH:mm:ss` 변환(022 `formatServerDateTime` 규칙, 파싱 불가 시 원문). `createdBy/updatedBy` 이메일은 그대로 표시 | 없음 | `api/networkZoneMapper.ts` |
| NETWORK-ZONE-API-UI-DIFF-014 | FR-003·005·007·008 정렬·페이지·검색 | `listZones` 파라미터 없음, 전체 건수 없음 | 서버 페이징·검색 없음 | **유지**: 클라이언트 정렬·페이지네이션·컬럼 한정 검색(`matchesZoneSearch`) 그대로. 전체 건수 = 응답 배열 길이. 서버 파라미터가 추가되면 재검토 | 없음 | `components/NetworkZoneTable.tsx`, `model/zoneSearch.ts` |
| NETWORK-ZONE-API-UI-DIFF-015 | FR-009 새로고침 "초기 데이터 기준" · US3-6 선택 해제 | 조회 API만 | fixture 재표시 ↔ 서버 재조회 | **판단 확정**: 새로고침 = 검색·선택 초기화 + `invalidateQueries(zoneKeys.list)` 재조회. 재조회 결과에 선택 행이 없으면 선택·하단 패널 해제(기존 규칙 승계). 하단 패널은 목록 응답 항목을 그대로 사용(상세 재요청 없음). FR-009 개정 | 새로고침 중 아이콘 로딩 | `pages/NetworkZonePage.tsx`, `components/NetworkZoneToolbar.tsx` |
| NETWORK-ZONE-API-UI-DIFF-016 | Assumptions "Loading/Error 상태 제외" | 조회 실패·403·404·네트워크 오류 발생 경로 신설 | Phase 1은 발생 경로 없음 | **판단 확정**: Table `isLoading`·`isError`·`errorMessage` 사용(010/022 선례). 오류 분류: 404 미존재 / 403(토큰 보유) 권한 / 0 네트워크 / 그 외(MappingError 포함) 서버 오류. 빈 목록으로 위장 금지. 상세 페이지는 로딩·미존재·권한·오류 4상태 분기. 재시도는 401/403/404·MappingError 제외 1회 | 로딩·오류 표시 신설 | `api/networkZoneQueries.ts classifyZoneError`, 페이지 2종 |
| NETWORK-ZONE-API-UI-DIFF-017 | Figma 상세 정보 카드 6항목 | 응답 `subnetCount`·`interfaceCount` 추가 | 화면에 없음 | **유지**: 미표시. 디자인 추가 시 검토 | 없음 | — |
| NETWORK-ZONE-API-UI-DIFF-019 | FR-027 오류 위장 금지 · FR-009 새로고침 | TanStack Query는 refetch 실패 시 이전 data를 유지한다 | 재조회 실패 후 이전 행이 정상처럼 남음 | **판단 확정(구현 중 확인)**: `isError`이면 표에 빈 배열 + `isError`/`errorMessage`를 전달해 오류 상태만 표시한다(목록·서브넷·인터페이스 탭 동일). 선택·하단 패널도 함께 해제됨 | 재조회 실패 시 행 미표시 | `pages/NetworkZonePage.tsx`, `pages/NetworkZoneDetailPage.tsx` |
| NETWORK-ZONE-API-UI-DIFF-018 | 025 공통 Mutation 토스트 | 변경 API 3종(오후 갱신본) | — | **판단 확정**: `useCreateZone/useUpdateZone/useDeleteZone`에 `meta: mutationToast` 선언(생성/수정/삭제 문구, 실패 기본 문구). inline 완료·실패 문구 없음, 성공 시에만 닫기·이동 | 토스트 표시 | `hooks/useNetworkZoneMutations.ts` |
| NETWORK-ZONE-API-UI-DIFF-020 | 1:44314 네트워크 인터페이스 탭(조회만 그려짐) | 오후 갱신본 `PUT /network/zones/{zoneId}/interfaces`(전체 교체, `InterfaceRef[]`)·`GET /network/zones/interface-candidates`(OpenStack 네트워크 후보 5건 실측) | 인터페이스 추가·해제 UI가 Figma에 없음 | **미확정(디자인)**: 저장·후보 API는 호출 함수를 두지 않는다. 디자인 확정 시 "후보 선택 → 전체 교체 PUT" 흐름으로 연동(022 서버 추가 모달 선례) | 없음 | `api/networkZoneApi.ts`(주석) |
| NETWORK-ZONE-API-UI-DIFF-021 | 서브넷 탭 조회 파라미터 | 오전 `networkId`(string) → 오후 갱신본 `zoneId`(integer). 실측: 알 수 없는 파라미터(`networkId`)는 무시되어 전체 서브넷이 반환됨 | 파라미터명 변경 | **판단 확정**: `zoneId` 사용. 서버가 필터를 무시할 수 있어 mapper의 `zoneId` 교차 필터를 유지한다(다른 구역 행 혼입 방지) | 없음 | `features/subnet/api/subnetApi.ts`, `subnetMapper.ts` |

## D. 백엔드 확인 요청 (미확정·차단 목록)

| 항목 | 내용 | 관련 |
|---|---|---|
| 네트워크 구역 생성·편집·삭제 API | (해소) 오후 갱신본에 추가되어 연동. 남은 확인: `ZoneRequest` 필수·길이·이름 중복 범위, 하위 자원 보유 구역 삭제 시 status·message 형태 | DIFF-002·003 |
| `GET /network/zones/{id}/subnets` 403 | (해소) 갱신본에서 endpoint 제거 — `listSubnets?zoneId=` 사용 | DIFF-005·021 |
| `GET /network/ips?networkId=` 403 | 동일 증상(007 범위) | 기록만 |
| 네트워크 인터페이스·행위 이력 탭 디자인 | 조회는 임시 표(Table 표준형)로 연동됨. 인터페이스 추가·해제(저장 PUT·후보 GET)는 디자인 확정 후 연동. `action·result` enum 값 목록 확인 필요(라벨·색 표현용) | DIFF-009·020·004 |
| `description`·`gateway` nullable | 실측은 전부 문자열. null 허용 여부 미확인(mapper 관용 처리) | api-contract §1·§2 |
| 변경 API 도입 시 확인 필요(현재 판단 불가) | 이름 중복 범위(전역/배포영역별)·이름·설명 길이 제한, 설명 null/빈 문자열/생략의 의미, 수정이 전체 교체(PUT)인지 부분(PATCH)인지, 하위 서브넷·인터페이스 보유 구역 삭제 정책(거부/차단/연쇄) — 프런트는 어떤 경우에도 연쇄 삭제하지 않음 | DIFF-002·003 |

## E. Figma 439-78069 신규 기능 식별

`get_metadata` 결과 Section은 Phase 1 참조 노드 3개(1:40444·1:41004·1:43528)를 그대로 포함하며 자식 노드 ID·구성(툴바 버튼 3종, 4컬럼, 하단 패널 탭 4종, 모달 입력 2종, 상세 탭 3종, 서브넷 7컬럼)이 Phase 1 조사(research R-1)와 동일하다. **신규 추가 기능 없음.**

> NETWORK-ZONE-API-UI-DIFF-012 후속(2026-09-14): 007 Phase 2에서 마지막 소비자(007 페이지)가 제거되어 `model/fixtures.ts`를 삭제했다(IP-ADDRESS-API-UI-DIFF-001).
