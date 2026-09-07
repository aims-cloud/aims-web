# Contract: UI 상태 전이 및 화면 규약

**Feature**: 022-virtual-server-group | 근거: [spec.md](../spec.md) FR-010~054, [research.md](../research.md) R-1/R-4/R-5

## 1. 라우트

| 경로 | 페이지 | breadcrumb / title | LNB |
|------|--------|--------------------|-----|
| `/topology/virtual-server-group` | `VirtualServerGroupPage` | `['CMP','토폴로지','가상서버 그룹']` / `가상서버 그룹` (pageHandles) | leaf 활성 |
| `/topology/virtual-server-group/:groupId` | `VirtualServerGroupDetailPage` | `[...,'상세']` / `가상서버 그룹 상세` | prefix 매칭으로 leaf 활성 유지 |
| `/topology/virtual-server-group/:groupId/network-map` | `VirtualServerNetworkMapPage` | `[...,'가상서버 네트워크 맵']` / `가상서버 네트워크 맵` | 동일 |

- 미존재 `groupId`: 상세·맵 모두 "존재하지 않는 가상서버 그룹입니다." + `Link` "목록으로 이동". 데이터 접근 없음.
- 그룹이 다른 화면에서 삭제되어 스냅샷에서 사라지면 위 안내로 전환된다(스냅샷 구독이므로 자동).

## 2. 목록 화면 (US1)

### 상태
| 상태 | 타입 | 초기값 | 변경 트리거 |
|------|------|-------|-------------|
| `searchKeyword` | string | `''` | SearchInput `onSearch` |
| `rowSelection` | RowSelection | `{}` | 행 클릭(단일, 재클릭 유지), 필터 결과에서 사라지면 `{}` |
| `pageResetKey` | number | 0 | 검색 확정, 새로고침 |
| `refreshKey` | number | 0 | 새로고침(툴바·표 remount) |
| `panelTab` | `'0'\|'1'\|'2'` | `'0'` | Tabs onValueChange. 선택 그룹 변경 시 `'0'`으로 리셋 |
| `formModal` | `null \| {mode:'create'} \| {mode:'edit', group}` | null | 생성/편집 버튼, 닫힘 |
| `deleteTarget` | `VirtualServerGroup \| null` | null | 삭제 버튼, 닫힘 |

### 전이
- 검색 확정 → `filtered = groups.filter(matchesGroupSearch(name))` (useMemo) → `pageResetKey++`, `rowSelection={}`.
- 정렬 헤더 클릭 → Table 내부 sorting(전체 결과 기준), 페이지는 유지(tanstack 기본). 네트워크 맵 컬럼 `enableSorting:false`.
- 행 클릭 → `rowSelection={[id]:true}` → 하단 패널 표시, 편집·삭제 활성.
- "보기" 클릭(`data-skip-row-click`) → `navigate(`${base}/${id}/network-map`)`, 선택 불변.
- "상세 보기" → `navigate(`${base}/${id}`)`.
- 새로고침 → `searchKeyword=''`, `rowSelection={}`, `pageResetKey++`, `refreshKey++`. repository 무변경.
- 생성 저장 → `repo.createGroup` → 모달 닫힘 → `rowSelection={[newId]:true}`.
- 편집 저장 → `repo.updateGroup` → 모달 닫힘, 선택 유지(스냅샷 갱신으로 목록·패널 동시 반영).
- 삭제 확인 → `repo.removeGroup` → `rowSelection={}`, `deleteTarget=null`.
- 취소/X → 모달 언마운트(draft 폐기).

### 표 컬럼
| id | header | accessor | cell |
|----|--------|----------|------|
| deploymentZone | 배포영역 | 문자열 | |
| name | 가상서버 그룹명 | 문자열 | |
| description | 설명 | 문자열 | `textOrDash` |
| enabled | 사용 여부 | boolean→number | `Badge important/neutral` "사용"/"미사용" |
| networkMap | 네트워크 맵 | — (`enableSorting:false`) | `<div data-skip-row-click><Button color="tertiary" size="small">보기</Button></div>` |
| createdBy | 생성자 | 문자열 | |
| createdAt | 생성 일시 | 문자열(ISO 정렬 가능) | |

