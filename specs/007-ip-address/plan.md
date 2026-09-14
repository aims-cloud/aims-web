# Implementation Plan: IP 주소 관리 UI

**Branch**: `007-ip-address` | **Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-ip-address/spec.md`

## Summary

네트워크 > IP 주소 목록·생성 모달·상세 화면(행위 이력 탭)을 Figma 3개 노드 기준으로 구현한다. 백엔드 미연동 — ViewModel + mock fixture, 생성·편집·삭제는 UI 흐름까지만(Q1). 핵심 설계는 ① **IP 주소 도메인을 `features/ip-address`로 신설·이관**(006 패턴 재현 — 서브넷 feature의 IP 코드가 원천), ② **구역→서브넷 종속 필터/선택**(페이지 주입 + Select 비활성), ③ **4옥텟 분할 IP 입력 직접 구현**(Q2), ④ 다중 선택(체크박스)과 작업 대상 행(onClickRow+activeRowId — MCP 문서화 용도 그대로)의 이원화다. 목록 테이블과 서브넷 상세 IP 테이블은 컬럼 구성·표현이 달라 **통합하지 않고 2벌 유지**한다(사용자 지시 4 — 성급한 범용 추상화 금지).

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2.8

**Primary Dependencies**: @innogrid/ui 0.0.54(로컬 tgz), react-router-dom 7.18.2, Tailwind CSS 4.3.3. TanStack Query·Zustand 미사용(선례 동일 판단)

**Storage**: N/A (fixture 상수, 런타임 불변 — Q1)

**Testing**: 러너 미도입 — `npm run lint` + `npm run build`(tsc -b) + quickstart 수동 검증

**Target Platform**: 데스크톱 웹 (1920px)

**Project Type**: SPA (Vite)

**Performance Goals**: 전 조작 1초 이내(SC-002)

**Constraints**: innogrid-ui 미문서화 API 금지 — 단 **Select 비활성 1건은 정당화된 예외**(Complexity Tracking 참조). Figma 임시 asset URL 금지. IP 검증은 옥텟 숫자·3자리 제한이 전부(FR-016)

**Scale/Scope**: 화면 2개 + 모달 2개 + `features/ip-address` 신설 + subnet의 IP 코드 이관. fixture: IP 12건(할당/예약 혼재), 행위 이력 6건

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | **PASS (예외 1건 정당화)** | 전 요소 MCP+설치본 검증(research R-02~R-06). 직접 구현은 부재 확인된 것(IpOctetInput, 링크 셀, 안내 배너)뿐. **Select 비활성(isDisabled)은 MCP 미문서화** — Complexity Tracking에 정당화 기재, 대안 검토 완료 |
| II. Spec-Driven Development | PASS | spec 007(FR-001~024) 기반, clarification 3건 기록. IP·네트워크 정책 추측 없음 |
| III. Reuse Before Creation | PASS | 005/006 산출물(shared 3종, 링크 셀·사전 필터링·패널·모달·다이얼로그·다중 선택 패턴) 재사용, IP 코드 이관으로 중복 제거. 신규 패키지 0 |
| IV. Type Safety & Explicit Errors | PASS | ViewModel 명시 타입, `row.original` any 우회 패턴(006 확립) 적용 |
| V. Minimal Change Scope | PASS | 기존 수정: router + SubnetDetailPage(import 교체) + subnet feature 정리(이관 필연분) — research R-01에 목록 명시 |

**Post-Phase-1 재평가**: PASS 유지. Complexity Tracking 1건(아래).

## Project Structure

### Documentation (this feature)

```text
specs/007-ip-address/
├── spec.md / plan.md / research.md / data-model.md / quickstart.md
├── contracts/ui-contract.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── app/router.tsx                          # [수정] /network/ip-address 등록 + 상세 라우트 1건
├── pages/
│   ├── IpAddressPage.tsx                   # [신규] 목록 — 필터 3종·다중 선택·작업 대상·모달 조합
│   ├── IpAddressDetailPage.tsx             # [신규] 상세 — 14필드 카드 + 행위 이력 탭
│   └── SubnetDetailPage.tsx                # [수정] IP 탭 import를 features/ip-address로 교체
├── shared/assets/
│   └── openstack.png                       # [이동] features/subnet/assets → shared (2개 feature 사용, R-07)
└── features/
    ├── subnet/                             # [수정] IP 코드 제거(이관), assets 제거
    └── ip-address/                         # [신설]
        ├── components/
        │   ├── IpAddressTable.tsx          # [신규] 목록 12컬럼 — 구역·서브넷 링크 셀, 상태 칩, 다중 선택+activeRowId
        │   ├── IpAddressToolbar.tsx        # [신규] 필터 3종(구역/종속 서브넷/상태) + 검색 + refresh
        │   ├── IpAddressBottomPanel.tsx    # [신규] 탭 상세/IP 주소/행위 이력 + 상세 보기, 14필드
        │   ├── IpAddressFormModal.tsx      # [신규] 배너+라디오+구역/종속 서브넷 Select+IpOctetInput+설명
        │   ├── IpOctetInput.tsx            # [신규·직접 구현] 4옥텟 분할 입력 (R-05)
        │   ├── IpStatusBadge.tsx           # [신규] 상태→라벨·Badge color 매핑 (3곳 사용)
        │   ├── IpAddressDeleteDialog.tsx   # [신규] AlertDialog 표준형
        │   ├── ActivityLogTable.tsx        # [신규] 행위 이력 8컬럼
        │   ├── ActivityLogToolbar.tsx      # [신규] 검색·refresh만 (작업 버튼 없음)
        │   ├── SubnetIpAddressTable.tsx    # [이관·개명] 기존 subnet/IpAddressTable (서브넷 상세 탭 전용)
        │   └── SubnetIpAddressToolbar.tsx  # [이관·개명] 기존 subnet/IpAddressToolbar
        ├── model/
        │   ├── fixtures.ts                 # [이관+확장] IP_ADDRESS_FIXTURES 12건, ACTIVITY_LOG_FIXTURES 6건
        │   └── ipSearch.ts                 # [이관] matchesIpAddressSearch + matchesActivityLogSearch
        └── types/
            └── ipAddress.ts                # [이관+확장] IpAddressViewModel, ActivityLogViewModel, IpFormValue 등
