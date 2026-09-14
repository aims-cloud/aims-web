# API ↔ UI 차이 대응표: 가상화 자산 (021-virtual-assets Phase 2)

**작성**: 2026-09-14 | **Figma**: 13:165788 (Phase 1 이후 **변경 없음** — node id·좌표·크기 전수 동일, R-5a)
**근거**: [contracts/api-contract.md](./contracts/api-contract.md)(Swagger 재조회 + 실측), 백엔드 개발자 안내, [spec.md](./spec.md) Phase 1 FR, 현재 구현(`src/features/virtual-assets/**`, `src/pages/asset/VirtualAssetPage.tsx`)

차이 ID 체계: 프로젝트 기존 관례(`<도메인>-API-UI-DIFF-<3자리>`)를 따라 **`VIRTUAL-ASSET-API-UI-DIFF-001`** 부터 부여한다. 구현 시 실제 처리 코드에 동일 ID를 주석으로 남긴다.

**Clarify 2026-09-14 반영**: 중점 6개 중 4개(분류=provider, 호스트 목록=전체 목록, 검색·정렬 서버 미지원, hostId·vmId 식별자)는 Swagger·개발자 안내로 직접 확정했고, 계약에 서술이 없는 3개를 질문으로 확정 — ① 펼침 재진입은 **캐시 재사용**(DIFF-008) ② 새로고침은 **모든 호스트 VM 캐시 폐기**(DIFF-014) ③ 검색 대상 **3종 유지, 값 없으면 0건**(DIFF-013).

원칙: 실제 계약은 Swagger, 현재 지원 범위는 백엔드 안내를 근거로 한다. **null 필드를 가짜 값으로 채우지 않는다.** API에 있다는 이유로 컬럼·화면을 추가하지 않는다. provider 분기는 가능하게 두되 OpenStack 외 기능은 미리 구현하지 않는다.

---

## A. 데이터 소스 · 식별자

| ID | Figma node / 기존 FR | API 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VIRTUAL-ASSET-API-UI-DIFF-001 | FR-020 repository 경계 + fixture, FR-021 결정적 fixture, FR-023 네트워크 호출 금지 | `GET /assets/virtual/hosts`, `GET /assets/virtual/hosts/{hostId}/vms` (api-contract §1) | 동기 fixture repository(`list`/`subscribe` + `useSyncExternalStore`) ↔ 비동기 실서버 2개 조회 | **확정**: `repository/`(interface·fixture) 삭제, TanStack Query 2개 쿼리로 전환. 공통 `apiClient.get`만 사용하고 feature 전용 fetch·axios를 만들지 않는다. **API 실패 시 fixture fallback 없음** | 목록이 로딩·오류 상태를 갖는다(기존에는 항상 즉시 렌더) | `api/virtualAssetApi.ts`·`virtualAssetMapper.ts`·`virtualAssetQueries.ts`(신규), `hooks/useVirtualAssetQueries.ts`(신규), `repository/*`(삭제), `pages/asset/VirtualAssetPage.tsx` |
| VIRTUAL-ASSET-API-UI-DIFF-002 | 기존 `VirtualizationAsset.id = 'vasset-01'`, `VirtualServer.id = 'vs-01-01'`(data-model §2·§3) | `HostSummary.hostId`(string, description "하이퍼바이저 hostname"), `HostVm.vmId`(UUID). 실측 hostId 7/7·vmId 71/71 유일 (api-contract §4) | 합성 id ↔ 서버 제공 식별자 | **확정**: 상위 행 key = `hostId`, 하위 행 key = `vmId`. 합성 id 제거. `hostId`는 하위 조회 path·query key·펼침 키를 겸한다. 전역 유일성은 계약에 없으므로 **동일 응답 내 행 키 용도로만** 쓰고 URL·영속 참조로 쓰지 않는다 | 표시 변화 없음(두 id 모두 비표시) | `types/virtualAsset.ts`, `api/virtualAssetMapper.ts`, `components/VirtualAssetTable.tsx getRowId`, `VirtualServerSubTable.tsx getRowId` |
| VIRTUAL-ASSET-API-UI-DIFF-016 | — (신규 판정) | 실측: `hostId`에 `/` 포함 시 **400 Tomcat HTML**(envelope 아님), 공백 포함은 200 + 빈 배열 (api-contract §6) | path segment 인코딩 규칙이 계약에 없음 | **확정**: 호출 시 `encodeURIComponent(hostId)`. `/`가 포함된 hostId는 현재 provider(OpenStack hostname)에서 발생하지 않으며, 발생 시 조회 오류로 표시하고 별도 우회를 구현하지 않는다(서버 제약) | 해당 케이스에서 펼침 영역에 오류 문구 | `api/virtualAssetApi.ts` |