empty: 데이터 0건 `'등록된 가상서버 그룹이 없습니다.'`, 검색 0건 `'검색 결과가 없습니다.'`.

### 하단 패널
- 선택 없음: `'그룹을 선택하면 상세 정보가 표시됩니다.'` 텍스트(gray-300, min-h 120).
- 선택 있음: `Tabs labels=['상세','가상서버','행위 이력']`, 우측 절대 배치 `Button color="tertiary"` 상세 보기.
  - 상세: `KeyValueTable` 6항목(배포영역·가상서버 그룹명 / 설명·사용 여부 / 생성자·생성 일시).
  - 가상서버: 읽기 전용 `Table usePagination={false}` 6컬럼(체크박스 없음), 소속 0건 `'소속된 가상서버가 없습니다.'`.
  - 행위 이력: `EmptyTabContent`.

## 3. 그룹 폼 모달 (US2)

- `Modal size={{width:480}} title={mode==='create'?'가상서버 그룹 생성':'가상서버 그룹 편집'} buttonTitle={mode==='create'?'생성':'저장'} buttonDisabled={!isGroupDraftSubmittable(draft)} subButton=취소`.
- 필드 순서·라벨: 배포영역*(Select, options=`selectDeploymentZones`), 가상서버 그룹명*(Input, placeholder "가상서버 그룹명을 입력해주세요."), 사용 여부*(Switch, 기본 false), 설명(Textarea, placeholder "설명을 입력해주세요.").
- 편집 + 소속 > 0: 배포영역 `isDisabled` + `description="소속 가상서버가 있어 배포영역을 변경할 수 없습니다."`.
- `action` → `onSubmit(draft)`; 페이지가 repository 호출. 모달은 repository를 모른다.

## 4. 삭제 다이얼로그 (US2)

`AlertDialog type="error" title="가상서버 그룹 삭제" confirmButtonText="삭제" cancelButtonText="취소"`
본문: `'{name}' 그룹을 삭제하시겠습니까? 소속 가상서버는 삭제되지 않으며 그룹 소속과 네트워크 맵만 제거됩니다.`

## 5. 상세 화면 (US3)

### 상태
| 상태 | 초기값 | 트리거 |
|------|-------|--------|
| `memberSearch` | `''` | SearchInput onSearch |
| `memberSelection` (multi) | `{}` | 체크박스 |
| `pageResetKey`/`refreshKey` | 0 | 검색, 새로고침 |
| `detailTab` | `'0'` | Tabs |
| `formModal`, `deleteTarget` | null | 편집·삭제 |
| `pickerOpen` | false | 추가 버튼 |
| `detachTargets` | `string[] \| null` | 삭제(해제) 버튼 |

### 전이
- 편집/삭제: 목록과 동일 모달·다이얼로그 재사용. 삭제 확인 후 `navigate(base)`.
- "액션" 버튼: `Button color="secondary" variant="iconNext" disabled`.
- 가상서버 탭 "삭제" 버튼 `disabled={checked.length===0}` → `detachTargets=checked` → `AlertDialog type="error" title="가상서버 소속 해제"` 본문: `'선택한 가상서버 {n}대의 그룹 소속을 해제하시겠습니까? 가상서버는 삭제되지 않습니다.'` + `k>0`이면 추가 문장 `'이 가상서버에 연결된 연결 {k}개도 함께 삭제됩니다.'` (`k = countEdgesTouching`). 확인 → `repo.removeMembers` → `memberSelection={}`.
- "추가" → 선택 모달(§6). 저장 → `repo.addMembers` → 닫힘.
- 우측 아이콘: `IconButton icon="list" disabled tooltip="확인 필요"`(기능 미정), `IconButton icon="refresh"`(검색·체크·페이지 초기화).

