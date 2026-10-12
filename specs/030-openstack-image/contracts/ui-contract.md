# Contract: UI (라우트·화면 구성·상태 전이)

**Spec**: FR-001~053 | **Research**: R-01~R-17 | **Figma**: 섹션 611:19611, 스크린샷 `../figma-screens/`

## 1. 라우트

| 경로 | element | handle | 비고 |
|---|---|---|---|
| `/openstack/compute/image` | `OpenstackImagePage` | `breadcrumb: ['OPENSTACK','컴퓨트','이미지']`, `title: '이미지'` | `openstackPageElements`·`openstackPageHandles` 맵에 추가(R-11) |
| `/openstack/compute/image/:imageId` | `OpenstackImageDetailPage` | `breadcrumb: ['OPENSTACK','컴퓨트','이미지','상세']`, `title: '이미지 상세'` | 029 상세 라우트 바로 뒤, `openstack/*` 앞. LNB 활성은 prefix 매칭으로 "이미지" 유지 |
| 028·029 라우트, 그 외 Openstack 리프, `/openstack`, `/openstack/*`, CMP 전부 | 불변 | | SC-008 |

## 2. 목록 페이지 (Figma 611:18317 / 611:19612)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  OpenstackImageToolbar         (key=toolbar-{refreshKey})
  <div class="grid h-[520px] shrink-0"> OpenstackImageTable (key=table-{refreshKey}) </div>
  selected === null
    ? <div class="min-h-[120px] …">이미지를 선택하면 상세 정보가 표시됩니다.</div>
    : OpenstackImageDetailPanel  (key 없음 — 재마운트 금지, R-01)
</div>
```

### 2.1 툴바 (R-05)

| 위치 | 요소 | innogrid | 상태 | 동작 |
|---|---|---|---|---|
| 좌 1 | 생성 | `Button color="primary"` | disabled, title 안내 | 없음 |
| 좌 2 | 편집 | `Button color="secondary"` | disabled, title 안내 | 없음 |
| 좌 3 | 삭제 | `Button color="secondary"` | disabled, title 안내 | 없음 |
| 좌 4 | 액션 | `Button color="secondary" variant="iconNext"` | disabled, title 안내 | 없음 |
| 구분선 | `div.h-7.w-px.bg-gray-75` | | | |
| 좌 5 | 검색창 | `SearchInput customSize={{width:240}} placeholder="검색어를 입력해주세요."` | enabled | Enter → `onSearch(keyword)` (R-03) |
| 우 1 | 엑셀 | `IconButton icon="excel" tooltip="엑셀 내보내기"` | disabled, title 안내 | 없음 |
| 우 2 | 새로고침 | `IconButton icon="refresh" tooltip="새로고침"` | enabled | `onRefresh` (R-04) |

### 2.2 목록 표 컬럼 (`ColDef<OsImage>[]`)

| # | id | header | accessor(정렬 기준) | cell | enableSorting |
|---|---|---|---|---|---|
| 1 | deploymentZone | 배포영역 | key | 원문 | true |
| 2 | name | 가상서버 이미지명 | key | `<span title={name} class="block truncate">` (R-10) | true |
| 3 | status | 상태 | key(라벨 문자열) | `<ImageStatusBadge status />` | true |
| 4 | diskFormat | 디스크 포맷 | key | 원문 | true |
| 5 | sizeMb | 크기 | key(MB 숫자) | `formatSize` | true |
| 6 | visibility | 가시성 | key | `visibilityLabel` | true |
| 7 | isProtected | 보호됨 | `isProtected ? 1 : 0` | `yesNo` | true |

Table props: `getRowId=row.id`, `rowSelection/setRowSelection`(단일, `useMultiSelect` 미지정), `sorting/setSorting`, `useClientPagination`, `pagination/setPagination`(초기 0/10), `totalCount=filtered.length`, `emptyMessage = searchApplied ? '검색 결과가 없습니다.' : '데이터가 존재하지 않습니다.'`. 7컬럼 균등 폭(Figma 232). `ColDef.size` 미지정.

### 2.3 하단 패널 `OpenstackImageDetailPanel`

```text
<div class="relative">
  <Tabs labels={['상세']} components={[<ImageDetailTab key={id} items={model.detailItems}/>]} />
  <div class="absolute right-0 top-0"><Button color="tertiary" onClick=navigate(`/openstack/compute/image/${id}`)>상세 보기</Button></div>
</div>
```

- 상세 탭: `KeyValueTable items={buildImageDetailItems(image)}` (data-model §2, 8항목 4행). 상태 항목 값은 `ImageStatusBadge`(ReactNode).
- 행위 이력 탭·표·툴바 없음.

## 3. 상세 페이지 (Figma 611:20395)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  <div class="flex items-center gap-1.5"> 편집(disabled) · 삭제(disabled) · 액션(disabled, iconNext) </div>
  <ContentCard title="상세 정보"> <KeyValueTable items={buildImageDetailItems(image)} /> </ContentCard>
</div>
```

