import assetIcon from '../../../shared/assets/icons/menu/asset.svg'
import billingIcon from '../../../shared/assets/icons/menu/billing.svg'
import boardIcon from '../../../shared/assets/icons/menu/board.svg'
import dashboardIcon from '../../../shared/assets/icons/menu/dashboard.svg'
import diagnosticsIcon from '../../../shared/assets/icons/menu/diagnostics.svg'
import historyIcon from '../../../shared/assets/icons/menu/history.svg'
import networkIcon from '../../../shared/assets/icons/menu/network.svg'
import observabilityIcon from '../../../shared/assets/icons/menu/observability.svg'
import permissionIcon from '../../../shared/assets/icons/menu/permission.svg'
import reportIcon from '../../../shared/assets/icons/menu/report.svg'
import requestIcon from '../../../shared/assets/icons/menu/request.svg'
import storageIcon from '../../../shared/assets/icons/menu/storage.svg'
import systemIcon from '../../../shared/assets/icons/menu/system.svg'
import topologyIcon from '../../../shared/assets/icons/menu/topology.svg'
import type { MenuItem } from '../types/menu'

/**
 * Figma Navigation(4784-59106)에 정의된 메뉴 트리.
 *
 * 전체 매핑: specs/001-common-layout/contracts/routes.md
 * 1depth 14개, 2depth 49개, 3depth 16개, 리프 60개.
 *
 * `children`이 있는 항목은 그룹이며 라우트를 갖지 않는다(research.md R-005).
 */