## B. 필드 매핑 · 표시

| ID | Figma node / 기존 FR | API 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VIRTUAL-ASSET-API-UI-DIFF-003 | 툴바 분류 Select 13:165800(placeholder "선택해주세요."), FR-003 "fixture에 존재하는 분류", 기존 `category: 'server' \| 'desktop'`(서버 가상화/데스크톱 가상화) | `HostSummary.provider`(실측 `openstack` 1종). **서버·데스크톱 가상화에 해당하는 필드는 계약에 없음** | 분류의 의미가 UI 창작 값 ↔ 계약상 유일한 분류 축은 `provider` | **확정: 분류 Select = `provider`**. 근거 ① 계약에 다른 분류 필드가 없다 ② 백엔드 안내가 "향후 provider가 추가될 수 있다"고 확장 축을 provider로 지목한다 ③ `deployZone`은 이미 배포영역 컬럼이라 Select로 중복 제공할 이유가 없다. 옵션은 **응답에서 도출**(`전체` + 등장 순서 provider 고유값) — 임의 분류 체계를 만들지 않는다. 라벨은 코드→표시명 매핑(`openstack` → `OpenStack`), 미지 provider는 원값 그대로 표시 | 현재는 옵션이 `전체`·`OpenStack` 2개. 기존 "서버 가상화/데스크톱 가상화" 옵션 소멸 | `types/virtualAsset.ts`, `model/virtualAssetFilters.ts`(`CategoryFilter`→`ProviderFilter`, `providerOptions`), `components/VirtualAssetToolbar.tsx` |
| VIRTUAL-ASSET-API-UI-DIFF-004 | 배포영역 컬럼(13:165810), 기존 필드 `deploymentDomain` | `HostSummary.deployZone`(실측 `rnd openstack`) | 필드명 불일치, Figma 더미값은 `vCenter` | **확정**: `deployZone` → 화면 "배포영역". 도메인 모델 필드명을 `deployZone`으로 통일(매퍼 1:1). Figma 더미 `vCenter`는 디자인 샘플이며 값 집합을 고정하지 않는다 | 표시 문자열이 실데이터(`rnd openstack`)로 바뀐다 | `types/virtualAsset.ts`, `api/virtualAssetMapper.ts`, `model/virtualAssetColumns.tsx` |
| VIRTUAL-ASSET-API-UI-DIFF-005 | 별칭·시리얼 넘버·데이터스토어 수 컬럼(13:165812·165813·165815), 하위 별칭·클러스터·데이터스토어 컬럼(13:165853·165856·165857) | 실측 OpenStack: 호스트 `alias`·`serialNumber`·`datastoreCount` **전건 null**, VM `alias`·`cluster`·`datastores` **전건 null** (api-contract §2·§3). 백엔드 안내 "미지원 null 필드는 `-`로 표시" | 디자인에는 값이 있으나 현재 provider에서는 값이 없음 | **확정**: 컬럼은 Figma대로 **유지**하고 값이 없으면 `-` 표시. 가짜 값·placeholder 데이터 생성 금지, 컬럼 숨김·삭제도 하지 않는다(provider가 늘면 채워질 필드) | OpenStack에서는 6개 셀이 `-`로 보인다 | `model/virtualAssetColumns.tsx`, `api/virtualAssetMapper.ts` |
| VIRTUAL-ASSET-API-UI-DIFF-006 | vCore 컬럼(13:165816), 기존 필드 `vCore` | `HostSummary.vcore`(**소문자 c**, int32) | 서버 키와 UI 필드명 표기 차이 | **확정**: 매퍼에서 `vcore` → `vCore`로 변환(헤더 표기 "vCore" 유지). DTO 타입은 서버 키를 그대로 선언해 오타 매핑을 막는다 | 없음 | `api/virtualAssetApi.ts`(DTO), `api/virtualAssetMapper.ts` |
| VIRTUAL-ASSET-API-UI-DIFF-007 | Figma 상위 표 8컬럼(메모리 컬럼 **없음**) | `HostSummary.memoryTotalMb`·`memoryUsedMb`·`memoryFreeMb` 전건 값 존재 | 응답에는 있으나 디자인에 없는 필드 | **확정**: 메모리 3필드는 **매핑하지 않는다**(도메인 타입에도 넣지 않음). "API에 있다는 이유로 컬럼·상세 화면을 추가하지 않는다"는 지시를 따른다. 디자인에 추가되면 그때 반영 | 없음 | `api/virtualAssetApi.ts`(DTO에만 선언·미사용 주석) |
| VIRTUAL-ASSET-API-UI-DIFF-011 | 시스템 상태 칩 "Active"(13:165862), FR-017a, 기존 `VirtualServerSystemStatus = 'active' \| 'inactive' \| 'error'` | `HostVm.status` = **OpenStack Nova 원값**(실측 `ACTIVE`·`PAUSED`·`SHUTOFF`). Swagger에 enum 정의 없음 | UI 3종 소문자 열거 ↔ 서버 원값(열거 미고정) | **확정**: 원값을 보존(`statusRaw`)하고 표시용으로만 매핑한다. `ACTIVE`→녹색(`important`), `SHUTOFF`·`PAUSED`·`SUSPENDED`·`SHELVED*`→회색(`neutral`), `ERROR`→빨강(`error`), `BUILD`·`REBOOT`·`MIGRATING`·`RESIZE*`→파랑(`normal`). **매핑에 없는 값은 원값을 그대로 라벨로 표시하고 중립 색**을 쓴다 — 임의로 Active/정상으로 바꾸지 않는다. 라벨은 서버 원값 표기를 유지한다(Figma "Active"와 형태 일치) | 상태 칩 문구가 `ACTIVE`·`PAUSED`·`SHUTOFF` 등 원값이 된다 | `types/virtualAsset.ts`, `model/virtualAssetColumns.tsx`(상태 매핑표) |

