# Contract: 메뉴 ↔ 라우트 매핑

**Source of Truth**: Figma `PuiZBVgfA7nUCKunjFessY` node `14:179909`, variant `property1 = CMP` (2026-09-30 재확인: `591:78892`의 보이는 항목과 동일 — research R-015-2)

**현재 구현 메모(2026-09-30)**: 아래 표는 002 작성 시점의 Figma 전량이다. 이후 스펙(003~027)의 사용자 결정으로 `menuTree.ts`는 `보고서`·`미터링/빌링`·`네트워크 > 토폴로지 관리`를 주석 처리하고 `권한 관리`를 추가한 상태다. 플랫폼 전환 증분은 **CMP 트리를 변경하지 않는다**(FR-026).

경로 규칙(FR-022): 메뉴 계층을 그대로 반영한 소문자 하이픈 영문. 1depth는 그룹이므로 라우트를 등록하지 않고 접두어 역할만 한다.

`menuTree.ts`와 이 표가 어긋나면 선택 상태 표시가 조용히 실패한다 — 변경 시 양쪽을 함께 고친다.

## 1depth 그룹 (라우트 없음)

| # | 라벨 | 경로 접두어 | 아이콘 노드 |
|---|---|---|---|
| 1 | 대시보드 | `/dashboard` | `1:10911` |
| 2 | 토폴로지 | `/topology` | `I1:6572;4772:54282` |
| 3 | 네트워크 | `/network` | `I1:6577;4772:54282` |
| 4 | 관측 | `/observability` | `I1:6592;4772:54282` |
| 5 | 보고서 | `/report` | `I1:6609;4772:54282` |
| 6 | 미터링/빌링 | `/billing` | `I1:6610;4772:54282` |
| 7 | 지능형 예측 진단 | `/diagnostics` | `I1:6617;4772:54282` |
| 8 | 자산 관리 | `/asset` | `I1:6621;4772:54282` |

## 2depth leaf (라우트 22개)

| # | 그룹 | 라벨 | 경로 | Figma 노드 |
|---|---|---|---|---|
| 1 | 대시보드 | 인프라 대시보드 | `/dashboard/infrastructure` | `1:6561` |
| 2 | 대시보드 | GPU 대시보드 | `/dashboard/gpu` | `1:6562` |
| 3 | 대시보드 | NPU 대시보드 | `/dashboard/npu` | `1:6568` |
| 4 | 토폴로지 | 통합 토폴로지 | `/topology/integrated` | `1:7173` |
| 5 | 토폴로지 | 가상서버 그룹 | `/topology/virtual-server-group` | `1:7174` |
| 6 | 네트워크 | 토폴로지 관리 | `/network/topology` | `1:6579` |
| 7 | 네트워크 | 네트워크 구역 | `/network/zone` | `1:6580` |
| 8 | 네트워크 | 서브넷 | `/network/subnet` | `1:7098` |
| 9 | 네트워크 | IP주소 | `/network/ip-address` | `1:7102` |
| 10 | 관측 | 자원 탐색기 | `/observability/resource-explorer` | `1:6588` |
| 11 | 관측 | 알람 | `/observability/alarm` | `1:6589` |
| 12 | 관측 | 로그 관리 | `/observability/log` | `1:7120` |
| 13 | 보고서 | 통합 보고서 | `/report/integrated` | `1:7213` |
| 14 | 보고서 | 리소스 사용률 | `/report/resource-usage` | `1:7214` |
| 15 | 미터링/빌링 | 가격 정책 | `/billing/price-policy` | `1:6594` |
| 16 | 미터링/빌링 | 청구 금액 | `/billing/charge` | `1:6600` |
| 17 | 미터링/빌링 | 이용 금액 현황 | `/billing/usage-amount` | `1:6601` |
| 18 | 지능형 예측 진단 | 스케줄러 | `/diagnostics/scheduler` | `1:7253` |
| 19 | 지능형 예측 진단 | 자원 최적화 진단 | `/diagnostics/resource-optimization` | `1:7254` |
| 20 | 자산 관리 | 랙실장도 | `/asset/rack-layout` | `1:7233` |
| 21 | 자산 관리 | 물리 자산 | `/asset/physical` | `1:7234` |
| 22 | 자산 관리 | 가상화 자산 | `/asset/virtual` | `1:7235` |
| 23 | 권한 관리 | 사용자 | `/access/users` | — (Figma 없음, specs/027) |
| 24 | 권한 관리 | 권한 | `/access/permissions` | — (Figma 없음, specs/027) |
| 25 | 권한 관리 | 역할 | `/access/roles` | — (Figma 없음, specs/027) |

