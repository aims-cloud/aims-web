# Contract: 라우트 및 메뉴 트리

**출처**: Figma Navigation `4784-59106` (`LNB_Tabcloudit`, node `4784:58766`)

경로 슬러그는 R-006 규칙(영문 kebab-case, 메뉴 계층 = URL 계층)에 따른 **제안값**이다. Figma는 메뉴 텍스트만 정의하며 URL을 정의하지 않는다.

## 규칙

- 하위 항목이 있는 메뉴는 **라우트를 갖지 않는다**(R-005). 표의 `경로` 칸은 자식 경로의 접두어일 뿐이다. `그룹` 표시가 이에 해당한다.
- 리프 항목만 `<Route>`로 등록되며 모두 `PlaceholderPage`를 렌더링한다(FR-013).
- 루트 `/` 진입 시 어떤 메뉴도 선택되지 않는다(spec Edge Cases). 리다이렉트하지 않는다 — Figma에 기본 진입 화면 정의가 없다.
- 정의되지 않은 경로도 AppLayout 안에서 `PlaceholderPage`를 렌더링하며 활성 메뉴는 없다.

## 메뉴 트리

1depth 14개. `—` 접두는 3depth를 뜻한다.

| depth | 메뉴명 | 경로 |
|---|---|---|
| 1 | 대시보드 | 그룹 `/dashboard` |
| 2 | 사용자 대시보드 | `/dashboard/user` |
| 2 | 컴퓨트 | 그룹 `/dashboard/compute` |
| 3 | — 노드 | `/dashboard/compute/node` |
| 3 | — 가상 서버 | `/dashboard/compute/virtual-server` |
| 3 | — 인프라 | `/dashboard/compute/infrastructure` |
| 3 | — GPU | `/dashboard/compute/gpu` |
| 2 | 네트워크 | 그룹 `/dashboard/network` |
| 3 | — 오버레이 대시보드 | `/dashboard/network/overlay` |
| 3 | — 언더레이 대시보드 | `/dashboard/network/underlay` |
| 1 | 토폴로지 | 그룹 `/topology` |
| 2 | 네트워크 | `/topology/network` |
| 2 | 인프라 | `/topology/infrastructure` |
| 2 | 가상 서버 그룹 | `/topology/virtual-server-group` |
| 1 | 네트워크 | 그룹 `/network` |
| 2 | 토폴로지 관리 | `/network/topology` |
| 2 | IP POOL 관리 | `/network/ip-pool` |
| 2 | IP 주소 관리 | 그룹 `/network/ip-address` |
| 3 | — 네트워크 구역 | `/network/ip-address/zone` |
| 3 | — 서브넷 | `/network/ip-address/subnet` |
| 3 | — IP 주소 | `/network/ip-address/address` |
| 1 | 스토리지 | 그룹 `/storage` |
| 2 | 대시보드 | `/storage/dashboard` |
| 2 | SAN Switch | 그룹 `/storage/san-switch` |
| 3 | — SFP 이력 | `/storage/san-switch/sfp-history` |
| 1 | 관측 | 그룹 `/observability` |
| 2 | 대시보드 | 그룹 `/observability/dashboard` |
| 3 | — 플랫폼 현황 | `/observability/dashboard/platform` |
| 3 | — 역할 현황 | `/observability/dashboard/role` |
| 3 | — GPU 운영 | `/observability/dashboard/gpu-operation` |
| 3 | — GPU 사용 | `/observability/dashboard/gpu-usage` |
| 2 | 자원 탐색기 | `/observability/resource-explorer` |
| 2 | 알람 | `/observability/alarm` |
| 2 | 리소스 사용률 | `/observability/resource-usage` |
| 2 | 로그 탐색기 | `/observability/log-explorer` |
| 2 | 시스템 로그 | `/observability/system-log` |
| 1 | 이력 관리 | 그룹 `/history` |
| 2 | 행위 이력 | `/history/activity` |
| 2 | 알람 전송 이력 | `/history/alarm-delivery` |
| 1 | 통합 보고서 | `/report` *(하위 없는 1depth 리프)* |
| 1 | 미터링/빌링 | 그룹 `/billing` |
| 2 | 가상 서버 | `/billing/virtual-server` |
| 2 | 가상 서버 사용자 매핑 | `/billing/virtual-server-mapping` |
| 2 | 가격 정책 | `/billing/pricing-policy` |
| 2 | 청구 금액 | `/billing/charge` |
| 2 | 이용 금액 현황 | `/billing/usage` |
| 1 | 지능형 예측 진단 | 그룹 `/predictive-diagnostics` |
| 2 | 인프라 증설 | `/predictive-diagnostics/infrastructure-expansion` |
| 2 | VM 자원 | `/predictive-diagnostics/vm-resource` |
| 1 | 자산 관리 | 그룹 `/asset` |
| 2 | 랙 실장도 | `/asset/rack-layout` |
| 2 | 물리 자산 | `/asset/physical` |
| 2 | 가상화 자산 | `/asset/virtual` |
| 1 | 신청서 관리 | 그룹 `/request` |
| 2 | 신청서 작성 | `/request/new` |
| 2 | 내 신청서 | `/request/my` |
| 2 | 결재 | `/request/approval` |
| 1 | 권한 관리 | 그룹 `/permission` |
| 2 | 조직도 | `/permission/organization` |
| 2 | 사용자 | `/permission/user` |
| 2 | 권한 | `/permission/permission` |
| 2 | 역할 | `/permission/role` |
| 2 | 자원 권한 | 그룹 `/permission/resource` |
| 3 | — 사용자별 권한 | `/permission/resource/by-user` |
| 3 | — 자원별 권한 | `/permission/resource/by-resource` |
| 1 | 게시판 | 그룹 `/board` |
| 2 | 공지사항 | `/board/notice` |
| 2 | FAQ | `/board/faq` |
| 2 | 자료실 | `/board/archive` |
| 1 | 시스템 관리 | 그룹 `/system` |
| 2 | 연동 | `/system/integration` |
| 2 | 에이전트 매니저 | `/system/agent-manager` |
| 2 | 지능형 | `/system/intelligence` |
| 2 | 스케줄러 | `/system/scheduler` |
| 2 | 카탈로그 | `/system/catalog` |
| 2 | 태그 | `/system/tag` |
| 2 | 공통 코드 | `/system/common-code` |
| 2 | 로고 | `/system/logo` |
| 2 | 작업 알람 | `/system/job-alarm` |

**집계**: 1depth 14개(그룹 13 + 리프 1), 2depth 49개(그룹 6 + 리프 43), 3depth 16개(전부 리프). 그룹 19개, 등록되는 리프 라우트 **60개**, 전체 항목 79개.

## 주의: 중복 메뉴명

동일한 텍스트가 서로 다른 위치에 나타난다 — `네트워크`(1depth 및 `대시보드`/`토폴로지` 하위), `인프라`, `대시보드`, `가상 서버`, `권한`. 메뉴 항목의 식별자는 **표시 텍스트가 아니라 전체 경로**여야 한다. React `key`에도 경로를 사용한다.
