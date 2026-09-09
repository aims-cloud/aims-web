# Research: 가상서버 그룹 UI

**Feature**: 022-virtual-server-group | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

검증 출처: Figma `get_design_context`/`get_metadata`/screenshot(7 노드), innogrid-ui MCP 스냅샷(2026-08-27, 46종) + 설치본 `node_modules/@innogrid/ui` 0.0.54 `dist/**/*.d.ts`, 저장소 코드 조사(라우터·price-policy·physical-assets·network-topology·shared).

## R-1. Figma 판독 근거

| 노드 | 확인 방법 | 구현에 영향을 주는 판독 |
|------|----------|------------------------|
| 1:33413 목록 | screenshot + metadata(전체 코드는 컨텍스트 초과) + 1:41376 하단 패널 design_context | 툴바 버튼 4개(primary 생성 51px·secondary 편집·삭제·"동작" 80px) + 세로 1px 구분선 + 검색창 240px + 우측 refresh 32px. 표 7컬럼 균등 232px, 헤더 정렬 아이콘 전부. 선택 행 배경 하이라이트. 페이징: 크기 Select 80px·"전체 N"·페이지 입력 48px·"/ N"·prev·next. 하단 패널: 상단 여백 24, 탭 3개(`탭_small`), 우측 `tertiary button` "상세 보기" 77px, 그 아래 `테이블_좌우` 3행(라벨 160px, 값 flex) = 기존 `KeyValueTable`과 동일 구조 |
| 1:38091 생성 모달 | design_context | 모달 폭 480, 제목 20px Bold, 필드 간격 20, 라벨-컨트롤 간격 10, 필수 표시 빨간 `*`, 배포영역 Select 32px, 그룹명 Input 32px, 사용 여부 `Switch`(42x26, 기본 off), 설명 Textarea 80px, 푸터 취소(secondary)·생성(primary, disabled 색 `#D4E8FF`) |
| 1:51354 상세 | screenshot | 툴바 편집·삭제(secondary)·"액션"(드롭다운 버튼). "상세 정보" 카드(`ContentCard` + `KeyValueTable` 구조). 탭 가상서버·행위 이력. 가상서버 탭: 추가(secondary)·삭제(disabled)·구분선·검색창·우측 아이콘 2개(표 아이콘·refresh). 표: 체크박스 컬럼 + Host·가상서버명·IP·연결 (IP:PORT)·상태(Badge 녹색 "Powered On")·생성 일시. 페이징 |
| 10:116771 선택 모달 | design_context | 모달 폭 1280, 제목 "가상서버 그룹 생성"(오기 추정 → 임시 "가상서버 추가"), 검색창 260px, 우측 "선택한 항목만 보기" 텍스트(gray-300) + `Switch`(on) + 구분선 + refresh. 표: 체크박스 45px + 배포영역·가상서버명·IP·상태 균등. 표 본문 고정 420px, empty "데이터가 존재하지 않습니다." 아이콘+텍스트. 페이징. 푸터 취소·저장(disabled) |
| 15:183542 맵 | screenshot + 15:183765 툴바 + 15:183951 노드 design_context | 툴바 우측 정렬: "요소간 연결" 텍스트(gray-300) + Switch + 세로 구분선 + 취소(secondary 32px)·저장(primary 32px). 캔버스: 흰 배경 1px 테두리 카드 1624x838. 노드 = 40px 원(white bg, gray-600 1px border) + 20px 아이콘 + 아래 4px 간격 13px gray-600 라벨(줄바꿈). 간선 = 1px gray 선 + 끝 화살표 + `IP:PORT` 라벨(직선 각도로 회전, 13px). 반대 방향 간선은 위·아래로 평행 오프셋 |
| 15:183754 컨텍스트 메뉴 | design_context(15:183967) | `드롭다운 메뉴 리스트`: white bg, gray-600 1px border, radius 4, padding 6, 항목 36px·padding 14, 13px Medium. 간선 메뉴 "연결 정보 수정"(gray-600) + "간선 삭제"(negative `#DC4646`). 노드 메뉴 "가상서버 노드 수정" 1개. = innogrid `DropdownMenu` 항목 `color:'negative'`와 동일 스타일 |
| 15:183364 연결 정보 모달 | design_context(55KB, 텍스트 추출) + screenshot | 모달 폭 720. 섹션 제목 "• Edge 정보" / "• 가상서버 간 연결 정보". 필드 5개(선 색상 swatch 80x32, 선 두께 NumberField 120px, 선 종류·형태·화살표 방향 Select 304px). 색상 팝오버: 색 그리드(3행), 현재색 swatch, `#` + hex Input, `R`/`G`/`B` Input. 연결 행: "출발지 {name}" / "도착지 {name}" 라벨, 행 = Select 200 + NumberField 100 + Select 200 + NumberField 100 + plus(32) 아이콘 버튼; 두 번째 행은 minus. 푸터 취소·저장(primary, 활성 상태로 그려짐) |

