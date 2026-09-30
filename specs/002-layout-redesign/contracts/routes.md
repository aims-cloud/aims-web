# Contract: 메뉴 ↔ 라우트 매핑

**Source of Truth**: Figma `PuiZBVgfA7nUCKunjFessY` node `14:179909`, variant `property1 = CMP`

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

## 범위 제외

Openstack variant(`14:179632`)의 메뉴는 포함하지 않는다. `네트워크`·`스토리지`·`시스템/인프라`의 하위 항목이 Figma에서 접힌 상태여서 확인할 수 없다(research R-012-1). 플랫폼 전환 동작 자체도 범위 외다.