권한 관리 상세(메뉴 리프 아님, 수동 등록 — specs/027 ui-contract §1): `/access/users/:userId`, `/access/roles/:roleId`

## 라우터 규칙

- 모든 leaf 라우트는 `AppLayout`의 자식으로 등록한다. 셸이 언마운트되지 않아야 Navigation 상태가 보존된다(FR-003).
- `index` 라우트(`/`)는 리다이렉트하지 않는다 — Figma에 기본 진입 화면 정의가 없다.
- `*` 폴백도 `AppLayout` 안에서 렌더한다. 선택 상태 없이 레이아웃이 정상 동작해야 한다(FR-014).
- 이번 범위의 모든 라우트는 `PlaceholderPage`를 렌더한다(페이지 콘텐츠는 범위 외).

## 범위 제외 → 증분으로 대체 (2026-09-30)

~~Openstack variant의 메뉴는 포함하지 않는다. 플랫폼 전환 동작 자체도 범위 외다.~~ 아래 「Openstack 플랫폼」 절로 대체한다(spec FR-023~FR-035, research R-015).

---

# Openstack 플랫폼 (증분 2026-09-30)

**Source of Truth**: Figma `PuiZBVgfA7nUCKunjFessY` node `591:78943` (`LNB_AIMSCloud / Property 1=Openstack`). **보이는 레이어만** 사용한다. hidden 프레임(`591:78957`, `591:78965`, `591:78948`, `591:78963`)은 근거로 쓰지 않는다(research R-015-3).

경로 규칙: 플랫폼 접두어 `/openstack` + FR-022(메뉴 계층을 반영한 소문자 하이픈 영문). 접두어가 곧 플랫폼 판정 기준이다(FR-027) — CMP 경로는 어떤 것도 `/openstack`으로 시작하지 않는다.

## 플랫폼 루트

| 경로 | element | handle | 비고 |
|---|---|---|---|
| `/openstack` | 미구현 안내 자리표시 | 없음 | 전환 UI에서 Openstack 선택 시 진입 경로(FR-028). 선택 메뉴 없음. 기본 리프로 리다이렉트하지 않는다(Figma에 정의 없음, R-015-9-5) |
| `/openstack/*` | 미구현 안내 자리표시 | 없음 | Openstack 폴백. Openstack 메뉴 유지, 선택 없음 |

## 1depth 그룹 (라우트 없음)

| # | 라벨 | 경로 접두어 | Figma 노드 | 아이콘 노드 | 아이콘 자산 | 하위 |
|---|---|---|---|---|---|---|
| 1 | 컴퓨트 | `/openstack/compute` | `591:78949` | `I591:78949;4772:54290` | 신규 `menu/compute.svg` | 6 leaf |
| 2 | 네트워크 | `/openstack/network` | `591:78961` | `I591:78961;4772:54282` | 기존 `menu/network.svg` 재사용(path 데이터 동일 확인) | 2 leaf (2026-10-12 specs/031에서 갱신) |
| 3 | 스토리지 | `/openstack/storage` | `591:78962` | `I591:78962;4772:54282` | 신규 `menu/storage.svg` | **없음 — 빈 그룹** |
| 4 | 시스템 / 인프라 | `/openstack/system-infra` | `591:78964` | `I591:78964;4772:54282` | 신규 `menu/system-infra.svg` | **없음 — 빈 그룹** |

빈 그룹(`children: []`)은 chevron을 가진 그룹으로 렌더되고 라우트를 만들지 않는다(data-model 9). 하위가 Figma에 공개되면 이 표에 행을 추가하고 FR-020 절차로 차이를 기록한다.

## 2depth leaf (라우트 6개)