**Figma-spec 충돌 기록**
- 선택 모달 제목이 "가상서버 그룹 생성" → 스펙 Q4(확인 필요)대로 임시 "가상서버 추가". 상수 1곳.
- 연결 정보 모달의 저장 버튼이 활성으로 그려졌지만 필드는 모두 placeholder 상태 → 스펙 FR-053(검증 미통과 시 비활성)을 우선한다.
- 목록 "네트워크 맵" 헤더에 정렬 아이콘이 있으나 스펙 FR-012에 따라 `enableSorting:false`.

## R-2. innogrid-ui 컴포넌트 매핑 (검증 완료)

| UI 요소 | 컴포넌트(검증) | 핵심 props | 비고 |
|--------|---------------|-----------|------|
| 생성·편집·삭제·취소·저장·상세 보기·추가 | `Button` | `color: primary/secondary/tertiary/negative`, `size` | 상세 보기 = `tertiary` |
| "동작"/"액션" 드롭다운 버튼 | `Button color="secondary" variant="iconNext"` **disabled** | | Clarification Q3: 항목 없음·비활성. `DropdownMenu`는 항목이 있어야 의미가 있어 미사용 |
| 새로고침, plus/minus | `IconButton icon="refresh" / "plus" / "minus"` | `tooltip` | 상세 표 우측 "표 아이콘"은 `IconButton icon="list"`로 비활성 배치(기능 미정) |
| 검색창 | `SearchInput` + `useSearchInputState` | `onSearch`(Enter 확정) | 목록·상세 표·선택 모달 3곳 |
| 목록 표 | `Table` + `useTableSort` + `useTablePagination` + `useTableSelection` | `useClientPagination`, `getRowId`, `rowSelection`(단일: `useMultiSelect` 미지정), `onClickRow` 미사용(rowSelection 토글로 선택), `emptyMessage` | "보기" 버튼은 `<div data-skip-row-click="">`로 감싼다(billing-charge 선례) |
| 상세 가상서버 표 / 선택 모달 표 | `Table useMultiSelect` + `HeaderCheckbox`/`CellCheckbox` 컬럼(size 45) | | RecipientSelector 선례 |
| 탭 | `Tabs labels components` | `value/onValueChange` | 우측 슬롯 없음 → 절대 배치 `Button`(PricePolicyBottomPanel 선례) |
| 모달(그룹 폼·선택·연결 정보) | `Modal` | `isOpen title size={{width}} onRequestClose action buttonTitle buttonDisabled subButton` | 푸터는 prop 전용 |
| 삭제·해제·폐기 확인 | `AlertDialog` | `type="error" confirmButtonText cancelButtonText onClickConfirm onClickClose` | 정보 안내(노드 수정 미제공)는 `type="info"` confirm-only |
| 배포영역·선 종류·형태·화살표·IP Select | `Select` | `options value onChange placeholder isDisabled customSize` | `isError`는 조회 실패 전용(memory) → 검증 오류는 `variant="err"`+`errMessage` |
| 그룹명 / hex 입력 | `Input` | `variant errMessage customSize` | |
| 설명 | `Textarea value(필수) customSize={{width:'100%',height:80}}` | | |
| 사용 여부, 선택한 항목만 보기, 요소간 연결 | `Switch checked onCheckedChange` | | 라벨은 `<label>` 래핑. `Toggle` export 없음 |
| 선 두께, 포트, R/G/B | `NumberField id value onChange(id,value) min max` | | placeholder 없음 → 미입력은 `0`으로 표현(Figma placeholder "0"과 일치), 검증에서 `< 1`(포트) / `< 0..255`(RGB) 오류 |
| 사용 여부 Badge, 상태 Badge | `Badge color` | | 사용/Powered On = `important`(녹색, memory), 미사용/Powered Off = `neutral` |
| 컨텍스트 메뉴 | `DropdownMenu open onOpenChange modal={false} menus side align` | 항목 `color:'negative'` | 트리거 자식 필수 → 우클릭 좌표에 절대 배치한 0x0 트리거 요소를 두고 `open` 제어(FilterDropdown 제어 모드 선례) |
| 상세 정보 카드 | `shared/ContentCard` + `shared/KeyValueTable` | | Figma 테이블_좌우와 동일 |
| 행위 이력 탭 | `shared/EmptyTabContent` | | Q3 |

