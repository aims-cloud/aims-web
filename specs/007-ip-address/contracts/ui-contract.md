# UI Contract: IP 주소 관리

내부 세부는 [plan.md](../plan.md)·[data-model.md](../data-model.md) 참조.

## 라우트 계약

| 경로 | 페이지 | handle (AppRouteHandle) | 진입 |
|---|---|---|---|
| `/network/ip-address` | IpAddressPage | `breadcrumb: ['CMP','네트워크','IP주소']`, `title: 'IP주소'` | LNB 메뉴(리프 기존재 — menuTree 수정 없음) |
| `/network/ip-address/:ipId` | IpAddressDetailPage | `breadcrumb: ['CMP','네트워크','IP주소','상세']`, `title: 'IP 주소 상세'` | 하단 패널 "상세 보기" / 직접 URL |

- `:ipId` 미존재 → 안내 + 목록 링크(FR-022). 직접 URL·새로고침 지원
- **나가는 링크**: 구역 셀 → `/network/zone/:zoneId`(005), 서브넷 셀 → `/network/subnet/:subnetId`(006) — 행 선택·작업 대상 미유발(FR-003)

## 모듈 의존 계약 (R-01/R-02)

- `features/ip-address` → 다른 feature import **금지** (구역·서브넷 옵션은 페이지가 주입)
- `pages/SubnetDetailPage` → `features/ip-address`(IP 탭 — 이관 후), `pages/IpAddressPage` → `features/network-zone`·`features/subnet`(옵션 계산용 fixture)
- openstack.png는 `shared/assets/`로 승격 — subnet·ip-address 공용

## Feature 공개 컴포넌트 계약 (pages → features/ip-address)

| 컴포넌트 | Props (요지) | 책임 |
|---|---|---|
| IpAddressToolbar | `selectedCount`, `zoneOptions`, `subnetOptions`(현재 구역분, null=비활성), **`subnetFilter: string \| null`(controlled — 구역 변경 시 페이지가 초기화한 값이 표시에 반영되어야 함, analyze U1)**, `onChangeZoneFilter/SubnetFilter/StatusFilter/SearchColumn`, `onSearch`, `onClickCreate/Edit/Delete/Refresh` | 필터 3종(서브넷은 구역 미선택 시 isDisabled — plan 예외, **서브넷 Select만 controlled**)·버튼 활성 규칙(편집=1건, 삭제=1건+) |
| IpAddressTable | `ipAddresses`(필터 적용분), `searchApplied`, `rowSelection`/`setRowSelection`(다중), `activeRowId`, `onClickRow`, `onClickZone(zoneId)`, `onClickSubnet(subnetId)` | 12컬럼·정렬·페이징·다중 선택+작업 대상 하이라이트·링크 셀(행 클릭 차단) |
| IpAddressBottomPanel | `ipAddress`, `onClickDetail` | 탭 상세/IP 주소/행위 이력(상세만 내용 — 14필드) + 상세 보기 |
| IpAddressFormModal | `mode`, `zoneOptions`, `getSubnetOptions(zoneId)` 또는 `subnetOptionsByZone`, `initialValue?`, `onClose` | 배너·라디오(전환만)·종속 서브넷·IpOctetInput·필수 판정(형식 검증 없음)·확정=onClose |
| IpOctetInput | `value: [string,string,string,string]`, `onChange` | 4옥텟 분할 입력 — 숫자·3자리·포커스 이동만(FR-016) |
| IpStatusBadge | `status: 'allocated'\|'reserved'` | 라벨·색 매핑 단일화(목록·패널·상세 공용) |
| IpAddressDeleteDialog | `targets: IpAddressViewModel[] \| null`, `onClose` | 대상 IP(다중이면 건수) 표기 표준 확인, 닫기만 |
| ActivityLogTable / ActivityLogToolbar | `logs`(필터 적용분), `searchApplied` / 검색·refresh 핸들러 | 8컬럼 텍스트 테이블·작업 버튼 없는 툴바 |
| SubnetIpAddressTable / SubnetIpAddressToolbar | 기존 006 계약 그대로(이관·개명) | 서브넷 상세 IP 탭 전용 |

## 불변 계약

- 생성·편집·삭제 확정은 fixture 불변(Q1). 저장 성공 가장 메시지 금지(FR-019)
- setTimeout·가짜 요청 금지(FR-024). Figma 임시 asset URL 금지(R-10)
- IP 검증은 옥텟 숫자·3자리 제한이 전부 — 0~255·완전성·충돌 검증 코드 금지(FR-016)
- innogrid-ui 미문서화 export 금지 — 예외는 Select `isDisabled` 1건(plan Complexity Tracking에 정당화)
- 할당된 자원 링크는 스타일만·이동 없음(승계). 범위 라디오는 전환만·입력 동일(Q3)
