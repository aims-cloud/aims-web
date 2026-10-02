# Contract: UI (라우트·화면 구성·탭 매핑·상태 전이)

**Spec**: FR-001~058 | **Plan**: D-1~D-10 | **Figma**: 섹션 606:179064, 스크린샷 `../figma-screens/`

## 1. 라우트

| 경로 | element | handle (`AppRouteHandle`) | 비고 |
|---|---|---|---|
| `/openstack/compute/virtual-server` | `OpenstackVirtualServerPage` | `breadcrumb: ['OPENSTACK','컴퓨트','가상서버']`, `title: '가상서버'` | `openstackPageElements`·`openstackPageHandles` 맵 경유(R-01). Figma breadcrumb "키페어"는 오류 추정으로 미반영 |
| `/openstack/compute/virtual-server/:serverId` | `OpenstackVirtualServerDetailPage` | `breadcrumb: ['OPENSTACK','컴퓨트','가상서버','상세']`, `title: '가상서버'` | `...openstackLeafRoutes` 뒤, `openstack/*` 앞에 선언. LNB 활성은 prefix 매칭으로 가상서버 리프 유지 |
| 그 외 Openstack 리프·`/openstack`·`/openstack/*` | `NotImplementedPage` | 없음 | 불변 |

CMP 라우트(`leafRoutes`·상세 라우트)는 수정하지 않는다(SC-007).

## 2. 목록 페이지 구성 (Figma 606:179133 / 608:181339)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  OpenstackServerToolbar   (key=toolbar-{refreshKey})
  <div class="grid h-[520px] shrink-0"> OpenstackServerTable (key=table-{refreshKey}) </div>
  selected === null ? <안내 min-h-[120px]> : OpenstackServerDetailPanel (key 없음 — 재마운트 금지, R-02)
</div>
```

### 2.1 툴바

| 위치 | 요소 | innogrid | 상태 | title |
|---|---|---|---|---|
| 좌 1 | 생성 | `Button color="primary"` | disabled | 후속 화면 미정의 |
| 좌 2 | 편집 | `Button color="secondary"` | disabled | 후속 화면 미정의 |
| 좌 3 | 삭제 | `Button color="secondary"` | disabled | 후속 화면 미정의 |
| 좌 4 | 액션 | `Button color="secondary" variant="iconNext"` | disabled | 후속 화면 미정의(메뉴 항목 미공개) |
| 구분선 | `div.h-7.w-px.bg-gray-75` | | | |
| 좌 5 | 검색창 | `SearchInput customSize={{width:240}} placeholder="검색어를 입력해주세요."` | enabled | Enter → `onSearch(keyword)` |
| 우 1 | 엑셀 | `IconButton icon="excel" tooltip="엑셀 내보내기"` | disabled | 후속 화면 미정의 |
| 우 2 | 새로고침 | `IconButton icon="refresh" tooltip="새로고침"` | enabled | `onRefresh` |

### 2.2 목록 표 컬럼 (`ColDef<OsServer>[]`)

| # | id | header | accessor | cell | enableSorting |
|---|---|---|---|---|---|
| 1 | deploymentZone | 배포영역 | key | 텍스트 | true |
| 2 | name | 가상서버명 | key | 텍스트 | true |
| 3 | alias | 별칭 | `textOrDash(alias)` | 텍스트 | true |
| 4 | ipAddress | IP주소 | key | 텍스트 | true |
| 5 | status | 상태 | key | `Badge color=serverStatusBadgeColor` 원문 | true (`meta.enableTooltip:false`) |
| 6 | powerState | 전원 상태 | key | `Badge color=powerStateBadgeColor` 원문 | true |
| 7 | locked | 잠금 | `locked ? 1 : 0` | `yesNo` | true |
| 8 | imageName | 이미지명 | key | 텍스트 | true |
| 9 | flavorName | 사양 | key | 텍스트 | true |
| 10 | availabilityZone | 가용 구역 | key | 텍스트 | true |
| 11 | createdAt | 생성 일시 | key | 텍스트 | true |
| 12 | monitoring | 모니터링 상세보기 | – | `<div data-skip-row-click><Button size="small" color="tertiary" disabled title=…>상세보기</Button></div>` | **false** |

Table props: `getRowId=row.id`, `rowSelection/setRowSelection`(단일, `useMultiSelect` 미지정), `sorting/setSorting`, `useClientPagination`, `pagination/setPagination`, `totalCount=filtered.length`, `emptyMessage = searchApplied ? '검색 결과가 없습니다.' : '데이터가 존재하지 않습니다.'`.

### 2.3 하단 패널 (`OpenstackServerDetailPanel`)

```text
<div class="relative">
  <Tabs labels={LIST_PANEL_TABS.map(label)} components={[...9개]} />   // 비제어, type 기본
  <div class="absolute right-0 top-0"><Button color="tertiary" onClick=navigate(detail)>상세 보기</Button></div>