**NOT PROVIDED 확인 후 직접 구현(헌장 I 예외, 보고 필수)**
1. **색상 선택 팝오버**: innogrid-ui에 ColorPicker·범용 Popover(설치본 `Popover`는 `iconPath` 필수 정보 팝오버, MCP 미문서) 없음. → Tailwind 패널: swatch 버튼 → 절대 배치 패널(고정 팔레트 그리드 + hex `Input` + R/G/B `NumberField`). 외부 클릭 닫기. 네이티브 `<input type="color">`는 Figma와 불일치하여 기각.
2. **네트워크 맵 캔버스**: 그래프 컴포넌트 없음(004 research §3.1 재확인). → `TopologyGraph` 방식(SVG 간선 레이어 + 절대 배치 HTML 노드) 승계한 신규 편집 가능 컴포넌트.
3. **세로 구분선 1px div**: `Divider` 없음(020·021 선례).
4. **정의 리스트·카드**: 기존 shared 구현 재사용(신규 아님).

## R-3. 기존 코드 재사용 판단

| 결정 | 근거 |
|------|------|
| D-1 라우트 3개: `/topology/virtual-server-group`(pageElements/pageHandles 추가), `topology/virtual-server-group/:groupId`, `topology/virtual-server-group/:groupId/network-map`(수동 children + `satisfies AppRouteHandle`) | `router.tsx` 선례(`network/subnet/:subnetId`). menuTree는 이미 leaf 보유 → 무수정. LNB 활성은 `useMenuActivation`의 prefix 매칭으로 자동 유지 |
| D-2 데이터 접근: `useSyncExternalStore(repo.subscribe, repo.getSnapshot)`; TanStack Query 미사용 | 저장소 전체에 useQuery 0건. 스냅샷 객체를 불변 교체해 참조 비교 성립 |
| D-3 repository 주입: 각 page 파일 상단 `const virtualServerGroupRepository: VirtualServerGroupRepository = fixtureVirtualServerGroupRepository` | price-policy·physical-assets 선례. 모듈 싱글턴이므로 3개 페이지가 같은 인스턴스를 본다 |
| D-4 fixture 위치 `repository/fixtureVirtualServerGroupRepository.ts` | physical-assets·price-policy 선례(`mocks/`가 아닌 `repository/`) |
| D-5 목록 페이지 골격 = `PricePolicyPage` 복제 (rowSelection 단일 선택, `setRowSelectionKeepingCurrent`, `pageResetKey`/`refreshKey`, useMemo 필터, 하단 패널 조건 렌더) | 기능 형태가 동일(목록+하단 탭+상세 이동+폼 모달+삭제 다이얼로그) |
| D-6 상세 페이지 골격 = `NetworkZoneDetailPage`/`SubnetDetailPage` (useParams → 미존재 시 안내+`Link` 목록 이동, `ContentCard`+`KeyValueTable`, `Tabs`) | 동일 패턴 |
| D-7 폼 모달 = `SubnetFormModal` 패턴 (로컬 `FieldLabel`, `flex-col gap-5`/`gap-2.5`, 조건부 마운트로 상태 폐기) | `Label` export는 MCP 미문서 → 미사용 |
| D-8 노드 아이콘 = `features/network-topology/assets/node-server.svg` **바이트 동일** 확인(Figma asset 4a49632d 다운로드 대조) | cross-feature import 금지 관례 → 파일을 `features/virtual-server-group/assets/node-server.svg`로 복사(동일 바이트) |
| D-9 검색 predicate `model/virtualServerGroupSearch.ts` (trim·빈 값 true·lowercase includes) | `matchesPricePolicySearch` 선례 |
| D-10 날짜 포맷 `model/virtualServerGroupPresentation.ts`의 `formatDateTime` | shared 유틸 없음, feature별 중복이 관례 |
| D-11 미저장 이탈 가드 `useBlocker` | `createBrowserRouter` 사용 확인 → data router API 사용 가능. LNB `Link` 이동도 차단됨 |
| D-12 zustand 미사용 | 저장소 import 0건. 페이지 로컬 상태 + repository 스냅샷으로 충분 |