카드 아래 아무 영역도 없음. "상세 보기"·행위 이력·우측 아이콘 없음. `image === undefined` → `OpenstackImageUnavailable`: `"존재하지 않는 이미지입니다."` + `Link to="/openstack/compute/image"` "목록으로 이동" (R-02).

## 4. 상태 전이 (R-01·R-03·R-04)

| 이벤트 | searchKeyword | rowSelection | 목록 sorting/page | 하단 패널 |
|---|---|---|---|---|
| 초기 진입 | `''` | `{}` | 없음 / 1·10 | 안내 |
| 행 A 클릭 | 유지 | `{A:true}` | 유지 | 패널 마운트(상세 탭) |
| 행 B 클릭(A 선택 중) | 유지 | `{B:true}` | 유지 | 내용 교체(재마운트 없음), 탭 콘텐츠만 `key` 재마운트 |
| 행 A 재클릭 | 유지 | `{A:true}` 유지(빈 선택 무시) | 유지 | 유지 |
| 검색 Enter | 새 값 | `{}` | 정렬 유지 / page 1 | 안내 |
| 선택 행이 필터 결과에서 사라짐 | – | `{}`(effect) | – | 안내 |
| 목록 새로고침 | `''` | `{}` | 없음 / 1·10(재마운트) | 안내 |
| "상세 보기" | → 상세 페이지 라우트 이동 | | | |
| 상세 페이지에서 뒤로 가기 / LNB 이미지 | 목록 재마운트 → 초기 진입 상태 | | | |

## 5. 비활성 버튼 계약 (R-05, SC-005)

| 버튼 | 위치 | `title` |
|---|---|---|
| 생성·편집·삭제·액션·엑셀 | 목록 | `DISABLED_TITLE_UNDEFINED` = "후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다." |
| 편집·삭제·액션 | 상세 페이지 | 동일 |

클릭·호버·포커스에서 모달·토스트·다운로드·새 창·데이터 변경·네트워크 요청 0건.

## 6. 고정 문구·표시 규칙

| 키 | 문구 / 규칙 |
|---|---|
| SELECT_HINT | 이미지를 선택하면 상세 정보가 표시됩니다. |
| EMPTY_LIST | 데이터가 존재하지 않습니다. |
| EMPTY_SEARCH | 검색 결과가 없습니다. |
| IMAGE_NOT_FOUND | 존재하지 않는 이미지입니다. |
| SEARCH_PLACEHOLDER | 검색어를 입력해주세요. |
| `formatSize(mb)` | `mb % 1024 === 0 ? "${mb/1024} GB" : "${mb} MB"` |
| `visibilityLabel(v)` | public → "공용", private → "비공용" |
| `yesNo(b)` | "예" / "아니오" |
| `statusBadgeColor(s)` | Active → `important`, 그 외 → `neutral` (`BadgeProps['color']`) |

## 7. 선택 가시성 규칙 (R-15)

| 조작 | 선택 | 하이라이트 | 하단 패널 |
|---|---|---|---|
| 정렬 변경 | 유지 | 선택 행이 현재 페이지에 있으면 표시 | 유지 |
| 페이지 이동·크기 변경 | 유지 | 현재 페이지에 있을 때만 표시 | 유지(선택 이미지 계속 표시) |
| 검색 Enter | 해제 | – | 안내 |
| 선택 행이 필터 결과 전체에서 제외 | 해제(effect) | – | 안내 |
| 새로고침 | 해제 | – | 안내 |

## 8. 상세 페이지 진입 경로 (R-13)

| 진입 | 동작 |
|---|---|
| 하단 "상세 보기" | `navigate('/openstack/compute/image/' + image.id)` |
| 주소창 직접 입력 / 새로고침 / 새 탭 | 보호 라우트 통과 후 `useParams` → `selectImageScreenModel`. 목록 상태 불필요 |
| 미존재 ID | 안내 + "목록으로 이동" |
| 뒤로 가기 / LNB 이미지 | 목록 초기 상태 |

## 9. AppLayout 통합 (R-16)

- 페이지 루트는 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`(028·029 동일). 제목·breadcrumb은 handle이 그리므로 페이지 안에 "이미지"·"이미지 상세" 텍스트를 중복 렌더하지 않는다.
- LNB 활성: `/openstack/compute/image` 접두어 매칭(기존 로직). 상세 경로도 자동으로 "이미지" 활성.

## 10. 긴 이미지명 (R-10)

| 위치 | 처리 |
|---|---|
| 목록 셀 | `truncate` + `title={name}` |
| 상세 항목 | `KeyValueTable` 값 셀 기본 `truncate` + `title={name}` span |
| 컬럼 폭·행 높이 | 변경 없음(Figma 232 균등·42px) |
