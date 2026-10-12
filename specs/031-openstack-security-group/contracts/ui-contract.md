# Contract: UI (라우트·화면 구성·상태 전이)

**Spec**: FR-001~075 | **Research**: R-01~R-17 | **Figma**: 섹션 611:21709, 스크린샷 `../figma-screens/`

## 1. 라우트

| 경로 | element | handle | 비고 |
|---|---|---|---|
| `/openstack/network/security-groups` | `OpenstackSecurityGroupPage` | `breadcrumb: ['OPENSTACK','네트워크','보안 그룹']`, `title: '보안 그룹'` | `openstackPageElements`·`openstackPageHandles` 맵에 추가(R-11) |
| `/openstack/network/security-groups/:securityGroupId` | `OpenstackSecurityGroupDetailPage` | `breadcrumb: ['OPENSTACK','네트워크','보안 그룹','상세']`, `title: '보안 그룹 상세'` | 030 상세 라우트 바로 뒤, `openstack/*` 앞. LNB 활성은 prefix 매칭 |
| 028~030 라우트, 유동 IP 등 그 외 Openstack 리프, `/openstack`, `/openstack/*`, CMP 전부 | 불변 | | SC-008 |

## 2. 목록 페이지 (Figma 611:20882 / 611:21873 / 611:22384 / 611:23143)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  OpenstackSecurityGroupToolbar      (key=toolbar-{refreshKey})
  <div class="grid h-[520px] shrink-0"> OpenstackSecurityGroupTable (key=table-{refreshKey}) </div>
  model === null
    ? <div class="min-h-[120px] …">보안 그룹을 선택하면 상세 정보가 표시됩니다.</div>
    : OpenstackSecurityGroupDetailPanel  (key 없음 — 재마운트 금지, R-01)
</div>
```

### 2.1 목록 툴바 (R-06)

| 위치 | 요소 | innogrid | 상태 | 동작 |
|---|---|---|---|---|
| 좌 1 | 생성 | `Button color="primary"` | disabled, title 안내 | 없음 |
| 좌 2 | 삭제 | `Button color="secondary"` | disabled, title 안내 | 없음 |
| 구분선 | `div.h-7.w-px.bg-gray-75` | | | |
| 좌 3 | 검색창 | `SearchInput customSize={{width:240}} placeholder="검색어를 입력해주세요."` | enabled | Enter → `onSearch(keyword)` (R-03) |
| 우 1 | 엑셀 | `IconButton icon="excel" tooltip="엑셀 내보내기"` | disabled, title 안내 | 없음 |
| 우 2 | 새로고침 | `IconButton icon="refresh" tooltip="새로고침"` | enabled | `onRefresh` (R-05) |

편집·액션 버튼 없음.

### 2.2 목록 표 컬럼 (`ColDef<OsSecurityGroup>[]`)

| # | id | header | accessor(정렬 기준) | cell | enableSorting |
|---|---|---|---|---|---|
| 1 | deploymentZone | 배포영역 | key | 원문 | true |
| 2 | name | 보안 그룹명 | key | `<span title={name} class="block truncate">` | true |
| 3 | description | 설명 | `textOrDash(description)` | 원문/"-" + `title` | true |

Table props: `getRowId=row.id`, `rowSelection/setRowSelection`(단일), `sorting/setSorting`, `useClientPagination`, `pagination/setPagination`(초기 0/10), `totalCount=filtered.length`, `emptyMessage = searchApplied ? '검색 결과가 없습니다.' : '데이터가 존재하지 않습니다.'`. 3컬럼 균등 폭(Figma 541.33). `ColDef.size` 미지정.

### 2.3 하단 패널 `OpenstackSecurityGroupDetailPanel`

```text
<div class="relative">
  <Tabs labels={['상세','보안 그룹 규칙','행위 이력']} components={[
    <SecurityGroupDetailTab  key={id} items={model.detailItems} />,
    <SecurityGroupRulesTab   key={id} rules={model.rules} />,
    <SecurityGroupHistoryTab key={id} histories={model.histories} />,
  ]} />
  <div class="absolute right-0 top-0"><Button color="tertiary" onClick=navigate(`/openstack/network/security-groups/${id}`)>상세 보기</Button></div>