## R-4. 네트워크 맵 설계 결정

| 항목 | 결정 | 기각 대안 |
|------|------|----------|
| 렌더 | `NetworkMapCanvas`(표시) + `useNetworkMapDraft`(편집 상태 훅) 분리. 캔버스는 순수 props(nodes, edges, mode, 콜백) | 단일 거대 컴포넌트 |
| 간선 도형 | SVG `<path>`; `shape: straight`=`L`, `curved`=quadratic `Q`(제어점 = 중점 + 수직 오프셋 40), `orthogonal`=중간 x에서 꺾는 `L` 2회. `lineType` → `stroke-dasharray` (dashed `8 4`, dotted `2 3`). 화살표 = 간선별 `<marker>` (색상 반영) `markerEnd`/`markerStart` | 라이브러리 도입(패키지 금지) |
| 반대 방향 간선 | 같은 노드 쌍에 양방향 간선이 있으면 각 간선을 수직 방향으로 ±10px 평행 이동 | 하나의 양방향 간선으로 합침(FR-045 위배) |
| 라벨 | `<text>` 중점 배치, straight는 선 각도로 `rotate`(Figma), 그 외 수평. 텍스트 = 첫 endpoint `targetIp:targetPort` (+` 외 N`) | 라벨 없음 |
| 히트 영역 | 보이는 path 위에 `stroke-width 12`, `stroke transparent`인 동일 path를 겹쳐 `onContextMenu` 수신 | 노드만 인터랙션 |
| 컨텍스트 메뉴 | `onContextMenu`(preventDefault) → 캔버스 상대 좌표에 0x0 트리거 div + `DropdownMenu open` 제어 | 커스텀 메뉴 HTML(헌장 I 위배) |
| 연결 생성 | `요소간 연결` on 상태에서 노드 `pointerdown` → 임시 점선 따라가기 → 다른 노드 `pointerup`에서 `onConnect(source,target)`. off면 이벤트 무시 | 두 번 클릭 방식(Figma 근거 없음, 드래그가 통상) |
| 노드 드래그 이동 | **이번 범위 제외**. 좌표는 fixture/자동 배치 고정 | 스펙 FR-042의 draft 변경 항목에 없음(헌장 V) |
| 줌/팬 | 제외. 캔버스는 카드 안 `overflow-auto` | Figma 컨트롤 없음 |
| 자기 연결 | 같은 노드에서 놓으면 무시 + `AlertDialog type="info"` 안내 | |
| 같은 방향 중복 | 기존 간선의 연결 정보 수정 모달을 연다(FR-045) | 새 간선 생성 차단만 |
| 저장 단위 | `repository.saveNetworkMap(groupId, { nodes, edges })` 한 번에 교체 | 간선 단위 mutate(취소 복원 복잡) |