### 표 컬럼
체크박스(45) · Host · 가상서버명 · IP(쉼표 join) · 연결 (IP:PORT)(`selectConnectionText`, `enableSorting:false`) · 상태(Badge) · 생성 일시. empty: `'소속된 가상서버가 없습니다.'` / 검색 `'검색 결과가 없습니다.'`.

## 6. 가상서버 선택 모달 (US3)

- `Modal size={{width:1280}} title="가상서버 추가"(임시, Q4) buttonTitle="저장" buttonDisabled={checkedIds.length===0} subButton=취소`.
- 헤더 행: 좌 `SearchInput customSize={{width:260}}`, 우 `<label>선택한 항목만 보기 <Switch/></label>` + 구분선 + `IconButton refresh`.
- 데이터: `candidates = selectCandidates(snapshot, groupId)` (props로 전달). `visible = candidates.filter(search).filter(onlyChecked ? checked : all)`.
- 체크 상태는 `rowSelection` 하나로 유지하고 `visible` 필터에 영향받지 않는다(Table `getRowId` 기반).
- 표: `useMultiSelect`, 컬럼 체크박스·배포영역·가상서버명·IP·상태. 본문 영역 고정 높이(`h-[420px]` grid). empty `'데이터가 존재하지 않습니다.'`.
- 저장 → `onConfirm(checkedIds)`; 취소/X → 폐기.

## 7. 네트워크 맵 화면 (US4)

### 훅 `useNetworkMapDraft(saved: {nodes, edges})`
```ts
{ draft: {nodes, edges}, dirty: boolean,
  removeEdge(id), upsertEdge(edge), reset(), markSaved() }
```
- `saved` 참조가 바뀌면(외부 저장·소속 변경) `dirty=false`인 경우에만 draft를 재동기화한다. dirty이면 유지(사용자 작업 보호).

### 페이지 상태
| 상태 | 초기값 | 트리거 |
|------|-------|--------|
| `connectMode` | false | "요소간 연결" Switch |
| `contextMenu` | `null \| {kind:'node', id, x, y} \| {kind:'edge', id, x, y}` | 캔버스 onContextMenu, 닫힘 |
| `edgeModal` | `null \| {edge: NetworkMapEdge, isNew: boolean}` | 연결 정보 수정, 연결 생성 |
| `infoDialog` | `null \| string` | 노드 수정 선택, 자기 연결 시도 |
| blocker | `useBlocker(dirty)` | 라우트 이탈 시도 |

### 전이
- 진입: draft = clone(saved). 취소·저장 `disabled={!dirty}`.
- 노드 우클릭 → 메뉴 `[{label:'가상서버 노드 수정'}]` → 선택 시 `infoDialog='가상서버 노드 수정은 디자인 확정 후 제공됩니다.'`.
- 간선 우클릭 → 간선 강조 + 메뉴 `[{label:'연결 정보 수정'},{label:'간선 삭제', color:'negative'}]`.
  - 연결 정보 수정 → `edgeModal={edge, isNew:false}`.
  - 간선 삭제 → `removeEdge(id)` 즉시(확인 없음, Figma·스펙에 확인 단계 없음; 저장 전이므로 취소로 복구 가능).
- 연결 생성(connectMode): `onConnect(sourceId, targetId)`
  - `source===target` → `infoDialog='자기 자신과는 연결할 수 없습니다.'`
  - 같은 방향 간선 존재 → `edgeModal={existing, isNew:false}`
  - 그 외 → `edgeModal={edge: newEdge(sourceId,targetId, 기본 style, endpoints:[빈 행]), isNew:true}`