```

**Structure Decision**: IP 도메인 단일 소유 feature 신설(R-01). 의존 방향: `pages → features/*` 만 사용, **feature 간 import 금지 유지** — 구역·서브넷 옵션(필터·모달)과 구역별 서브넷 종속 옵션은 페이지가 `NETWORK_ZONE_FIXTURES`·`SUBNET_FIXTURES`로 만들어 props 주입(R-02). `features/subnet(SubnetDetailPage 경유)` → `features/ip-address` 방향은 페이지 계층에서만 발생. openstack.png는 shared/assets로 승격(subnet·ip-address 공용). `hooks/`·`api/` 없음(선례 동일).

## Figma → innogrid-ui 매핑표 (요약)

상세 근거는 [research.md](./research.md) R-02~R-06.

| Figma 요소 (node) | innogrid-ui | 핵심 Props | 재사용/직접 구현 |
|---|---|---|---|
| 브레드크럼·타이틀 (1:53593, 3:57618) | AppLayout 슬롯 | 라우트 handle ("IP주소"/"IP 주소 상세") | 기존 패턴 |
| 생성/편집/삭제/상세 보기 | Button | 활성 규칙: 편집=선택 1건, 삭제=1건 이상(spec Assumptions) | 선례 패턴 |
| 구역 필터 (1:53604) | Select | `label="네트워크 구역"`, 200px, 페이지 주입 옵션 | 006 label Select |
| **종속 서브넷 필터** (1:55085) | Select | `label`, 200px, **`isDisabled`(구역 미선택 시)** — 예외 정당화 R-03 | 신규 — 종속 옵션은 페이지가 zone별 계산 |
| 상태 필터 (1:55095) | Select | `label="상태"`, 160px, 옵션 전체/할당됨/예약됨 | 동일 패턴 |
| 검색 드롭다운/검색창/refresh | Select/SearchInput/IconButton | 기본 선택 "IP 주소"(placeholder 아닌 값) | 선례 |
| 목록 테이블 12컬럼 (1:55120) | Table + HeaderCheckbox/CellCheckbox | `useMultiSelect` + **`onClickRow`+`activeRowId`**(작업 대상 행 — MCP 문서화 용도) | 006 다중 선택 + 신규 조합 |
| 구역·서브넷 링크 셀 (1:55555/62) | 부재(기확인) | `data-skip-row-click` + `text-status-positive` → 기존 라우트 이동 | SubnetTable 링크 셀 패턴 |
| 상태 칩 (I1:55136) | Badge | 할당됨=`important`(기판정). 예약됨 색은 렌더 대조(R-08a) | **IpStatusBadge**로 매핑 집약 |
| 할당된 자원 셀 (1:55139) | 부재 | shared openstack.png + 링크 스타일(무동작) | 006 셀 패턴 |
| 페이징/빈 상태/하이라이트 | Table 내장 | emptyMessage 분기(사전 필터링 R-04) | 선례 |
| 하단 패널 (1:53713) | Tabs + Button + KeyValueTable | 래퍼 absolute 버튼, 14필드(칩·아이콘·링크 ReactNode) | 005/006 패널 + shared |
| 생성 모달 (3:57270) | Modal + RadioGroupButton + Select + Textarea | `size={{width:480}}` | 선례 + 신규 라디오 |
| 안내 배너 (I3:57274) | 부재(46종 대조) | gray-25 박스 직접(Tailwind) | 직접 구현 |
| **생성 방식 라디오** (I3:57277) | **RadioGroupButton** | `options=[단일,범위]`, `orientation="vertical"`, `value/onValueChange` — 예제 14건 문서화 | 신규 — 첫 Radio 사용 |
| 종속 서브넷 선택(모달) (I3:57279) | Select | `isDisabled`(구역 미선택) + placeholder "데이터가 존재하지 않습니다." | 필터와 동일 예외 |
| **4옥텟 IP 입력** (3:57486) | **부재**(search_docs 0건·46종 대조) | — | **IpOctetInput 직접 구현**(R-05): 한 보더 박스 + 내부 native input 4개 |
| 편집·삭제 UI (Figma 없음) | Modal/AlertDialog | 표준형(FR-023, 선례 승계) | FormModal edit·DeleteDialog 패턴 |
| 행위 이력 테이블 (3:58517) | Table + Select + SearchInput | 8컬럼 텍스트 셀, 검색만 있는 툴바 | 테이블·검색 패턴 |

## 핵심 동작 명세

### 목록 Table

- 컬럼: select(45) / ip / zoneName(링크→`/network/zone/:zoneId`) / subnetCidr(링크→`/network/subnet/:subnetId`) / status(IpStatusBadge) / resourceType(텍스트, "-") / resourceName(아이콘+링크 스타일·무동작, 160px) / alias / portGroup / macAddress / description / createdAt(180px) — 데이터 컬럼 정렬, **수정 일시 없음**(Figma)
- 선택 이원화: `useMultiSelect`+체크박스(편집/삭제 활성 기준) ∥ `onClickRow`로 `activeRowId` 지정(하이라이트+하단 패널). 링크 셀·체크박스는 행 클릭에서 제외(TBL-SYS-GUARD·내장 분리)
- 작업 대상이 필터 결과에서 소실 → activeRowId 해제(패널 닫힘). 체크박스 선택은 id 기반 유지(FR-014, Edge)

### 필터·검색 상태 (IpAddressPage)

- `zoneFilter: string|null` → 변경 시 `subnetFilter` 초기화(FR-008). `subnetFilter: string|null` — 옵션은 페이지가 `SUBNET_FIXTURES.filter(zoneId)`로 계산해 주입, 구역 미선택 시 Select `isDisabled`
- `statusFilter: 'allocated'|'reserved'|null`, `searchColumn: 'ip'|'description'|null`(기본 **'ip'** — Figma 기본 표시값), `searchKeyword`
- `filteredIps` = 4조건 AND 사전 필터링(R-04). `searchApplied` = 조건 존재 여부. 새로고침 = 전부 초기화 + 툴바 재마운트

### Modal 상태 (IpAddressFormModal — 생성/편집 공용)

- `mode`, `zoneOptions`/`subnetOptionsByZone`(페이지 주입), `initialValue?`(edit 프리필: zoneId·subnetId·ip 4옥텟·description)
- 내부: `method: 'single'|'range'`(라디오, 기본 single — 전환만 동작 Q3), `zoneOption`, `subnetOption`(구역 변경 시 초기화), `octets: [string,string,string,string]`, `description`
- 필수: 구역·서브넷 선택 + **4옥텟 모두 비어 있지 않음**(FR-018). 옥텟 입력 제한: 숫자만·최대 3자리·3자리 시 다음 포커스(FR-016 — 검증의 전부)
- 확정 → onClose()만(Q1). 조건부 마운트 초기화

### 상세·행위 이력

- 라우트 `/network/ip-address/:ipId`(children 1건). 14필드 ContentCard+KeyValueTable(구역·서브넷 값은 Link, 상태 칩, 할당 자원 아이콘+ID 병기 "이름 (id)")
- 행위 이력 탭(단독): ActivityLogToolbar(검색 컬럼 옵션 사용자/작업/내용 중 **텍스트 대표 2종: 사용자·내용** + 검색창 + refresh, 작업 버튼 없음 — Figma) + ActivityLogTable 8컬럼(`h-[400px]` 고정 래퍼)
- 미존재 ipId → 안내 + 목록 링크

### 이관 (research R-01)

- subnet → ip-address: `IpAddressTable`→`SubnetIpAddressTable`, `IpAddressToolbar`→`SubnetIpAddressToolbar`, `IpAddressViewModel`·`IP_ADDRESS_FIXTURES`·`matchesIpAddressSearch`·`IpAddressSearchColumn` 이관(+확장), openstack.png→shared/assets
- 기존 수정: `SubnetDetailPage.tsx`(import 교체), `features/subnet`의 types/fixtures/subnetSearch에서 IP 관련 제거, 이관 원본 삭제. 완료 시 **서브넷 상세 회귀 확인 필수**

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Select의 `isDisabled` 사용 (MCP 미문서화 — constitution I 예외) | Figma가 종속 서브넷 필터·모달 서브넷 필드의 "구역 선택 전 비활성"(gray-10 배경+disabled 화살표)을 명시. `isDisabled`는 SelectProps 타입 계약(react-select Props 상속)에 포함된 공개 API로, 비활성 시각·조작 차단을 재현하는 유일한 수단 | (a) 빈 옵션 Select — 비활성 시각 없음, 클릭 시 빈 메뉴가 열려 Figma와 상이. (b) 비활성 Input으로 대체 — Select를 다른 컴포넌트로 재구현하는 것으로 원칙 I을 더 크게 위반. (c) 조건부 미렌더 — 레이아웃 붕괴. 렌더 대조(quickstart)로 Figma 비활성 시각과의 일치를 검증하고, 차이가 크면 보고한다 |

# Phase 2: API 연동 계획 (2026-09-10)

Phase 1 계획·결정은 위에 그대로 보존한다. 기준: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · [api-ui-differences.md](./api-ui-differences.md)(IP-ADDRESS-API-UI-DIFF-001~022) · spec Clarifications 2026-09-10(Q1~Q5) · research R-11~R-15.

## Summary (Phase 2)

IP 주소 목록(구역·서브넷·상태 서버 필터 + 서버 검색)·상세·예약 생성(단일·범위)·설명 편집·삭제(항목별 순차)를 `/network/ip-addresses*`로, 상세·하단 패널 행위 이력 탭을 `/network/ip-addresses/histories?subnetId=`(서브넷 단위)로 연동한다. 006 Phase 2가 007 feature 안에 만든 조회 계층(`ipAddressApi/Mapper/Queries`·`useSubnetIpsQuery`)을 확장하고, 구역·서브넷 옵션은 005 `useNetworkZonesQuery`·006 `useSubnetsQuery`를 페이지가 조합해 주입한다(feature 간 import 금지 유지). 023 공통 `apiClient`, 025 공통 Mutation 토스트를 재사용한다. UI 구조·컴포넌트·Phase 1 완료 이력(T001~T030)은 유지하고, fixture 3종(007 IP·이력, 005 구역, 006 서브넷)은 제거한다.

## Technical Context (Phase 2)

- **Dependencies**: @tanstack/react-query 5(기존), `src/shared/api`(023), `src/shared/notification/mutationToast.ts`(025), `src/shared/api/historyMapper.ts`(`HistoryResponse`·`formatHistoryDateTime`), 005 `useNetworkZonesQuery`, 006 `useSubnetsQuery`·`subnetKeys`. 신규 패키지 없음.
- **Storage**: 서버. QueryClient 캐시. Zustand 미사용(전역 공유 상태 없음).
- **Testing**: lint·build + quickstart §C(실서버 조회, `window.fetch` 대체로 변경·오류 경로, 실서버 변경은 승인된 테스트 서브넷의 예약 IP로만).
- **Constraints**: 스키마 required·nullable·enum·오류 응답 미기재 → 실측·description 기반 mapper 관용. `list_5`가 OpenStack 전체 동기화 → 자동 재조회 금지. 편집은 설명만. 일괄 삭제·IP 단위 이력 계약 없음. IPv4 입력만(IPv6 서버 지원 미확정). 인증정보 미기록. fixture fallback 금지. feature 간 import 금지. 삭제를 할당 해제·포트 삭제로 대체 금지.
- **Unknowns**: NEEDS CLARIFICATION 없음(Clarify 2026-09-10 Q1~Q5 완료). 백엔드 확인 항목은 api-ui-differences §E — 구현을 막지 않으며 서버 message 안내로 흡수된다. **조사 시점 백엔드 연결 거부로 IP endpoint 자체는 미실측** → 구현 착수 직전 `/v3/api-docs` 재조회·GET 실측(FR-033, quickstart C0)이 첫 태스크.

## Constitution Check (Phase 2)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 신규 UI는 Table `isLoading/isError`·Select `isLoading/isError/isDisabled`(006 검증)·편집 모달 잠금(`isDisabled`/`disabled` + 안내 텍스트)·범위 입력 = 기존 `IpOctetInput` 2개 + "~" 텍스트(직접 구현 추가 없음)·탭 안내문 1줄(텍스트). 새 직접 구현 없음 |
| II. Spec-Driven | PASS | endpoint·필드 전부 Swagger(+006 실측). 형식·중복·범위·삭제 정책은 추측하지 않고 서버 위임·미확정 기록(DIFF-014, §E) |
| III. Reuse | PASS | 023 client, 025 토스트, 006이 만든 007 조회 계층·`mapIpRows`·`IpStatusBadge unknown`, 005·006 옵션 훅, shared `historyMapper` 유틸, Phase 1 컴포넌트 전부 유지 |
| IV. Type Safety | PASS | DTO optional + `MappingError`, `IpSearchColumn`에 `'resource'` 추가, `IpAddressFormValue`에 `endOctets` 추가, 삭제 결과 `DeleteIpsResult` 명시 타입, status `'unknown'` 유지(할당됨/예약됨 위장 금지) |
| V. Minimal Scope | PASS | 페이지 2개 데이터 출처 교체, 컴포넌트 props 확장(툴바·모달·다이얼로그·패널·표), feature 안 api/hooks 확장 + mutations 1파일 신규, fixture 삭제(문서화된 결정), 006 `useSubnetsQuery`에 선택적 `enabled` 인자 1개(호출부 무변경). 006 서브넷 화면·005 구역 화면 코드 미변경(캐시 invalidate는 key 리터럴) |

**Post-Phase-1 재평가**: PASS 유지. Complexity Tracking은 Phase 1 `isDisabled` 예외의 사용처 확대만 갱신(아래).

## Project Structure (Phase 2 변경분)

```text
src/
├── pages/network/
│   ├── IpAddressPage.tsx                    # [수정] useIpsQuery(params)·옵션 훅 주입·mutation·로딩/오류·선택 규칙(Q2·Q3)·하단 패널 이력 탭 주입
│   └── IpAddressDetailPage.tsx              # [수정] useIpQuery 5상태, useIpHistoriesQuery(subnetId), 편집·삭제 연동, fixture 제거
└── features/
    ├── ip-address/
    │   ├── api/ipAddressApi.ts              # [확장] fetchIps(params)·fetchIp·reserveIp·updateIp·deleteIp·fetchIpHistories, DTO ReserveIpRequest·UpdateIpRequest
    │   ├── api/ipAddressMapper.ts           # [확장] mapIpRow(단건)·toReserveIpRequest(single|range)·mapIpHistories(HistoryResponse→ActivityLogViewModel)
    │   ├── api/ipAddressQueries.ts          # [확장] ipKeys.list(params)/detail/histories, IP_ID_PATTERN, classifyIpError, RELATED_CACHE_KEYS
    │   ├── hooks/useIpAddressQueries.ts     # [확장] useIpsQuery·useIpQuery·useIpHistoriesQuery (useSubnetIpsQuery 유지)
    │   ├── hooks/useIpAddressMutations.ts   # [신규] useReserveIp·useUpdateIp·useDeleteIps(순차·집계)
    │   ├── types/ipAddress.ts               # [수정] IpSearchColumn 'resource', IpAddressFormValue.endOctets, IpListParams, DeleteIpsResult
    │   ├── components/IpAddressToolbar.tsx  # [수정] 검색 옵션 3종, zones/subnets Loading·Error, isRefreshing, 전체 선택 범위 안내
    │   ├── components/IpAddressTable.tsx    # [수정] isLoading/isError/errorMessage, 마지막 페이지 보정, HeaderCheckbox 범위 검증
    │   ├── components/IpAddressFormModal.tsx# [수정] 범위 모드 끝 주소 입력, edit 잠금(라디오 비표시·구역/서브넷/IP 비활성+안내), isSubmitting·onSubmit, 서브넷 옵션 로딩/오류
    │   ├── components/IpAddressDeleteDialog.tsx # [수정] isPending·onConfirm·return false, 할당 행 경고, 비표시 선택 건수 안내, 실패 잔여 표시
    │   ├── components/IpAddressBottomPanel.tsx  # [수정] Tabs 제어 상태, renderHistoryTab slot(pages가 주입), IP 주소 탭 빈 상태 유지
    │   ├── components/ActivityLogTable.tsx  # [수정] isLoading/isError/errorMessage
    │   ├── components/ActivityLogToolbar.tsx# [수정] isRefreshing
    │   └── model/fixtures.ts                # [삭제] IP_ADDRESS_FIXTURES·ACTIVITY_LOG_FIXTURES
    ├── subnet/hooks/useSubnetQueries.ts     # [수정] useSubnetsQuery(zoneFilter, enabled = true) — 구역 미선택 시 호출 억제용(006 호출부 무변경)
    ├── network-zone/model/fixtures.ts       # [삭제] 마지막 소비자(007 페이지) 제거 — 005 DIFF-012 결정
    └── subnet/model/fixtures.ts             # [삭제] 마지막 소비자(007 페이지) 제거 — 006 DIFF-001 결정
```

**Structure Decision**: 도메인 소유 유지(IP=features/ip-address). 구역·서브넷 옵션과 서브넷 캐시 invalidate는 pages 조합·key 리터럴 상수로 처리해 feature import를 만들지 않는다. 하단 패널 행위 이력 탭은 `renderHistoryTab(ip, active)` slot을 두고 페이지가 `useIpHistoriesQuery`+`ActivityLogTable`을 주입한다(006 DIFF-018 `renderIpTab` 방식과 동형 — 활성 탭 조건을 페이지가 제어해 패널 렌더마다 조회가 걸리지 않게 한다).

## 설계 결정 요약 (Phase 2)

| 결정 | 근거 | 대안 |
|---|---|---|
| query key = `['ip-addresses','list', {zoneId?, subnetId?, status?, searchField?, keyword?}]` — **정렬·페이지는 key에 넣지 않음** | 서버가 받는 조건만 key에(006 DIFF-004 원칙). 정렬·페이지 서버 파라미터가 없어 넣으면 동일 응답이 조건별 중복 캐시되고 페이지마다 `list_5` 재호출 = OpenStack 재동기화 부작용. 사용자 지시 "정렬·페이지 조건 포함"은 서버 계약이 있을 때의 원칙으로 해석 — 계약 도입 시 추가(R-15) | 전 조건 key(중복 캐시·동기화 남발, 기각) |
| 서버/클라이언트 페이지네이션 중복 없음 | 서버는 전체 배열 → 클라이언트 페이지만. 검색은 서버가 전체 집합 대상이므로 "현재 페이지만 검색" 문제 없음 | — |
| 필터·검색은 서버 파라미터, 자동 재조회 전면 금지(`staleTime ∞`, focus/reconnect off) | description "조회 시 OpenStack 할당 IP를 동기화" | 클라이언트 필터(계약 무시, 기각) |
| 구역 옵션 = `GET /network/zones` 전체, 서브넷 옵션 = `GET /network/subnets?zoneId=` 전체 | 두 계약 모두 페이지 없음 → "첫 페이지만 전체처럼" 문제 없음(006 검증) | — |
| 늦은 응답 덮어쓰기 방지 = query key 분리 + AbortSignal | `useSubnetsQuery(zoneId)`는 구역별 key라 이전 구역 응답은 자기 key에만 저장되고 현재 구역 Select는 현재 key만 읽는다. key 전환 시 TanStack이 signal abort. 구역 변경 시 `subnetFilter/subnetOption`은 즉시 null(FR-008·015) | 요청 id 비교 수동 구현(불필요) |
| 선택 = 서버 id 문자열(`String(IpRow.id)`), `getRowId` 유지 | IP 문자열은 서브넷 간 중복 가능 | ip 문자열 key(기각) |
| 전체 선택 = 현재 페이지, 페이지 이동 유지, 필터·검색 변경 초기화 | Clarify Q2=A·Q3=B | — |
| 전체 선택 범위 안내 | 툴바 선택 건수 옆 "현재 페이지 N건 선택" 표기 + HeaderCheckbox 실제 범위 렌더 검증(문서 미기재, R-15a) | — |
| 상세 `useIpQuery`: `initialData` = list·bySubnet 캐시 `find`, `staleTime 0` | 단건 조회는 동기화 부작용 언급 없음, URL 직접 진입 지원 | — |
| status unknown 유지, 할당됨/예약됨 임의 매핑 금지 | 006 DIFF-015 구현 완료 | — |
| 단일/범위 요청 모델 분리: `toReserveIpRequest({kind:'single', ipStart} | {kind:'range', ipStart, ipEnd})` | 폼 상태(`method`·`octets`·`endOctets`) → 요청 DTO 변환을 mapper에 집약. 단일은 `ipEnd` 생략(잠정, §E) | 폼에서 직접 DTO 조립(기각) |
| 범위 입력 = `IpOctetInput` 2개 + "~", 8옥텟 존재 검증만 | Clarify Q5=A. 순서·상한·포함 여부 서버 판정. **프런트가 범위를 IP 배열로 전개하지 않는다**(요청은 시작·끝 2문자열) | 순서 검사(추측, 기각) |
| IPv4 4옥텟 입력 유지 | Figma 정의 + 서버 IPv6 지원 미확정(§E). 지원 확정 시 텍스트 입력 전환을 별도 DIFF로 처리 | 자유 텍스트(Figma 이탈, 기각) |
| 편집 = `{description}`만, 라디오 비표시·3필드 잠금 | `update_5` 계약. 부분 갱신 요청이라 전체 교체 유실 문제 없음 | — |
| 실패 시 입력 유지, 서버 message 토스트. 필드 오류 매핑은 오류 스키마 부재로 불가 → 형태 정의 시 연결 | 계약 없음 | — |
| 다중 삭제 = 항목별 `DELETE` **순차 1건씩(동시성 1)**, 자동 재시도 없음, 첫 실패에서 중단하지 않음, 결과 집계 | 일괄 계약 없음. 순차로 서버 부하·오류 폭주 방지. 실패 건은 다이얼로그에 남겨 수동 재시도 | 병렬 N건(부하·순서 불명, 기각) |
| 삭제 대상 표시 = 첫 IP + 건수 + "현재 페이지에 표시되지 않는 M건 포함"(M>0일 때) + 할당 행 포함 경고 | 페이지 이동 유지 선택은 화면에 없을 수 있음 | — |
| 삭제 후 정리 = 성공 건 선택 제거·`detail` 캐시 제거·목록 invalidate·마지막 페이지 보정·작업 대상 해제, 상세는 목록 이동 | 005/006 선례 | — |
| 행위 이력 = `histories?subnetId=` 서브넷 단위 + 안내문, IP별 추측 필터 없음 | Clarify Q4=A, IP 단위 계약 없음(§E) | 빈 상태(계약 있는 데이터 은닉, 기각) |
| 토스트: 예약 생성 1회·편집 1회·삭제 = 사용자 작업 1회(집계) | 025 MutationCache 단일 onSuccess/onError → 중복 없음. 취소(Abort)·401은 025가 생략. `reserve` 응답은 동기 완료(비동기 접수 아님) → "예약되었습니다" | 항목별 토스트 N개(기각) |
| 부분 성공 = `status:'issue'` "N건 중 M건 실패", 전부 성공만 positive | 025 `success` 함수형 | — |
| 저장 성공 후 재조회 실패는 목록 오류 표시가 담당(저장 실패로 표현 안 함) | 025 규칙(onSuccess 토스트가 invalidate보다 먼저) | — |
| 변경 후 invalidate 범위 = `ipKeys.all`(목록 전 조건·상세·bySubnet) + `['subnets']`(006 목록·상세·byZone `usedCount`) | 실제 영향받는 query만. 구역(`network-zones`)은 IP 변경에 영향 없음 → 제외 | 전체 캐시 초기화(금지) |
| DIFF 주석 `// IP-ADDRESS-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>` | 대응표와 동일 ID | — |

## Complexity Tracking (Phase 2 갱신)

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Select `isDisabled`(Phase 1 예외) 사용처 확대 — 종속 서브넷 2곳 + **편집 모달 잠금(구역·서브넷 Select)** + 옵션 조회 오류 시 | 서버가 편집을 설명만 허용(DIFF-011) → 읽기 전용 표현 필요. 006 `SubnetFormModal` 잠금과 동일 방식 | Select를 텍스트로 교체(모달 구조 이탈), 편집 허용 후 서버 거부(요청 스키마에 필드 없음) |

## Phase 0/1 산출물 (Phase 2)

- research.md R-11~R-15, data-model.md §Phase 2, contracts/api-contract.md, contracts/api-query-contract.md, quickstart.md §C, api-ui-differences.md(DIFF-001~022)