## R-5. 상태 경계 요약

| 경계 | 소유자 | 반영 시점 |
|------|-------|----------|
| 저장 데이터(그룹·가상서버·소속·좌표·간선) | repository(fixture) | 즉시: 그룹 생성/편집/삭제, 소속 추가/해제. 맵은 저장 버튼 시 |
| 목록 UI 상태(검색어·정렬·페이지·선택·탭) | 페이지 로컬 useState + Table 훅 | refresh → 초기화, 데이터 불변 |
| 그룹 폼 draft | 모달 로컬(조건부 마운트) | 저장 → repository.create/update, 취소 → 폐기 |
| 선택 모달 draft(체크 집합, 검색어, "선택한 항목만") | 모달 로컬 | 저장 → repository.addMembers, 취소 → 폐기 |
| 맵 draft(edges, nodePositions, dirty) | `useNetworkMapDraft` (맵 페이지) | 저장 → repository.saveNetworkMap, 취소 → clone(saved) |
| 연결 정보 모달 draft | 모달 로컬 | 저장 → 맵 draft upsert, 취소 → 폐기 |

## R-6. 검증 도구

- 테스트 러너 없음 → `npm run lint`, `npm run build`(tsc -b) + [quickstart.md](./quickstart.md) 수동 시나리오.
- Tailwind 4 신규 파일 미스캔 시 dev 서버 재시작(memory).

## R-7. API 연동 조사 (Phase 2, 2026-09-09)

조사 근거: Swagger `/v3/api-docs`(태그 `토폴로지 > 가상서버 그룹` 12 endpoint + `토폴로지 > 통합 토폴로지`의 deploy-zones), Figma 391-78169(Phase 1 노드 7개와 동일 확인), 023 `src/shared/api`·`src/features/auth`, 010·011·024의 api/mapper/queries 패턴. 상세 계약은 [contracts/api-contract.md](./contracts/api-contract.md), 차이 판단은 [api-ui-differences.md](../022-virtual-server-group/api-ui-differences.md). 조사 중 변경 요청(POST/PUT/DELETE)은 실행하지 않았다.

**Decision**:
- 데이터 접근을 repository/`useSyncExternalStore`(D-2·D-3)에서 **TanStack Query**로 전환한다. 동기 인터페이스는 HTTP로 구현 불가하고 프로젝트 규칙(서버 상태 = Query)과도 충돌한다. `api/vsgApi.ts`(DTO·fetch), `api/vsgMapper.ts`(MappingError·map*), `api/vsgQueries.ts`(`vsgKeys`·`shouldRetry`·`classifyVsgError`)를 024와 같은 구조로 둔다. 페이지의 주입 1줄과 `nextEdgeId` import는 제거한다. fixture repository는 삭제(운영 fallback 금지).
- 목록·후보·소속은 비페이징 배열 → 클라이언트 검색·정렬·페이지네이션 유지(D-9 predicate 재사용).
- 맵: API는 노드 좌표·간선 스타일을 저장하지 않고 간선당 endpoint 1쌍만 저장한다. 좌표는 기존 결정적 자동 배치, 스타일은 모달 비활성 + 기본 스타일, IP/PORT 행은 (source,target) 그룹핑으로 흡수한다. Phase 1 정책(자기 연결 차단·같은 방향 중복 차단·반대 방향 허용·행 다중·저장/취소 범위·해제 시 간선 제거)은 UI 계층에서 그대로 성립한다.
- 023 재사용: `apiClient.get/post/put/delete`, `ApiError`. 토큰·refresh·403 처리는 client 소관. 토큰·계정은 소스·명세·로그 어디에도 남기지 않는다.