export const menuTree: MenuItem[] = [
  {
    path: '/dashboard',
    label: '대시보드',
    depth: 1,
    icon: dashboardIcon,
    children: [
      { path: '/dashboard/user', label: '사용자 대시보드', depth: 2 },
      {
        path: '/dashboard/compute',
        label: '컴퓨트',
        depth: 2,
        children: [
          { path: '/dashboard/compute/node', label: '노드', depth: 3 },
          { path: '/dashboard/compute/virtual-server', label: '가상 서버', depth: 3 },
          { path: '/dashboard/compute/infrastructure', label: '인프라', depth: 3 },
          { path: '/dashboard/compute/gpu', label: 'GPU', depth: 3 },
        ],
      },
      {
        path: '/dashboard/network',
        label: '네트워크',
        depth: 2,
        children: [
          { path: '/dashboard/network/overlay', label: '오버레이 대시보드', depth: 3 },
          { path: '/dashboard/network/underlay', label: '언더레이 대시보드', depth: 3 },
        ],
      },
    ],
  },
  {
    path: '/topology',
    label: '토폴로지',
    depth: 1,
    icon: topologyIcon,
    children: [
      { path: '/topology/network', label: '네트워크', depth: 2 },
      { path: '/topology/infrastructure', label: '인프라', depth: 2 },
      { path: '/topology/virtual-server-group', label: '가상 서버 그룹', depth: 2 },
    ],
  },
  {
    path: '/network',
    label: '네트워크',
    depth: 1,
    icon: networkIcon,
    children: [
      { path: '/network/topology', label: '토폴로지 관리', depth: 2 },
      { path: '/network/ip-pool', label: 'IP POOL 관리', depth: 2 },
      {
        path: '/network/ip-address',
        label: 'IP 주소 관리',
        depth: 2,
        children: [
          { path: '/network/ip-address/zone', label: '네트워크 구역', depth: 3 },
          { path: '/network/ip-address/subnet', label: '서브넷', depth: 3 },
          { path: '/network/ip-address/address', label: 'IP 주소', depth: 3 },
        ],
      },
    ],
  },
  {
    path: '/storage',
    label: '스토리지',
    depth: 1,
    icon: storageIcon,
    children: [
      { path: '/storage/dashboard', label: '대시보드', depth: 2 },
      {
        path: '/storage/san-switch',
        label: 'SAN Switch',
        depth: 2,
        children: [{ path: '/storage/san-switch/sfp-history', label: 'SFP 이력', depth: 3 }],
      },
    ],
  },
  {
    path: '/observability',
    label: '관측',
    depth: 1,
    icon: observabilityIcon,
    children: [
      {
        path: '/observability/dashboard',
        label: '대시보드',
        depth: 2,
        children: [
          { path: '/observability/dashboard/platform', label: '플랫폼 현황', depth: 3 },
          { path: '/observability/dashboard/role', label: '역할 현황', depth: 3 },
          { path: '/observability/dashboard/gpu-operation', label: 'GPU 운영', depth: 3 },
          { path: '/observability/dashboard/gpu-usage', label: 'GPU 사용', depth: 3 },
        ],
      },
      { path: '/observability/resource-explorer', label: '자원 탐색기', depth: 2 },
      { path: '/observability/alarm', label: '알람', depth: 2 },
      { path: '/observability/resource-usage', label: '리소스 사용률', depth: 2 },
      { path: '/observability/log-explorer', label: '로그 탐색기', depth: 2 },
      { path: '/observability/system-log', label: '시스템 로그', depth: 2 },
    ],
  },
  {
    path: '/history',
    label: '이력 관리',
    depth: 1,
    icon: historyIcon,
    children: [
      { path: '/history/activity', label: '행위 이력', depth: 2 },
      { path: '/history/alarm-delivery', label: '알람 전송 이력', depth: 2 },
    ],
  },
  { path: '/report', label: '통합 보고서', depth: 1, icon: reportIcon },
  {
    path: '/billing',
    label: '미터링/빌링',
    depth: 1,
    icon: billingIcon,
    children: [
      { path: '/billing/virtual-server', label: '가상 서버', depth: 2 },
      { path: '/billing/virtual-server-mapping', label: '가상 서버 사용자 매핑', depth: 2 },
      { path: '/billing/pricing-policy', label: '가격 정책', depth: 2 },
      { path: '/billing/charge', label: '청구 금액', depth: 2 },
      { path: '/billing/usage', label: '이용 금액 현황', depth: 2 },
    ],
  },
  {
    path: '/predictive-diagnostics',
    label: '지능형 예측 진단',
    depth: 1,
    icon: diagnosticsIcon,
    children: [
      {
        path: '/predictive-diagnostics/infrastructure-expansion',
        label: '인프라 증설',
        depth: 2,
      },
      { path: '/predictive-diagnostics/vm-resource', label: 'VM 자원', depth: 2 },
    ],
  },
  {
    path: '/asset',
    label: '자산 관리',
    depth: 1,
    icon: assetIcon,
    children: [
      { path: '/asset/rack-layout', label: '랙 실장도', depth: 2 },
      { path: '/asset/physical', label: '물리 자산', depth: 2 },
      { path: '/asset/virtual', label: '가상화 자산', depth: 2 },
    ],
  },
  {
    path: '/request',
    label: '신청서 관리',
    depth: 1,
    icon: requestIcon,
    children: [
      { path: '/request/new', label: '신청서 작성', depth: 2 },
      { path: '/request/my', label: '내 신청서', depth: 2 },
      { path: '/request/approval', label: '결재', depth: 2 },
    ],
  },
  {
    path: '/permission',
    label: '권한 관리',
    depth: 1,
    icon: permissionIcon,
    children: [
      { path: '/permission/organization', label: '조직도', depth: 2 },
      { path: '/permission/user', label: '사용자', depth: 2 },
      { path: '/permission/permission', label: '권한', depth: 2 },
      { path: '/permission/role', label: '역할', depth: 2 },
      {
        path: '/permission/resource',
        label: '자원 권한',
        depth: 2,
        children: [
          { path: '/permission/resource/by-user', label: '사용자별 권한', depth: 3 },
          { path: '/permission/resource/by-resource', label: '자원별 권한', depth: 3 },
        ],
      },
    ],
  },
  {
    path: '/board',
    label: '게시판',
    depth: 1,
    icon: boardIcon,
    children: [
      { path: '/board/notice', label: '공지사항', depth: 2 },
      { path: '/board/faq', label: 'FAQ', depth: 2 },
      { path: '/board/archive', label: '자료실', depth: 2 },
    ],
  },
  {
    path: '/system',
    label: '시스템 관리',
    depth: 1,
    icon: systemIcon,
    children: [
      { path: '/system/integration', label: '연동', depth: 2 },
      { path: '/system/agent-manager', label: '에이전트 매니저', depth: 2 },
      { path: '/system/intelligence', label: '지능형', depth: 2 },
      { path: '/system/scheduler', label: '스케줄러', depth: 2 },
      { path: '/system/catalog', label: '카탈로그', depth: 2 },
      { path: '/system/tag', label: '태그', depth: 2 },
      { path: '/system/common-code', label: '공통 코드', depth: 2 },
      { path: '/system/logo', label: '로고', depth: 2 },
      { path: '/system/job-alarm', label: '작업 알람', depth: 2 },
    ],
  },
]

/**
 * 하위 항목이 없는(= 라우트를 갖는) 메뉴 항목만 평탄화해 반환한다.
 *
 * `menuTree`와 라우터의 리프 경로가 어긋나면 활성 표시가 조용히 실패하므로,
 * 라우트 배열은 반드시 이 헬퍼에서 파생시킨다.
 */
export function flattenLeafItems(items: MenuItem[] = menuTree): MenuItem[] {
  return items.flatMap((item) =>
    item.children ? flattenLeafItems(item.children) : [item],
  )
}