- 연결 정보 모달 저장 → `upsertEdge(edge)`; 취소 → 닫기(isNew면 간선 미생성).
- 저장 → `repo.saveNetworkMap(groupId, draft)` → `markSaved()` → 상단 `'저장되었습니다.'` 텍스트 3초 표시(innogrid `useToast`는 Provider 래핑 여부 확인 후 사용, 미래핑이면 인라인 텍스트).
- 취소 → `reset()`.
- 이탈(dirty): `AlertDialog type="error" title="변경 사항 폐기" confirm="나가기" cancel="계속 편집"` → 확인 `blocker.proceed()`, 취소 `blocker.reset()`.
- 소속 0 → 캔버스 중앙 `'표시할 가상서버가 없습니다.'`.

### 캔버스 `NetworkMapCanvas` props
```ts
{ nodes: NetworkMapNode[]; nodeLabels: Record<id, string>; edges: NetworkMapEdge[];
  connectMode: boolean; highlightedEdgeId: string | null; width: number; height: number;
  onNodeContextMenu(id, x, y); onEdgeContextMenu(id, x, y); onConnect(sourceId, targetId) }
```
- 크기: 부모 카드 폭 100%, 높이 `min(838, 노드 최대 y + 120)` 이상. 카드 `overflow-auto`.
- 노드: `size-10 rounded-full bg-white border border-gray-600` + `node-server.svg`(20px) + 라벨(13px gray-600, `max-w-[88px] text-center break-words`).
- 간선 렌더 규칙: research R-4.

## 8. 연결 정보 수정 모달 (US5)

- `Modal size={{width:720}} title="연결 정보 수정" buttonTitle="저장" buttonDisabled={!isEdgeDraftValid(draft, sourceIps, targetIps)} subButton=취소`.
- 섹션 "Edge 정보": 선 색상*(ColorSwatchPicker), 선 두께*(NumberField min 1 max 20), 선 종류*·형태*·화살표 방향*(Select, 옵션 = data-model EdgeStyle).
- 섹션 "가상서버 간 연결 정보": 라벨 `출발지 {sourceName}` / `도착지 {targetName}`. 행: Select(sourceIps) · NumberField(1~65535) · Select(targetIps) · NumberField · `IconButton plus`(첫 행) / `IconButton minus`(추가 행).
- plus → 빈 행 push. minus → 해당 행 제거(첫 행 불가).
- 중복 4-tuple 행 → 해당 행 Select `variant="err" errMessage="중복된 연결입니다."`, 저장 비활성.
- 저장 → `onSubmit(NetworkMapEdge)`(문자열 draft → 숫자 변환, hex 대문자). 취소/X → 폐기.

### ColorSwatchPicker (직접 구현)
- 트리거: 80x32 버튼, 현재 색 배경, `aria-label="선 색상 선택"`.
- 패널: 절대 배치(트리거 우측), 팔레트 그리드(고정 24색 3행), 현재색 16px, `#` + hex `Input`(6자리 검증), `R/G/B NumberField 0~255`. hex↔RGB 양방향 동기화. 외부 클릭·Esc 닫기.

## 9. 시각 체크리스트 (Figma 대조)

- [ ] 목록 툴바 순서·구분선·우측 refresh
- [ ] 7컬럼 헤더 정렬 아이콘(네트워크 맵 제외 동작), 선택 행 하이라이트
- [ ] 하단 패널 탭 3개 + 우측 상세 보기, KeyValueTable 3행 2열
- [ ] 생성 모달 480px, 필수 `*`, Switch 기본 off, 생성 버튼 disabled 색
- [ ] 상세: 툴바 3버튼, 상세 정보 카드, 탭 2개, 가상서버 표 7컬럼(체크박스 포함), Badge 녹색
- [ ] 선택 모달 1280px, 우측 Switch + refresh, 표 본문 420px empty 아이콘 문구
- [ ] 맵: 우측 상단 Switch·구분선·취소·저장, 노드 40px 원 + 아이콘 + 라벨 줄바꿈, 간선 화살표·라벨, 양방향 평행 간선
- [ ] 컨텍스트 메뉴 항목 문구·negative 색
- [ ] 연결 정보 모달 720px, 섹션 제목 bullet, 색상 팝오버 구성, plus/minus 행