**미확정(백엔드·디자인)**: 후보 목록의 타 그룹 소속 포함 여부, endpoint 문자열 형식, 해제 시 서버 간선 cascade, 행위 이력 탭 디자인, 400/409 오류 형태. 확인 전 UI는 안내·읽기 전용·방어적 필터.

**Alternatives**: repository 인터페이스를 `Promise` 기반으로 바꿔 HTTP 구현체 주입 → Query 캐시·무효화·로딩 상태를 재구현해야 하고 프로젝트 규칙과 다른 두 번째 패턴이 생겨 기각. 스타일 필드를 숨기기 → Figma 레이아웃 훼손, 010 DIFF-004의 "비활성 + 이유" 선례를 따름.

### R-5 보정 (Phase 2)

| 경계 | Phase 1 소유자 | Phase 2 소유자 |
|---|---|---|
| 그룹·소속·맵 저장 데이터 | repository(fixture) | 서버(Query 캐시: `vm-groups/list·group·servers·candidates·network-map·deploy-zones`) |
| 노드 좌표 | fixture `nodePositions` | 클라이언트 자동 배치(비저장) |
| 간선 스타일 | fixture `EdgeStyle` | 없음(기본 스타일 렌더, API 미지원) |
| 맵 draft·모달 draft·목록 UI 상태 | 로컬 | 로컬(변경 없음) |

## R-8. Phase 2 설계 결정 보강 (2026-09-09, /speckit-plan)

- **Decision**: 목록 key에 검색·정렬·페이지 조건을 넣지 않는다. `listGroups`가 파라미터 없는 전체 배열이므로 클라이언트가 전체 목록을 대상으로 검색·정렬·페이지네이션한다(서버 페이지네이션 중복 없음, 검색은 전체 대상). **Rationale**: api-contract §1. **Alternative**: key에 조건 포함 → 조건마다 동일 응답 재요청, 기각.
- **Decision**: URL 직접 접근은 `group(id)` query + `GROUP_ID_PATTERN` 가드. 404/403/네트워크/서버/계약 오류를 `classifyVsgError`로 분류하고 Phase 1 "그룹을 찾을 수 없습니다" 화면을 404에 재사용. **Rationale**: 010 `ID_PATTERN`·`classifyDetailError` 선례.
- **Decision**: 편집 PUT은 `GroupRequest` 4필드를 항상 모두 전송한다. UI가 편집하지 않는 서버 필드는 스키마상 없음(`createdBy`·`createdAt`·카운트는 응답 전용). **Rationale**: 전체 교체 계약에서 부분 전송 유실 방지.
- **Decision**: 맵 저장 데이터(query)와 draft(`useNetworkMapDraft`)를 분리 유지하고 dirty일 때 refetch 반영을 막는 기존 규칙을 그대로 둔다. 저장은 단일 PUT이라 부분 성공이 없고, 서버 원자성은 가정하지 않으며 응답을 최종 상태로 캐시에 반영한다. **Alternative**: 저장 후 강제 refetch → 응답이 최종 상태이므로 불필요, 기각.
- **Decision**: 복수 해제는 순차 DELETE, 첫 실패 중단, 성공분 반영·실패 목록 표시. **Alternative**: 병렬 요청 → 서버 부하·실패 순서 불명, 기각. VM 삭제 API로 대체 금지(DIFF-024).
- **Decision**: fixture repository 삭제. 경계 검증은 `specs/…/fixtures/*.json` + fetch 패치(024 선례). 운영 코드에 fallback 없음.
- **Decision**: 차이 주석은 api-query-contract §6 매트릭스 위치에 `// VSG-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>` 형식. TODO·인증정보 금지.