</div>
```

- 상세 탭: `KeyValueTable items={buildSecurityGroupDetailItems(group)}` (data-model §2, 4항목 2행).
- 규칙 탭·행위 이력 탭: §4·§5. 세 탭 콘텐츠의 `key={id}`가 보안 그룹 전환 시 탭 내부 상태(검색어·정렬·페이지)를 초기화한다.

## 3. 상세 페이지 (Figma 611:23962)

```text
<div class="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
  <div class="flex items-center gap-1.5"> 삭제(disabled) </div>
  <ContentCard title="상세 정보"> <KeyValueTable items={buildSecurityGroupDetailItems(group)} /> </ContentCard>
  <Tabs labels={['보안 그룹 규칙','행위 이력']} components={[
    <SecurityGroupRulesTab   key={id} rules={model.rules} />,
    <SecurityGroupHistoryTab key={id} histories={model.histories} />,
  ]} />
</div>
```

생성 버튼·우측 아이콘·"상세 보기"(SG-DIFF-006) 없음. `model === null` → `OpenstackSecurityGroupUnavailable`: `"존재하지 않는 보안 그룹입니다."` + `Link to="/openstack/network/security-groups"` "목록으로 이동", `role="status"` (R-02).

## 4. 규칙 탭 `SecurityGroupRulesTab` (Figma 611:22384 하단 / 611:23962 하단)

```text
<div key={refreshKey} class="flex flex-col gap-4 pt-2">
  SecurityGroupTabToolbar leading={<생성(disabled)/><삭제(disabled)/><구분선/>} onSearch onRefresh    // 검색창 260 + 우측 새로고침
  <div class="grid h-[300px]"> Table 7컬럼 (OsSecurityGroupRuleView) </div>
</div>
```

| # | id | header | accessor(정렬·검색 기준) | enableSorting |
|---|---|---|---|---|
| 1 | deploymentZone | 배포영역 | view 문자열 | true |
| 2 | direction | Direction | 〃 | true |
| 3 | etherType | Ether Type | 〃 | true |
| 4 | ipProtocol | IP Protocol | 〃 ("전체"/"TCP"…) | true |
| 5 | portRange | Port Range | 〃 ("전체"/"22"/"80 - 443") | true |
| 6 | remoteIpPrefix | Remote IP Prefix | 〃 ("-" 가능) | true |
| 7 | remoteSecurityGroup | Remote Security Group | 〃 ("-" 가능) | true |

`emptyMessage`: 검색 적용 시 "검색 결과가 없습니다.", 아니면 "보안 그룹 규칙이 없습니다.". `totalCount=filtered.length`. 체크박스 컬럼 없음(SG-DIFF-003). 7컬럼 균등 폭(Figma 232).

## 5. 행위 이력 탭 `SecurityGroupHistoryTab` (Figma 611:23143)

```text
<div key={refreshKey} class="flex flex-col gap-4 pt-2">
  SecurityGroupTabToolbar onSearch onRefresh        // leading 없음: 검색창 260 + 우측 새로고침
  <div class="grid h-[300px]"> Table 9컬럼 (OsSecurityGroupHistory) </div>
