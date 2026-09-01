# UI Contract: 서브넷 관리

내부 구현 세부는 [plan.md](../plan.md)·[data-model.md](../data-model.md) 참조.

## 라우트 계약

| 경로 | 페이지 | handle (AppRouteHandle) | 진입 경로 |
|---|---|---|---|
| `/network/subnet` | SubnetPage | `breadcrumb: ['CMP','네트워크','서브넷']`, `title: '서브넷'` | LNB 메뉴(menuTree 리프 기존재 — 수정 없음) |
| `/network/subnet/:subnetId` | SubnetDetailPage | `breadcrumb: ['CMP','네트워크','서브넷','상세']`, `title: '서브넷 상세'` | 목록 하단 패널 "상세 보기" / 직접 URL |

- 등록: `src/app/router.tsx` — pageElements/pageHandles + children 1건(R-09)
- `:subnetId` 미존재 → 미존재 안내 + 목록 링크(FR-026). 직접 URL·새로고침 지원
- **외부로 나가는 링크**: 목록 네트워크 구역 셀 → `/network/zone/:zoneId`(기존 005 라우트, FR-005 — 행 선택 미유발)

## 모듈 의존 계약 (R-01/R-02)

- `features/subnet` → `features/network-zone` import **금지** (구역 데이터는 페이지가 옵션으로 주입)
- `pages/NetworkZoneDetailPage` → `features/subnet` (서브넷 탭 구성 — 이관 후)
- `KeyValueTable`·`ContentCard`·`EmptyTabContent`는 `shared/components`로 승격(R-07) — 양쪽 feature 페이지가 사용

## Feature 공개 컴포넌트 계약 (pages → features/subnet)

| 컴포넌트 | Props (요지) | 책임 |
|---|---|---|
| SubnetToolbar (목록용) | `selectedSubnet`, `zoneOptions: {value,label}[]`, `onChangeZoneFilter(zoneId\|null)`, `onChangeSearchColumn`, `onSearch`, `onClickCreate/Edit/Delete/Refresh` | 버튼 활성 규칙·구역 필터(label형 Select 240px)·검색 UI |
| SubnetTable | `subnets`(필터 적용분), `searchApplied: boolean`(empty 문구 분기), `showZoneColumn?`, `rowSelection`, `setRowSelection`, `onClickZone(zoneId)` | 8/7컬럼·정렬·페이징·단일 선택·구역 링크 셀(행 선택 차단) |
| SubnetBottomPanel | `subnet`, `onClickDetail(subnet)` | 탭 상세/IP 주소/행위 이력(상세만 내용) + 상세 보기 |
| SubnetFormModal | `mode: 'create'\|'edit'`, `zoneOptions`, `initialValue?`, `onClose` | 필수 3항목 검증(형식 검증 없음)·확정 시 onClose만 |
| SubnetDeleteDialog | `target: SubnetViewModel \| null`, `onClose` | 표준 확인 대화상자(대상 CIDR 표기), 닫기만 |
| SubnetTabToolbar (구역 상세 탭용) | 기존 005 SubnetToolbar와 동일 계약(이관·개명) | 구역 상세 서브넷 탭 툴바 |
| IpAddressTable | `ipAddresses`(필터 적용분), `searchApplied`, `rowSelection`, `setRowSelection`(다중) | 체크박스 컬럼+10 데이터 컬럼·상태 Badge·자원 아이콘/링크 셀 |
| IpAddressToolbar | `selectedCount: number`, `onChangeSearchColumn`, `onSearch`, `onClickRefresh` | 생성(표시 전용)/편집·삭제(선택 시 활성·무동작)/excel(표시 전용)/refresh |

## 불변 계약

- 생성·수정·삭제 확정은 fixture를 변경하지 않는다(Q1). 저장 성공을 가장하는 메시지 금지(FR-019)
- setTimeout·가짜 네트워크 요청 금지(FR-028)
- Figma 임시 asset URL 참조 금지 — OpenStack 아이콘은 커밋된 로컬 asset만(R-08)
- innogrid-ui 미문서화 export 사용 금지(constitution I)
- CIDR·IP 형식/중복/범위 검증을 임의로 추가하지 않는다(FR-017 — 필수 입력 여부만)
- 할당된 자원 링크는 스타일만, 클릭 이동 없음(Q3)