## C. 계층 · 펼침

| ID | Figma node / 기존 FR | API 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VIRTUAL-ASSET-API-UI-DIFF-008 | FR-015 펼침(13:165849), 기존 `VirtualizationAsset.virtualServers: VirtualServer[]`(목록에 동봉) | 하위 VM은 **별도 endpoint**(`/hosts/{hostId}/vms`). 호스트 목록 응답에 VM 배열이 없다 | 상위 응답 동봉 ↔ 별도 조회 | **확정**: 상위 모델에서 `virtualServers` 제거. 펼침 시 해당 hostId의 VM을 **1회 조회**하고 TanStack Query 캐시에 보관한다. **같은 호스트를 접었다 다시 펼쳐도 재요청하지 않는다**(Clarify 2026-09-14 — 캐시 재사용). 시간 기반 만료(staleTime 경과 자동 재조회)·자동 polling·focus 재조회 모두 없음. 캐시 폐기는 새로고침에서만 일어난다(DIFF-014) | 펼침 직후 짧은 로딩 상태가 생긴다 | `hooks/useVirtualAssetQueries.ts`(`useHostVmsQuery(hostId, enabled)`), `components/VirtualAssetTable.tsx`, `VirtualServerSubTable.tsx` |
| VIRTUAL-ASSET-API-UI-DIFF-009 | FR-022 "표시되는 가상서버 수 = 하위 목록 길이", SC-004 | `HostSummary.vmCount`(호스트 API 제공). 실측 7호스트 전부 하위 목록 길이와 일치 | 두 값이 서로 다른 시점의 서버 상태일 수 있음 | **확정**: 가상서버 수 컬럼은 **`vmCount`를 그대로 표시**한다. 하위 목록 길이로 덮어쓰지 않고, 불일치해도 보정·경고하지 않는다(서버가 권위). FR-022/SC-004는 "항상 일치"에서 "vmCount 표시"로 개정 | 펼친 행 수와 vmCount가 다를 수 있다(정상) | `model/virtualAssetColumns.tsx`, `spec.md` FR-022 |
| VIRTUAL-ASSET-API-UI-DIFF-010 | FR-014 "가상서버가 1개 이상인 행에만 확장 버튼" (`virtualServers.length > 0`) | 실측: `vmCount=0`인 호스트(`rnd-all01`)도 하위 조회가 **200 + 빈 배열**(오류 아님) | 하위 목록을 미리 알 수 없음 + 0건도 조회 가능 | **확정**: **모든 호스트 행을 확장 가능**하게 한다(`getRowCanExpand` 항상 true). `vmCount=0`이라는 이유로 조회를 영구 차단하지 않는다. 조회 결과가 0건이면 펼침 영역에 "가상서버가 없습니다." 표시 | 이전에 chevron이 없던 행에도 chevron이 생긴다 | `components/VirtualAssetTable.tsx`, `spec.md` FR-014 |
| VIRTUAL-ASSET-API-UI-DIFF-017 | — (신규 판정) | 실측: 존재하지 않는 `hostId` → **200 + 빈 배열**(404 아님) (api-contract §6) | 호스트 없음 ↔ VM 0건을 구분할 수 없음 | **확정**: 빈 배열은 "가상서버가 없습니다."로만 표시하고 "존재하지 않는 호스트" 문구를 만들지 않는다(계약상 구분 불가 — 추측 금지) | 빈 상태 문구 1종 | `components/VirtualServerSubTable.tsx` |