</div>
```

각 탭 콘텐츠 컴포넌트는 `key={server.id}`로 렌더해 서버 변경 시 탭 내부 상태만 초기화한다.

## 3. 탭별 매핑 (Figma ↔ fixture ↔ 인터랙션)

| 탭 | Figma | 콘텐츠 | 툴바(좌→우) | 컬럼 (정렬) | 데이터 소스 | 인터랙션 범위 |
|---|---|---|---|---|---|---|
| 상세 | 608:181339 | `KeyValueTable items={buildDetailItems(server)} fullWidthLastRow` | 없음 | 26항목 2열 + 설명·태그 전체 폭 (data-model §2 순서) | `server` | 연결된 볼륨은 `text-status-positive underline` 스타일 span, 클릭 없음 |
| 볼륨 | 608:182667 | `OpenstackServerTabTable` | 추가(disabled)·연결 해제(disabled)·구분선·검색(볼륨명)·우측 새로고침 | 프로젝트명·볼륨명·설명·크기(`gb`)·상태(Badge)·가용 구역·부팅 가능(`yesNo`) 모두 정렬 | `listVolumes(id)` | 검색·정렬·페이징·탭 새로고침 |
| 파티션 | 608:185518 | 표 | 검색(마운트 포인트)·새로고침 | 마운트 포인트·디바이스·파일시스템·전체·사용량·사용가능(`gb`)·사용률(`percent`) | `listPartitions(id)` | 동일 |
| 로그 | 없음 | `EmptyTabContent message="로그 화면 정의가 확정되지 않아 이 단계에서는 제공하지 않습니다."` | 없음 | – | – | 없음 |
| 액션 로그 | 608:186793 | 표 | 검색(요청 ID)·새로고침 | 요청 ID·액션·시작 일시 | `listActionLogs(id)` | 동일 |
| 알람 | 608:189601 | 표 | 생성(disabled)·편집(disabled)·삭제(disabled)·구분선·검색(정책명)·새로고침 | 체크박스(`HeaderCheckbox`/`CellCheckbox`, 정렬 없음)·정책명·역할·배포영역·대상 자원 유형·기준·알람 레벨·알림 발송(`yesNo`)·생성자·생성 일시 | `listAlarmPolicies(id)` | 체크 선택은 가능, 연결 동작 없음(FR-043) |
| 가상서버 태그 | 608:190850 | 표 | 할당(disabled)·해제(disabled)·구분선·검색(태그 이름)·새로고침 | 태그 이름·설명 | `listTags(id)` | 동일 |
| 행위 이력 | 608:192088 | 표 | 검색(사용자)·새로고침 | 사용자·접속 IP·작업·내용·결과·설명·생성 일시·완료 일시·상세보기(비활성 버튼, 정렬 없음) | `listHistories(id)` | 동일 |
| 콘솔 | 608:194566 | `div.min-h-[450px].bg-gray-10` 중앙: 문구 "연결을 클릭하면 새 창에서 콘솔이 열립니다." + `Button color="secondary" disabled title="API 연동 단계에서 제공됩니다.">연결</Button>` + 동일 안내 텍스트 | 없음 | – | – | 없음(새 창·iframe 금지) |

### 3.1 탭 공용 컴포넌트

- `OpenstackServerTabToolbar { actions: {label, disabled, title}[]; searchPlaceholder; onSearch; onRefresh }` — Figma 탭 툴바 공통 구조(버튼들·구분선·검색창 240·우측 새로고침). 버튼이 없는 탭(파티션·액션 로그·행위 이력)은 `actions=[]`이고 구분선도 생략.
- `OpenstackServerTabTable<T> { columns; rows; getRowId; searchApplied; pageResetKey; emptyMessage; useMultiSelect?; rowSelection?; setRowSelection? }` — `grid h-[300px]` 래퍼, `useTableSort`·`useTablePagination({pageIndex:0,pageSize:10})`·`useClientPagination`, 내부 `useEffect(pageResetKey → pageIndex 0)`.
- 각 탭 컴포넌트는 `rows`를 props로 받고(repository 미참조) 로컬 `searchKeyword`·`pageResetKey`·`refreshKey`를 가진다. 탭 새로고침 = 로컬 `refreshKey` 증가(툴바·표 재마운트) + 검색어 초기화. 목록 선택 불변(FR-045).

## 4. 상세 페이지 구성 (Figma 608:195830)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  <div class="flex items-center gap-1.5"> 편집·삭제(secondary, disabled) · 액션(iconNext, disabled) </div>
  <ContentCard title="상세 정보"> <KeyValueTable items={buildDetailItems(server)} fullWidthLastRow /> </ContentCard>
  <Tabs labels={DETAIL_PAGE_TABS} components={[볼륨…콘솔 8개]} />   // "상세 보기" 버튼 없음
</div>
```