</div>
```

컬럼: 사용자 · 접속 IP · 작업 · 내용 · 결과 · 설명(`textOrDash`) · 생성 일시 · 완료 일시(`textOrDash`) · 상세보기(`enableSorting:false`, `Button size="small" color="tertiary" disabled title`). 검색 대상 `[user]`. `emptyMessage`: 검색 적용 시 "검색 결과가 없습니다.", 아니면 "행위 이력이 없습니다.".

## 6. 상태 전이 (R-01·R-03·R-05)

| 이벤트 | 목록 searchKeyword | rowSelection | 목록 sorting/page | 활성 탭 | 규칙·이력 탭 상태 | 하단 패널 |
|---|---|---|---|---|---|---|
| 초기 진입 | `''` | `{}` | 없음 / 1·10 | – | – | 안내 |
| 행 A 클릭 | 유지 | `{A:true}` | 유지 | 상세 | 초기 | 패널 마운트 |
| 규칙 탭 클릭 | 유지 | 유지 | 유지 | 규칙 | 초기 | A의 규칙 |
| 규칙 탭 검색 Enter / 정렬 / 페이지 | 유지 | 유지 | **유지** | 규칙 | 변경 | A의 규칙 필터 |
| 규칙 탭 새로고침 | 유지 | **유지** | 유지 | 규칙 | 초기(key 재마운트) | A의 규칙 전체 |
| 행 B 클릭(규칙 탭 활성) | 유지 | `{B:true}` | 유지 | **규칙 유지** | **초기(key=B)** | B의 규칙 |
| 행 A 재클릭 | 유지 | 유지 | 유지 | 유지 | 유지 | 유지 |
| 목록 검색 Enter | 새 값 | `{}` | 정렬 유지 / page 1 | – | – | 안내 |
| 선택 행 필터 이탈 | – | `{}`(effect) | – | – | – | 안내 |
| 목록 새로고침 | `''` | `{}` | 없음 / 1·10(재마운트) | – | – | 안내 |
| "상세 보기" | → 상세 페이지 라우트 이동 | | | | | |
| 상세 페이지 뒤로 가기 / LNB | 목록 재마운트 → 초기 진입 | | | | | |

## 7. 비활성 버튼 계약 (R-06, SC-005)

| 버튼 | 위치 | `title` |
|---|---|---|
| 생성·삭제·엑셀 | 목록 툴바 | `DISABLED_TITLE_UNDEFINED` = "후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다." |
| 생성·삭제 | 규칙 탭 툴바(하단·상세) | 동일 |
| 상세보기 | 행위 이력 행 | 동일 |
| 삭제 | 상세 페이지 툴바 | 동일 |

클릭·호버·포커스에서 모달·토스트·다운로드·새 창·데이터 변경·네트워크 요청·"적용되었습니다"류 문구 0건.

## 8. 고정 문구·표시 규칙

| 키 | 문구 / 규칙 |
|---|---|
| SELECT_HINT | 보안 그룹을 선택하면 상세 정보가 표시됩니다. |
| EMPTY_LIST | 데이터가 존재하지 않습니다. |
| EMPTY_SEARCH | 검색 결과가 없습니다. |
| EMPTY_RULES | 보안 그룹 규칙이 없습니다. |
| EMPTY_HISTORY | 행위 이력이 없습니다. |
| NOT_FOUND | 존재하지 않는 보안 그룹입니다. |
| SEARCH_PLACEHOLDER | 검색어를 입력해주세요. |
| `textOrDash(v)` | null/'' → "-" |
| `formatIpProtocol(p)` | null → "전체", 그 외 `toUpperCase()` |
| `formatPortRange(min,max)` | 둘 다 null → "전체"; `min===max` → `${min}`; 그 외 `${min} - ${max}` |

## 9. 선택 가시성 규칙 (R-15)

| 조작 | 선택 | 하이라이트 | 하단 패널 |
|---|---|---|---|
| 목록 정렬 변경 | 유지 | 선택 행이 현재 페이지에 있으면 표시 | 유지 |
| 목록 페이지 이동·크기 변경 | 유지 | 현재 페이지에 있을 때만 | 유지 |
| 목록 검색 Enter | 해제 | – | 안내 |
| 선택 행 필터 이탈 | 해제(effect) | – | 안내 |
| 목록 새로고침 | 해제 | – | 안내 |
| 규칙·이력 탭의 어떤 조작 | **영향 없음** | 유지 | 유지 |

## 10. 상세 페이지 진입 경로 (R-13)

| 진입 | 동작 |
|---|---|
| 하단 "상세 보기" | `navigate('/openstack/network/security-groups/' + group.id)` |
| 주소창 직접 입력 / 새로고침 / 새 탭 | 보호 라우트 통과 후 `useParams` → `selectSecurityGroupScreenModel`. 목록 상태 불필요 |
| 미존재 ID | 안내 + "목록으로 이동" |
| 뒤로 가기 / LNB 보안 그룹 | 목록 초기 상태 |

## 11. AppLayout 통합 (R-16)

- 페이지 루트는 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`(028~030 동일). 제목·breadcrumb은 handle이 그리므로 페이지 안에 "보안 그룹"·"보안 그룹 상세" 텍스트를 중복 렌더하지 않는다.
- LNB 활성: `/openstack/network/security-groups` 접두어 매칭(기존 로직). 네트워크 그룹 펼침. 상세 경로도 자동 활성.