## D. 조회 조건 · 상태

| ID | Figma node / 기존 FR | API 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VIRTUAL-ASSET-API-UI-DIFF-012 | FR-006 정렬, FR-007 페이지네이션, FR-009~FR-011 필터·검색, 페이저 13:165955 | 두 endpoint 모두 **query parameter 없음**, 응답은 평탄 배열(Page 아님) (api-contract §5) | 서버 조건 파라미터 부재 | **확정**: 검색·분류 필터·정렬·페이지네이션을 **전부 클라이언트 유지**(기존 동작 보존). 전체 건수는 필터 결과 길이에서 계산한다. 서버/클라이언트 페이지네이션을 중복 적용하지 않는다. 호스트 수가 늘어 서버 페이지가 생기면 api-contract §5·이 항목을 먼저 갱신한다 | 없음(현행 유지) | `model/virtualAssetFilters.ts`, `components/VirtualAssetTable.tsx` |
| VIRTUAL-ASSET-API-UI-DIFF-013 | FR-004 검색 대상 = 호스트명·별칭·시리얼 넘버(13:165803) | OpenStack에서 `alias`·`serialNumber`가 전건 null (api-contract §2) | 검색 대상 3종 중 2종이 현재 provider에서 항상 값 없음 | **확정**: 옵션 3종을 **그대로 유지**한다(Figma·FR-004). 값이 없는 필드로 검색하면 결과 0건이며 "검색 결과가 없습니다."로 표시된다 — 가짜 매칭·자동 필드 전환을 하지 않는다. 매칭은 `null`을 빈 문자열로 보지 않고 **미매칭**으로 처리한다. 응답 데이터에 값이 하나도 없더라도 옵션을 숨기거나 비활성화하지 않는다(Clarify 2026-09-14 — 화면 구성은 provider와 무관하게 고정) | 현재 데이터에서 별칭·시리얼 검색은 항상 0건 | `model/virtualAssetFilters.ts` |
| VIRTUAL-ASSET-API-UI-DIFF-014 | FR-019 새로고침 = repository 재읽기 + 상태 초기화 | 실서버 재조회 필요, 자동 polling 금지(사용자 지시) | 동기 재읽기 ↔ 비동기 재조회 | **확정**: 새로고침 = 조회 조건(분류·검색 대상·검색어·정렬·페이지·펼침) 초기화 + **호스트 목록 `refetch()`** + **모든 호스트의 VM 캐시 폐기**(열려 있던 호스트만이 아니라 전체 — Clarify 2026-09-14). 새로고침 이후 첫 펼침은 반드시 서버 조회다. `refetchOnWindowFocus`·`refetchOnReconnect`·`refetchInterval` 모두 사용하지 않는다(017·007 선례) | 새로고침 중 조회 상태 표시 | `pages/asset/VirtualAssetPage.tsx`, `hooks/useVirtualAssetQueries.ts` |
| VIRTUAL-ASSET-API-UI-DIFF-015 | FR-013 빈 상태 2종(검색 결과 없음 / 등록 데이터 없음) | 403 빈 body(인증), 400 HTML, 5xx·네트워크 (api-contract §6) | fixture에는 없던 로딩·오류 상태 | **확정**: 상위 표는 `isLoading`·`isError`+`errorMessage`로 구분 표시하고 **오류 시 이전 행을 그대로 두지 않는다**(빈 목록으로 위장 금지). 하위는 펼침 패널 안에서 로딩·오류·재시도를 표시한다. 403 빈 body는 공통 client의 인증 처리(갱신 후 GET 1회 재시도)에 맡기고 화면에서 별도 분기를 만들지 않는다 | 빈 상태 문구 2종 + 로딩·오류 상태 추가 | `components/VirtualAssetTable.tsx`, `VirtualServerSubTable.tsx`, `api/virtualAssetQueries.ts` |

## E. 재사용 · 확장

