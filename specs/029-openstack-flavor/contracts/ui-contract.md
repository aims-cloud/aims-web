# Contract: UI (라우트·화면 구성·상태 전이)

**Spec**: FR-001~063 | **Research**: R-01~R-12 | **Figma**: 섹션 608:199951, 스크린샷 `../figma-screens/`

## 1. 라우트

| 경로 | element | handle | 비고 |
|---|---|---|---|
| `/openstack/compute/flavor` | `OpenstackFlavorPage` | `breadcrumb: ['OPENSTACK','컴퓨트','사양']`, `title: '사양'` | `openstackPageElements`·`openstackPageHandles` 맵에 추가(R-10) |
| `/openstack/compute/flavor/:flavorId` | `OpenstackFlavorDetailPage` | `breadcrumb: ['OPENSTACK','컴퓨트','사양','상세']`, `title: '사양 상세'` | 028 상세 라우트 바로 뒤, `openstack/*` 앞. LNB 활성은 prefix 매칭으로 "사양" 유지 |
| 028 가상서버 2건, 그 외 Openstack 리프, `/openstack`, `/openstack/*`, CMP 전부 | 불변 | | SC-008 |

## 2. 목록 페이지 (Figma 608:198910 / 609:11586 / 609:12655)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  OpenstackFlavorToolbar        (key=toolbar-{refreshKey})
  <div class="grid h-[520px] shrink-0"> OpenstackFlavorTable (key=table-{refreshKey}) </div>
  selected === null
    ? <div class="min-h-[120px] …">사양을 선택하면 상세 정보가 표시됩니다.</div>
    : OpenstackFlavorDetailPanel  (key 없음 — 재마운트 금지, R-01)
</div>
```

### 2.1 툴바 (R-06)

| 위치 | 요소 | innogrid | 상태 | 동작 |
|---|---|---|---|---|
| 좌 1 | 생성 | `Button color="primary"` | disabled, title 안내 | 없음 |
| 좌 2 | 삭제 | `Button color="secondary"` | disabled, title 안내 | 없음 |
| 좌 3 | 액션 | `Button color="secondary" variant="iconNext"` | disabled, title 안내 | 없음 |
| 구분선 | `div.h-7.w-px.bg-gray-75` | | | |
| 좌 4 | 검색창 | `SearchInput customSize={{width:240}} placeholder="검색어를 입력해주세요."` | enabled | Enter → `onSearch(keyword)` (R-05) |
| 우 1 | 엑셀 | `IconButton icon="excel" tooltip="엑셀 내보내기"` | disabled, title 안내 | 없음 |
| 우 2 | 새로고침 | `IconButton icon="refresh" tooltip="새로고침"` | enabled | `onRefresh` (R-07) |

편집 버튼 없음(028과 차이).

### 2.2 목록 표 컬럼 (`ColDef<OsFlavor>[]`)

| # | id | header | accessor(정렬 기준) | cell | enableSorting |
|---|---|---|---|---|---|
| 1 | deploymentZone | 배포영역 | key | 원문 | true |
| 2 | name | 사양명 | key | 원문 | true |
| 3 | vcpus | vCores | key | 숫자 | true |
| 4 | memoryMb | Memory | key(MB 숫자) | `formatMemory` | true |
| 5 | rootDiskGb | 디스크 총계 | key | `gb` | true |
| 6 | ephemeralDiskGb | Ephemeral 디스크 | key | `gb` | true |
| 7 | swapDiskGb | Swap 디스크 | key | `gb` | true |
| 8 | rxTxFactor | RX/TX 요인 | key | 숫자 | true |
| 9 | isPublic | 공용 | `isPublic ? 1 : 0` | `yesNo` | true |

Table props: `getRowId=row.id`, `rowSelection/setRowSelection`(단일, `useMultiSelect` 미지정), `sorting/setSorting`, `useClientPagination`, `pagination/setPagination`(초기 0/10), `totalCount=filtered.length`, `emptyMessage = searchApplied ? '검색 결과가 없습니다.' : '데이터가 존재하지 않습니다.'`. 9컬럼 균등 폭(Figma 180.44). `ColDef.size`는 설치본이 반영하지 않으므로 지정하지 않는다(메모리 028 노트).

### 2.3 하단 패널 `OpenstackFlavorDetailPanel`

```text
<div class="relative">
  <Tabs labels={['상세','행위 이력']} components={[<FlavorDetailTab key={id}/>, <FlavorHistoryTab key={id}/>]} />
  <div class="absolute right-0 top-0"><Button color="tertiary" onClick=navigate(`/openstack/compute/flavor/${id}`)>상세 보기</Button></div>