| # | 그룹 | 라벨 | 경로 | Figma 노드 | element |
|---|---|---|---|---|---|
| 1 | 컴퓨트 | 가상서버 | `/openstack/compute/virtual-server` | `591:78951` | **구현 — specs/028** (`OpenstackVirtualServerPage`, handle `['OPENSTACK','컴퓨트','가상서버']`/`가상서버`). 상세 `/openstack/compute/virtual-server/:serverId` → `OpenstackVirtualServerDetailPage`, handle `[…,'상세']` |
| 2 | 컴퓨트 | 하이퍼바이저(노드) | `/openstack/compute/hypervisor` | `591:78952` | 미구현 안내 자리표시 |
| 3 | 컴퓨트 | 호스트 집합 | `/openstack/compute/host-aggregate` | `591:78953` | 미구현 안내 자리표시 |
| 4 | 컴퓨트 | 사양 | `/openstack/compute/flavor` | `591:78954` | **구현 — specs/029** (`OpenstackFlavorPage`, handle `['OPENSTACK','컴퓨트','사양']`/`사양`). 상세 `/openstack/compute/flavor/:flavorId` → `OpenstackFlavorDetailPage`, handle `[…,'상세']`/`사양 상세` |
| 5 | 컴퓨트 | 이미지 | `/openstack/compute/image` | `591:78955` | **구현 — specs/030** (`OpenstackImagePage`, handle `['OPENSTACK','컴퓨트','이미지']`/`이미지`). 상세 `/openstack/compute/image/:imageId` → `OpenstackImageDetailPage`, handle `[…,'상세']`/`이미지 상세` |
| 6 | 컴퓨트 | 키페어 | `/openstack/compute/keypair` | `591:78956` | 미구현 안내 자리표시 |
| 7 | 네트워크 | 보안 그룹 | `/openstack/network/security-groups` | — (Figma 섹션 611:21709) | **구현 — specs/031** (`OpenstackSecurityGroupPage`, handle `['OPENSTACK','네트워크','보안 그룹']`/`보안 그룹`). 상세 `/openstack/network/security-groups/:securityGroupId` → `OpenstackSecurityGroupDetailPage`, handle `[…,'상세']`/`보안 그룹 상세` |
| 8 | 네트워크 | 유동 IP | `/openstack/network/floating-ips` | — (Figma 섹션 611:24924) | **구현 — specs/032** (`OpenstackFloatingIpPage`, handle `['OPENSTACK','네트워크','유동 IP']`/`유동 IP`). 상세 `/openstack/network/floating-ips/:floatingIpId` → `OpenstackFloatingIpDetailPage`, handle `[…,'상세']`/`유동 IP 상세` |

경로 영문명은 OpenStack 공식 용어(Hypervisor·Host Aggregate·Flavor·Image·Key Pair)를 FR-022 형식으로 옮긴 것이다. Figma 키페어 행의 선택 상태는 표현 예시이며 기본 진입 지정이 아니다(R-015-3).

## Openstack 라우터 규칙

- Openstack 리프 라우트는 `flattenLeafItems(openstackMenuTree)`로 파생한다(CMP와 같은 구조, R-011).
- **CMP `pageElements`를 조회하지 않는다.** 구현된 CMP 페이지를 연결하면 SC-012 위반이다. Openstack 화면은 전용 맵 `openstackPageElements`·`openstackPageHandles`(router.tsx)에만 등록하고, 맵에 없는 리프는 미구현 안내 자리표시를 렌더한다(FR-032 — 2026-10-02 specs/028 R-01로 예외 규칙 추가).
- **handle은 화면 Figma가 확인된 리프에만 부여한다**(FR-033). 028 가상서버에서 breadcrumb 첫 요소 표기를 Figma 606:179133 원문대로 **`OPENSTACK`**으로 확정했다. 나머지 리프는 handle 없음 유지.
- (기록) 코드 `openstackMenuTree.ts`의 리프(컴퓨트: 가상서버·사양·이미지 / 네트워크: 보안 그룹·유동 IP / 스토리지: 볼륨)와 위 표가 일부 어긋나 있다. 028은 가상서버 행, 031(2026-10-12)은 네트워크 그룹·보안 그룹·유동 IP 행을 갱신했다. 032(2026-10-12)는 유동 IP 행을 구현 상태로 갱신했다. 스토리지(볼륨) 정합은 별도 작업으로 남긴다.
- 모든 Openstack 라우트는 CMP와 같은 `RequireAuth > AuthenticatedShell` 아래에 둔다 — 보호 라우트이며 Navigation 상태가 보존된다(FR-003, FR-035).

## 플랫폼 판정·진입 (FR-027, FR-028)

| 현재 경로 | 플랫폼 | Navigation 트리 |
|---|---|---|
| `/openstack`, `/openstack/...` | openstack | `openstackMenuTree` |
| 그 외 전부 (`/`, `/dashboard/gpu`, `/access/users/:id`, 미정의 경로 포함) | cmp | 기존 `menuTree` |

| 전환 UI 선택 | 이동 |
|---|---|
| CMP (현재 openstack) | `/` → 기존 index 리다이렉트 `/dashboard/gpu` |
| Openstack (현재 cmp) | `/openstack` |
| 현재 플랫폼 재선택 | 이동 없음 |