| ID | Figma node / 기존 FR | API 근거 | 차이 | 결정 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| VIRTUAL-ASSET-API-UI-DIFF-018 | 백엔드 안내 "향후 provider 추가 가능, 현재 openstack만" | `HostSummary.provider`, provider별 null 필드 차이 | 단일 provider 전제 코드 ↔ 다중 provider 가능성 | **확정**: provider를 도메인 모델에 보존하고 표시 규칙(라벨·상태 매핑·null 처리)을 provider와 무관한 **값 기반**으로 작성해 분기 지점만 남긴다. **AWS/Azure/GCP·vCenter 전용 기능은 구현하지 않는다**(추측 금지) | 없음 | `types/virtualAsset.ts`, `model/virtualAssetFilters.ts`, `model/virtualAssetColumns.tsx` |
| VIRTUAL-ASSET-API-UI-DIFF-019 | 프로젝트 API·상태 관리 규칙 | `src/shared/api`(`apiClient`·`ApiError`·Bearer 주입·세션 폐기·GET 재시도), TanStack Query | 기존 화면에는 API 계층이 없었음 | **확정**: 공통 client·인증만 사용한다(feature 전용 토큰·헤더·base URL 금지). 조회는 TanStack Query, 변경 mutation은 없음(조회 전용 API). 서버 데이터를 Query 캐시 밖 별도 snapshot(useSyncExternalStore·Zustand)에 복제하지 않는다. 조회 전용이라 025 공통 Mutation 토스트는 **사용 대상 없음** | 없음 | `api/virtualAssetApi.ts`, `hooks/useVirtualAssetQueries.ts` |

---

## 확인 필요 (계약상 불명확 — 임의 확정하지 않음)

| ID | 내용 | 현재 처리 |
|----|------|-----------|
| Q-1 | 분류 Select의 업무적 의미가 `provider`가 맞는지(디자인 의도 확인) | DIFF-003으로 provider 확정 후 진행. 디자인 확인 시 라벨·옵션만 조정하면 되는 범위 |
| Q-2 | `status` 전체 가능값(Nova 상태군 범위) | DIFF-011 — 미지 값은 원값 + 중립 색. 열거 고정하지 않음 |
| Q-3 | `hostId` 전역 유일성 보장 범위 | DIFF-002 — 응답 내 행 키로만 사용 |
| Q-4 | 호스트 수 증가 시 서버 페이지네이션 도입 여부 | DIFF-012 — 현재 클라이언트 처리, 계약 변경 시 재검토 |

## Clarify 2026-09-14 확정 (질문 3건)

| 질문 | 답 | 반영 위치 |
|---|---|---|
| 펼침 재진입 시 재조회 여부 | 캐시 재사용, 새로고침에서만 갱신 | DIFF-008, spec FR-026 |
| 새로고침 시 VM 캐시 폐기 범위 | 모든 호스트 | DIFF-014, spec FR-019 |
| 값이 없는 검색 대상(별칭·시리얼) 처리 | 옵션 3종 유지, 0건 표시 | DIFF-013, spec FR-004 |

## 반영 상태

- 이 문서는 **조사·명세 갱신 단계** 산출물이다. 코드 주석(`VIRTUAL-ASSET-API-UI-DIFF-***`)은 구현 단계에서 "관련 코드 위치" 열의 파일에 남긴다.
- Phase 1 결정(D-1~D-12, research §R-4)은 UI 동작 기준으로 유지되며, 위 표에서 개정된 항목만 덮어쓴다.

**구현 반영 확인(2026-09-14, /speckit-implement)**: `grep -rn "VIRTUAL-ASSET-API-UI-DIFF" src` 결과 DIFF-001~019 전부 코드 주석 존재(19/19). 구현 파일: `types/virtualAsset.ts` · `api/virtualAssetApi.ts` · `api/virtualAssetMapper.ts` · `api/virtualAssetQueries.ts` · `hooks/useVirtualAssetQueries.ts` · `model/virtualAssetPresentation.ts` · `model/virtualAssetFilters.ts` · `model/virtualAssetColumns.tsx` · `components/VirtualAssetTable.tsx` · `VirtualServerSubTable.tsx` · `VirtualAssetToolbar.tsx` · `pages/asset/VirtualAssetPage.tsx`. 구현 중 추가 판정: 펼침 패널의 로딩·0건은 중첩 Table 내장 상태가 잘려 보여 **문구로 표시**(DIFF-015·017 처리 방식 보강, 시각 계약 변경 없음). 미확정 유지: Q-1(분류 디자인 의도) · Q-2(status 확대값) · Q-3(hostId 전역 유일성) · Q-4(서버 페이지네이션).