</div>
```

- 상세 탭: `KeyValueTable items={buildFlavorDetailItems(flavor)}` (data-model §2, 10항목 5행).
- 행위 이력 탭: `OpenstackFlavorTabToolbar(actions=[], onSearch, onRefresh)` + `OpenstackFlavorTabTable(columns=HISTORY_COLUMNS, rows=[], emptyMessage="행위 이력이 없습니다.")` (R-04). 컬럼: 사용자·접속 IP·작업·내용·결과·설명·생성 일시·완료 일시·상세보기(enableSorting false, 셀은 비활성 `Button size="small" color="tertiary"` — 행이 없으므로 렌더되지 않음).

## 3. 상세 페이지 (Figma 609:14313)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  <div class="flex items-center gap-1.5"> 삭제(disabled) · 액션(disabled, iconNext) </div>
  <ContentCard title="상세 정보"> <KeyValueTable items={buildFlavorDetailItems(flavor)} /> </ContentCard>
  <Tabs labels={['행위 이력']} components={[<FlavorHistoryTab key={id}/>]} />      // "상세 보기" 버튼 없음
</div>
```

`flavor === undefined` → `OpenstackFlavorUnavailable`: `"존재하지 않는 사양입니다."` + `Link to="/openstack/compute/flavor"` "목록으로 이동" (R-03).

## 4. 상태 전이 (R-01·R-05·R-07)

| 이벤트 | searchKeyword | rowSelection | 목록 sorting/page | 하단 패널 | 활성 탭 |
|---|---|---|---|---|---|
| 초기 진입 | `''` | `{}` | 없음 / 1·10 | 안내 | – |
| 행 A 클릭 | 유지 | `{A:true}` | 유지 | 패널 마운트 | 상세 |
| 행 B 클릭(A 선택 중) | 유지 | `{B:true}` | 유지 | 내용 교체(재마운트 없음), 탭 콘텐츠만 `key` 재마운트 | **유지** |
| 행 A 재클릭 | 유지 | `{A:true}` 유지(빈 선택 무시) | 유지 | 유지 | 유지 |
| 검색 Enter | 새 값 | `{}` | 정렬 유지 / page 1 | 안내 | – |
| 선택 행이 필터 결과에서 사라짐 | – | `{}`(effect) | – | 안내 | – |
| 목록 새로고침 | `''` | `{}` | 없음 / 1·10(재마운트) | 안내 | – |
| 행위 이력 탭 검색/새로고침 | 유지 | **유지** | 유지 | 탭 로컬만 초기화 | 행위 이력 |
| "상세 보기" | → 상세 페이지 라우트 이동 | | | | |
| 상세 페이지에서 뒤로 가기 / LNB 사양 | 목록 재마운트 → 초기 진입 상태 | | | | |

## 5. 비활성 버튼 계약 (R-06, SC-005)

| 버튼 | 위치 | `title` |
|---|---|---|
| 생성·삭제·액션·엑셀 | 목록 | `DISABLED_TITLE_UNDEFINED` = "후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다." |
| 삭제·액션 | 상세 페이지 | 동일 |

클릭·호버·포커스에서 모달·토스트·다운로드·새 창·데이터 변경·네트워크 요청 0건.

## 6. 고정 문구

| 키 | 문구 |
|---|---|
| SELECT_HINT | 사양을 선택하면 상세 정보가 표시됩니다. |
| EMPTY_LIST | 데이터가 존재하지 않습니다. |
| EMPTY_SEARCH | 검색 결과가 없습니다. |
| EMPTY_HISTORY | 행위 이력이 없습니다. |
| FLAVOR_NOT_FOUND | 존재하지 않는 사양입니다. |
| SEARCH_PLACEHOLDER | 검색어를 입력해주세요. |

## 7. 선택 가시성 규칙 (R-15)

| 조작 | 선택 | 하이라이트 | 하단 패널 |
|---|---|---|---|
| 정렬 변경 | 유지 | 선택 행이 현재 페이지에 있으면 표시 | 유지 |
| 페이지 이동·크기 변경 | 유지 | 현재 페이지에 있을 때만 표시 | 유지(선택 사양 계속 표시) |
| 검색 Enter | 해제 | – | 안내 |
| 선택 행이 필터 결과 전체에서 제외 | 해제(effect) | – | 안내 |
| 새로고침 | 해제 | – | 안내 |

선택 대상 식별은 Figma 하이라이트 + 상세 탭 첫 행(배포영역·ID·사양명)으로 하며 추가 UI를 두지 않는다.

## 8. 상세 페이지 진입 경로 (R-13)

| 진입 | 동작 |
|---|---|
| 하단 "상세 보기" | `navigate('/openstack/compute/flavor/' + flavor.id)` |
| 주소창 직접 입력 / 새로고침 / 새 탭 | 보호 라우트 통과 후 `useParams` → `selectFlavorScreenModel`. 목록 상태 불필요 |
| 미존재 ID | 안내 + "목록으로 이동" |
| 뒤로 가기 / LNB 사양 | 목록 초기 상태 |

## 9. AppLayout 통합 (R-16)

- 페이지 루트는 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`(028 동일). 제목·breadcrumb은 handle이 그리므로 페이지 안에 "사양"·"사양 상세" 텍스트를 중복 렌더하지 않는다.
- LNB 활성: `/openstack/compute/flavor` 접두어 매칭(`platform.ts`·메뉴 활성 로직 기존 그대로). 상세 경로도 자동으로 "사양" 활성.