- `serverId` 미존재: `OpenstackServerUnavailable message="존재하지 않는 가상서버입니다."` + `Link to="/openstack/compute/virtual-server"`("목록으로 이동").
- 탭 콘텐츠는 목록 하단 패널과 **같은 탭 컴포넌트**를 재사용하며 `key={serverId}` 불필요(페이지 자체가 라우트 파라미터로 마운트).

## 5. 상태 전이

| 현재 | 이벤트 | 다음 | 부수 효과 |
|---|---|---|---|
| 선택 없음 | 행 클릭 | 선택 = 행 ID | 패널 마운트, 활성 탭 상세 |
| 선택 A, 탭 k | 다른 행 B 클릭 | 선택 = B, 탭 k 유지 | 탭 콘텐츠 `key` 변경 → 탭 표 검색어·정렬·페이지 초기화 |
| 선택 A | 같은 행 A 클릭 | 선택 A 유지 | 없음(`setRowSelectionKeepingCurrent`) |
| 선택 A | 검색 Enter | 선택 없음, 페이지 1 | 패널 언마운트(탭 인덱스 소실) |
| 선택 A | 목록 새로고침 | 선택 없음, 검색어 `''`, 정렬 없음, 페이지 1 | 툴바·표 재마운트 |
| 선택 A | 필터 결과에 A 없음(검색 후) | 선택 없음 | `useEffect` 정리 |
| 선택 A, 탭 볼륨 | 탭 새로고침 | 선택 A 유지, 볼륨 탭 검색어 `''`·정렬 없음·페이지 1 | 탭 로컬 재마운트 |
| 선택 A | "상세 보기" | 라우트 `/…/virtual-server/A` | 목록 상태는 페이지 언마운트로 소실(복귀 시 초기 상태, US7-3·US8-5) |
| 상세 페이지 | 뒤로 가기 / LNB 가상서버 | 목록 초기 상태 | |
| 임의 | 비활성 버튼 클릭 | 변화 없음 | 네트워크·모달·새 창 0 |

## 6. 표시 문구 고정값

| 용도 | 문구 |
|---|---|
| 선택 없음 안내 | 가상서버를 선택하면 상세 정보가 표시됩니다. |
| 목록 0건 | 데이터가 존재하지 않습니다. |
| 검색 0건(목록·탭 공통) | 검색 결과가 없습니다. |
| 탭 0건 | 표시할 데이터가 없습니다. (`EmptyTabContent` 기본 / Table `emptyMessage`) |
| 로그 탭 | 로그 화면 정의가 확정되지 않아 이 단계에서는 제공하지 않습니다. |
| 콘솔 안내 | 연결을 클릭하면 새 창에서 콘솔이 열립니다. / API 연동 단계에서 제공됩니다. |
| 비활성 버튼 title | 후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다. |
| 상세 미존재 | 존재하지 않는 가상서버입니다. / 목록으로 이동 |

## 7. 002 계약 문서 갱신 (FR-005)

`specs/002-layout-redesign/contracts/routes.md` 「2depth leaf」 표 1행 element를 "**구현 — specs/028** (`OpenstackVirtualServerPage`, handle 있음)"으로, 「Openstack 라우터 규칙」에 "리프 element·handle은 `openstackPageElements`·`openstackPageHandles`에서 조회하며 없으면 미구현 안내(028 R-01). CMP `pageElements`는 여전히 조회하지 않는다"를 추가. 상세 라우트 1행 추가. 코드 트리와 문서의 다른 불일치(사양·이미지·네트워크·스토리지 리프)는 이 feature에서 수정하지 않고 각주로 기록.
