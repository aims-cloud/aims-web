import accessIcon from '../../../shared/assets/icons/menu/access.svg'
import assetIcon from '../../../shared/assets/icons/menu/asset.svg'
import dashboardIcon from '../../../shared/assets/icons/menu/dashboard.svg'
import diagnosticsIcon from '../../../shared/assets/icons/menu/diagnostics.svg'
import networkIcon from '../../../shared/assets/icons/menu/network.svg'
import observabilityIcon from '../../../shared/assets/icons/menu/observability.svg'
import topologyIcon from '../../../shared/assets/icons/menu/topology.svg'
import type { MenuItem } from '../types/menu'

/**
 * Figma LNB(PuiZBVgfA7nUCKunjFessY, 14:179909, `property1=CMP`)에 정의된 메뉴 트리.
 *
 * 전체 매핑: specs/002-layout-redesign/contracts/routes.md
 * 1depth 8개, 2depth 22개. 3depth는 이 디자인에 없다(research R-002).
 *
 * `children`이 있는 항목은 그룹이며 라우트를 갖지 않는다 — 자식 경로의
 * 접두어 역할만 한다(research R-004).
 *
 * Openstack variant(14:179632)의 메뉴는 포함하지 않는다. 해당 variant의
 * `네트워크`·`스토리지`·`시스템/인프라`가 Figma에서 접힌 상태로 그려져
 * 하위 항목을 확인할 수 없다(research R-012-1).
 */
export const menuTree: MenuItem[] = [
  {
    path: '/dashboard',
    label: '대시보드',
    depth: 1,
    icon: dashboardIcon,
    children: [
      { path: '/dashboard/infrastructure', label: '인프라 대시보드', depth: 2 },
      { path: '/dashboard/gpu', label: 'GPU 대시보드', depth: 2 },
      { path: '/dashboard/npu', label: 'NPU 대시보드', depth: 2 },
    ],
  },
  {
    path: '/topology',
    label: '토폴로지',
    depth: 1,
    icon: topologyIcon,
    children: [
      { path: '/topology/integrated', label: '통합 토폴로지', depth: 2 },
      { path: '/topology/virtual-server-group', label: '가상서버 그룹', depth: 2 },
    ],
  },
  {
    path: '/network',
    label: '네트워크',
    depth: 1,
    icon: networkIcon,
    children: [
      // { path: '/network/topology', label: '토폴로지 관리', depth: 2 },
      { path: '/network/zone', label: '네트워크 구역', depth: 2 },
      { path: '/network/subnet', label: '서브넷', depth: 2 },
      { path: '/network/ip-address', label: 'IP주소', depth: 2 },
    ],
  },
  {
    path: '/observability',
    label: '관측',
    depth: 1,
    icon: observabilityIcon,
    children: [
      { path: '/observability/resource-explorer', label: '자원 탐색기', depth: 2 },
      { path: '/observability/alarm', label: '알람', depth: 2 },
      { path: '/observability/log', label: '로그 관리', depth: 2 },
    ],
  },
  // {
  //   path: '/report',
  //   label: '보고서',
  //   depth: 1,
  //   icon: reportIcon,
  //   children: [
  //     { path: '/report/integrated', label: '통합 보고서', depth: 2 },
  //     { path: '/report/resource-usage', label: '리소스 사용률', depth: 2 },
  //   ],
  // },
  // {
  //   path: '/billing',
  //   label: '미터링/빌링',
  //   depth: 1,
  //   icon: billingIcon,
  //   children: [
  //     { path: '/billing/price-policy', label: '가격 정책', depth: 2 },
  //     { path: '/billing/charge', label: '청구 금액', depth: 2 },
  //     { path: '/billing/usage-amount', label: '이용 금액 현황', depth: 2 },
  //   ],
  // },
  {
    path: '/diagnostics',
    label: '지능형 예측 진단',
    depth: 1,
    icon: diagnosticsIcon,
    children: [
      { path: '/diagnostics/scheduler', label: '스케줄러', depth: 2 },
      { path: '/diagnostics/resource-optimization', label: '자원 최적화 진단', depth: 2 },
    ],
  },
  {
    path: '/asset',
    label: '자산 관리',
    depth: 1,
    icon: assetIcon,
    children: [
      { path: '/asset/rack-layout', label: '랙실장도', depth: 2 },
      { path: '/asset/physical', label: '물리 자산', depth: 2 },
      { path: '/asset/virtual', label: '가상화 자산', depth: 2 },
    ],
  },
  // 권한 관리 (specs/027-permission-management contracts/ui-contract.md §1).
  // Figma LNB에 없는 메뉴라 아이콘은 신규 자산(ACCESS-API-UI-DIFF-014). 순서: 사용자 → 권한 → 역할(사용자 지정).
  {
    path: '/access',
    label: '권한 관리',
    depth: 1,
    icon: accessIcon,
    children: [
      { path: '/access/users', label: '사용자', depth: 2 },
      { path: '/access/permissions', label: '권한', depth: 2 },
      { path: '/access/roles', label: '역할', depth: 2 },
    ],
  },
]

/**
 * 라우트 생성용 리프 목록.
 *
 * 라우터는 이 목록으로 라우트를 만든다 — 메뉴와 라우트를 따로 관리하면
 * 활성 표시가 조용히 어긋난다(contracts/routes.md).
 */
export function flattenLeafItems(items: MenuItem[] = menuTree): MenuItem[] {
  return items.flatMap((item) =>
    item.children ? flattenLeafItems(item.children) : [item],
  )
}
