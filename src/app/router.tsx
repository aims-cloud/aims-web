import type { ReactElement } from 'react'
import { Navigate, createBrowserRouter } from 'react-router-dom'
import { flattenLeafItems } from '../features/navigation/model/menuTree'
import { openstackMenuTree } from '../features/navigation/model/openstackMenuTree'
import AlarmPage from '../pages/observability/AlarmPage'
import AlarmPolicyDetailPage from '../pages/observability/AlarmPolicyDetailPage'
import AlarmPolicyWizardPage from '../pages/observability/AlarmPolicyWizardPage'
import CollectServiceWizardPage from '../pages/observability/CollectServiceWizardPage'
import BillingChargeDetailPage from '../pages/billing/BillingChargeDetailPage'
import BillingChargePage from '../pages/billing/BillingChargePage'
import BillingInvoicePage from '../pages/billing/BillingInvoicePage'
import GpuDashboardPage from '../pages/dashboard/GpuDashboardPage'
import IntegratedReportFormPage from '../pages/report/IntegratedReportFormPage'
import IntegratedReportPage from '../pages/report/IntegratedReportPage'
import IntegratedTopologyPage from '../pages/topology/IntegratedTopologyPage'
import IpAddressDetailPage from '../pages/network/IpAddressDetailPage'
import IpAddressPage from '../pages/network/IpAddressPage'
import LogManagementDetailPage from '../pages/observability/LogManagementDetailPage'
import LogManagementPage from '../pages/observability/LogManagementPage'
import NetworkTopologyPage from '../pages/network/NetworkTopologyPage'
import NetworkZoneDetailPage from '../pages/network/NetworkZoneDetailPage'
import NetworkZonePage from '../pages/network/NetworkZonePage'
import PhysicalAssetPage from '../pages/asset/PhysicalAssetPage'
import NotImplementedPage from '../pages/NotImplementedPage'
import PlaceholderPage from '../pages/PlaceholderPage'
import PricePolicyDetailPage from '../pages/billing/PricePolicyDetailPage'
import PricePolicyPage from '../pages/billing/PricePolicyPage'
import RackLayoutPage from '../pages/asset/RackLayoutPage'
import ResourceExplorerPage from '../pages/observability/ResourceExplorerPage'
import ResourceOptimizationPage from '../pages/diagnostics/ResourceOptimizationPage'
import ResourceUsagePage from '../pages/report/ResourceUsagePage'
import SchedulerDetailPage from '../pages/diagnostics/SchedulerDetailPage'
import SchedulerFormPage from '../pages/diagnostics/SchedulerFormPage'
import SchedulerPage from '../pages/diagnostics/SchedulerPage'
import SubnetDetailPage from '../pages/network/SubnetDetailPage'
import SubnetPage from '../pages/network/SubnetPage'
import UsageAmountDetailPage from '../pages/billing/UsageAmountDetailPage'
import UsageAmountPage from '../pages/billing/UsageAmountPage'
import VirtualAssetPage from '../pages/asset/VirtualAssetPage'
import VirtualServerGroupDetailPage from '../pages/topology/VirtualServerGroupDetailPage'
import VirtualServerGroupPage from '../pages/topology/VirtualServerGroupPage'
import VirtualServerNetworkMapPage from '../pages/topology/VirtualServerNetworkMapPage'
import PermissionPage from '../pages/access/PermissionPage'
import RoleDetailPage from '../pages/access/RoleDetailPage'
import RolePage from '../pages/access/RolePage'
import UserDetailPage from '../pages/access/UserDetailPage'
import UserPage from '../pages/access/UserPage'
import OpenstackVirtualServerDetailPage from '../pages/openstack/OpenstackVirtualServerDetailPage'
import OpenstackVirtualServerPage from '../pages/openstack/OpenstackVirtualServerPage'
import OpenstackFlavorDetailPage from '../pages/openstack/OpenstackFlavorDetailPage'
import OpenstackFlavorPage from '../pages/openstack/OpenstackFlavorPage'
import OpenstackImageDetailPage from '../pages/openstack/OpenstackImageDetailPage'
import OpenstackImagePage from '../pages/openstack/OpenstackImagePage'
import OpenstackSecurityGroupDetailPage from '../pages/openstack/OpenstackSecurityGroupDetailPage'
import OpenstackSecurityGroupPage from '../pages/openstack/OpenstackSecurityGroupPage'
import OpenstackFloatingIpDetailPage from '../pages/openstack/OpenstackFloatingIpDetailPage'
import OpenstackFloatingIpPage from '../pages/openstack/OpenstackFloatingIpPage'
import LoginPage from '../pages/auth/LoginPage'
import RequireAuth from '../features/auth/components/RequireAuth'
import type { AppRouteHandle } from '../shared/types/route'
import AuthenticatedShell from './AuthenticatedShell'

/**
 * 라우트는 menuTree의 리프에서 파생시킨다(FR-008, FR-022).
 * 두 목록을 손으로 따로 관리하면 활성 표시가 조용히 어긋난다.
 * 전체 매핑: specs/002-layout-redesign/contracts/routes.md (리프 22개)
 *
 * 그룹 메뉴는 라우트를 갖지 않는다(research.md R-004).
 * 루트 `/`는 리다이렉트하지 않는다 — Figma에 기본 진입 화면 정의가 없다.
 * 정의되지 않은 경로도 AppLayout 안에서 빈 콘텐츠를 렌더링하며,
 * 이때 선택 상태로 표시되는 메뉴는 없다.
 */
/**
 * 구현된 페이지의 경로별 element 매핑. menuTree 파생 구조를 유지한 채
 * 여기에만 한 줄씩 추가한다(specs/003-gpu-dashboard/research.md D-7).
 */
const pageElements: Partial<Record<string, ReactElement>> = {
  '/dashboard/gpu': <GpuDashboardPage />,
  '/network/topology': <NetworkTopologyPage />,
  '/network/zone': <NetworkZonePage />,
  '/network/subnet': <SubnetPage />,
  '/network/ip-address': <IpAddressPage />,
  '/observability/resource-explorer': <ResourceExplorerPage />,
  '/observability/alarm': <AlarmPage />,
  '/observability/log': <LogManagementPage />,
  '/report/integrated': <IntegratedReportPage />,
  '/report/resource-usage': <ResourceUsagePage />,
  '/billing/price-policy': <PricePolicyPage />,
  '/billing/charge': <BillingChargePage />,
  '/billing/usage-amount': <UsageAmountPage />,
  '/diagnostics/scheduler': <SchedulerPage />,
  '/diagnostics/resource-optimization': <ResourceOptimizationPage />,
  '/asset/rack-layout': <RackLayoutPage />,
  '/asset/physical': <PhysicalAssetPage />,
  '/asset/virtual': <VirtualAssetPage />,
  '/topology/virtual-server-group': <VirtualServerGroupPage />,
  '/topology/integrated': <IntegratedTopologyPage />,
  // 권한 관리 (specs/027-permission-management contracts/ui-contract.md §1)
  '/access/users': <UserPage />,
  '/access/permissions': <PermissionPage />,
  '/access/roles': <RolePage />,
}

/**
 * 페이지 헤더(breadcrumb·title). AppLayout이 MainContent 슬롯에 렌더한다
 * (사용자 결정 2026-08-31 — MainContent는 슬롯을 항상 렌더하므로 props로 채운다).
 */
const pageHandles: Partial<Record<string, AppRouteHandle>> = {
  '/dashboard/gpu': { breadcrumb: ['CMP', '대시보드', 'GPU 대시보드'], title: 'GPU 대시보드' },
  '/network/topology': { breadcrumb: ['CMP', '네트워크', '토폴로지 관리'], title: '토폴로지 관리' },
  '/network/zone': { breadcrumb: ['CMP', '네트워크', '네트워크 구역'], title: '네트워크 구역' },
  '/access/users': { breadcrumb: ['CMP', '권한 관리', '사용자'], title: '사용자' },
  '/access/permissions': { breadcrumb: ['CMP', '권한 관리', '권한'], title: '권한' },
  '/access/roles': { breadcrumb: ['CMP', '권한 관리', '역할'], title: '역할' },
  '/network/subnet': { breadcrumb: ['CMP', '네트워크', '서브넷'], title: '서브넷' },
  '/network/ip-address': { breadcrumb: ['CMP', '네트워크', 'IP주소'], title: 'IP주소' },
  '/observability/resource-explorer': {
    breadcrumb: ['CMP', '관측', '자원 탐색기'],
    title: '자원 탐색기',
  },
  '/observability/alarm': { breadcrumb: ['CMP', '관측', '알람'], title: '알람' },
  '/observability/log': { breadcrumb: ['CMP', '관측', '로그 관리'], title: '로그 관리' },
  '/report/integrated': { breadcrumb: ['CMP', '보고서', '통합 보고서'], title: '통합 보고서' },
  '/report/resource-usage': {
    breadcrumb: ['CMP', '보고서', '리소스 사용률'],
    title: '리소스 사용률',
  },
  '/billing/price-policy': { breadcrumb: ['CMP', '미터링/빌링', '가격 정책'], title: '가격 정책' },
  '/billing/charge': { breadcrumb: ['CMP', '미터링/빌링', '청구 금액'], title: '청구 금액' },
  '/billing/usage-amount': {
    breadcrumb: ['CMP', '미터링/빌링', '이용 금액 현황'],
    title: '이용 금액 현황',
  },
  '/diagnostics/scheduler': {
    breadcrumb: ['CMP', '지능형 예측 진단', '스케줄러'],
    title: '스케줄러',
  },
  '/diagnostics/resource-optimization': {
    breadcrumb: ['CMP', '지능형 예측 진단', '자원 최적화 진단'],
    title: '자원 최적화 진단',
  },
  '/asset/rack-layout': { breadcrumb: ['CMP', '자산 관리', '랙실장도'], title: '랙실장도' },
  '/asset/physical': { breadcrumb: ['CMP', '자산 관리', '물리 자산'], title: '물리 자산' },
  '/asset/virtual': { breadcrumb: ['CMP', '자산 관리', '가상화 자산'], title: '가상화 자산' },
  '/topology/virtual-server-group': {
    breadcrumb: ['CMP', '토폴로지', '가상서버 그룹'],
    title: '가상서버 그룹',
  },
  '/topology/integrated': { breadcrumb: ['CMP', '토폴로지', '통합 토폴로지'], title: '통합 토폴로지' },
}

const leafRoutes = flattenLeafItems().map((item) => ({
  // createBrowserRouter의 자식 path는 선행 슬래시를 갖지 않는다.
  path: item.path.slice(1),
  element: pageElements[item.path] ?? <PlaceholderPage />,
  handle: pageHandles[item.path],
}))

/**
 * Openstack 플랫폼 리프 라우트 (specs/002 증분 2026-09-30, contracts/routes.md
 * 「Openstack 플랫폼」, contracts/platform-switch.md §5; 예외 규칙은 specs/028 research R-01).
 *
 * CMP `pageElements`·`pageHandles`는 **조회하지 않는다** — 구현된 CMP 페이지가
 * Openstack 라우트에 연결되면 안 된다(002 FR-032, SC-012). Openstack 화면은 아래
 * 전용 맵에만 등록하며, 맵에 없는 리프는 미구현 안내를 유지한다(002 FR-033).
 * 빈 그룹(`children: []`)은 `flattenLeafItems`가 리프로 만들지 않아 라우트가 생기지 않는다.
 */
const openstackPageElements: Partial<Record<string, ReactElement>> = {
  // specs/028-openstack-virtual-server (Figma 606:179133). breadcrumb 첫 라벨은 Figma 표기 `OPENSTACK`.
  '/openstack/compute/virtual-server': <OpenstackVirtualServerPage />,
  // specs/029-openstack-flavor (Figma 608:198910).
  '/openstack/compute/flavor': <OpenstackFlavorPage />,
  // specs/030-openstack-image (Figma 611:18317).
  '/openstack/compute/image': <OpenstackImagePage />,
  // specs/031-openstack-security-group (Figma 611:20882).
  '/openstack/network/security-groups': <OpenstackSecurityGroupPage />,
  // specs/032-openstack-floating-ip (Figma 611:24532).
  '/openstack/network/floating-ips': <OpenstackFloatingIpPage />,
}

const openstackPageHandles: Partial<Record<string, AppRouteHandle>> = {
  '/openstack/compute/virtual-server': { breadcrumb: ['OPENSTACK', '컴퓨트', '가상서버'], title: '가상서버' },
  '/openstack/compute/flavor': { breadcrumb: ['OPENSTACK', '컴퓨트', '사양'], title: '사양' },
  '/openstack/compute/image': { breadcrumb: ['OPENSTACK', '컴퓨트', '이미지'], title: '이미지' },
  '/openstack/network/security-groups': { breadcrumb: ['OPENSTACK', '네트워크', '보안 그룹'], title: '보안 그룹' },
  '/openstack/network/floating-ips': { breadcrumb: ['OPENSTACK', '네트워크', '유동 IP'], title: '유동 IP' },
}

const openstackLeafRoutes = flattenLeafItems(openstackMenuTree).map((item) => ({
  path: item.path.slice(1),
  element: openstackPageElements[item.path] ?? <NotImplementedPage />,
  handle: openstackPageHandles[item.path],
}))

export const router = createBrowserRouter([
  // 로그인은 AppLayout(GNB/LNB) 밖의 독립 화면이다(specs/023-common-api-auth FR-001).
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    // 모든 업무 라우트는 보호 라우트다(FR-007). 인증 확인 중에는 Loading 만 렌더한다.
    element: (
      <RequireAuth>
        <AuthenticatedShell />
      </RequireAuth>
    ),
    children: [
      // 루트(/)는 GPU 대시보드로 이동한다 — 로그인 후 기본 페이지(returnTo.ts DEFAULT_PATH='/')에
      // 진입하면 첫 화면이 GPU 대시보드가 된다. URL도 /dashboard/gpu로 바뀌어 LNB 선택 상태가 맞는다.
      { index: true, element: <Navigate to="/dashboard/gpu" replace /> },
      ...leafRoutes,
      // 상세는 메뉴 리프가 아니어서 menuTree 파생 대상이 아니다 —
      // 별도 1건만 추가한다(specs/005-network-zone/research.md R-9).
      // LNB 활성은 useMenuActivation의 세그먼트 경계 prefix 매칭이 유지한다(R-11a).
      // 가상서버 그룹 상세·네트워크 맵 (specs/022 contracts/ui-contract.md §1).
      // LNB 활성은 prefix 매칭으로 '가상서버 그룹' 리프가 유지된다.
      {
        path: 'topology/virtual-server-group/:groupId',
        element: <VirtualServerGroupDetailPage />,
        handle: {
          breadcrumb: ['CMP', '토폴로지', '가상서버 그룹', '상세'],
          title: '가상서버 그룹 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'topology/virtual-server-group/:groupId/network-map',
        element: <VirtualServerNetworkMapPage />,
        handle: {
          breadcrumb: ['CMP', '토폴로지', '가상서버 그룹', '가상서버 네트워크 맵'],
          title: '가상서버 네트워크 맵',
        } satisfies AppRouteHandle,
      },
      // 권한 관리 상세 (specs/027 ui-contract §1). LNB 활성은 prefix 매칭으로 리프가 유지된다.
      {
        path: 'access/users/:userId',
        element: <UserDetailPage />,
        handle: {
          breadcrumb: ['CMP', '권한 관리', '사용자', '상세'],
          title: '사용자 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'access/roles/:roleId',
        element: <RoleDetailPage />,
        handle: {
          breadcrumb: ['CMP', '권한 관리', '역할', '상세'],
          title: '역할 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'network/zone/:zoneId',
        element: <NetworkZoneDetailPage />,
        handle: {
          breadcrumb: ['CMP', '네트워크', '네트워크 구역', '상세'],
          title: '네트워크 구역 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'network/subnet/:subnetId',
        element: <SubnetDetailPage />,
        handle: {
          breadcrumb: ['CMP', '네트워크', '서브넷', '상세'],
          title: '서브넷 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'network/ip-address/:ipId',
        element: <IpAddressDetailPage />,
        handle: {
          breadcrumb: ['CMP', '네트워크', 'IP주소', '상세'],
          title: 'IP 주소 상세',
        } satisfies AppRouteHandle,
      },
      // 로그 관리 상세 (specs/011 — breadcrumb는 Figma 10:40760 그대로).
      {
        path: 'observability/log/:logId',
        element: <LogManagementDetailPage />,
        handle: {
          breadcrumb: ['CMP', '관측', '로그 관리', '로그 관리 상세'],
          title: '로그 관리 상세',
        } satisfies AppRouteHandle,
      },
      // 수집 서비스 추가·편집 위저드 — 자원 탐색기 별도 라우트(specs/008 Phase 3 DESIGN-013, 010 위저드 선례). breadcrumb는 Figma 10:51885.
      {
        path: 'observability/resource-explorer/node/:nodeId/services/create',
        element: <CollectServiceWizardPage mode="create" />,
        handle: {
          breadcrumb: ['CMP', '관측', '자원 탐색기', '서비스 추가'],
          title: '서비스 추가',
        } satisfies AppRouteHandle,
      },
      {
        path: 'observability/resource-explorer/node/:nodeId/services/:serviceId/edit',
        element: <CollectServiceWizardPage mode="edit" />,
        handle: {
          breadcrumb: ['CMP', '관측', '자원 탐색기', '서비스 편집'],
          title: '서비스 편집',
        } satisfies AppRouteHandle,
      },
      // 알람 정책 상세·마법사는 별도 라우트(specs/010 Clarifications C, plan 라우트 설계).
      // breadcrumb 문구는 Figma(10:35625·24:74640) + R-04 파생 규칙.
      {
        path: 'observability/alarm/policy/create',
        element: <AlarmPolicyWizardPage mode="create" />,
        handle: {
          breadcrumb: ['CMP', '관측', '알람', '생성'],
          title: '알람 정책 생성',
        } satisfies AppRouteHandle,
      },
      {
        path: 'observability/alarm/policy/:policyId',
        element: <AlarmPolicyDetailPage />,
        handle: {
          breadcrumb: ['CMP', '관측', '알람'],
          title: '알람 정책 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'observability/alarm/policy/:policyId/edit',
        element: <AlarmPolicyWizardPage mode="edit" />,
        handle: {
          breadcrumb: ['CMP', '관측', '알람', '편집'],
          title: '알람 정책 편집',
        } satisfies AppRouteHandle,
      },
      // 복제 라우트 없음 — 복제는 서버 duplicate 후 새 정책의 편집 마법사(?from=duplicate)로 진입한다
      // (specs/010-alarm-management ALARM-API-UI-DIFF-026, clarify 2026-09-08).
      // 통합 보고서 (specs/012 contracts C-3). 생성 라우트는 :reportId보다 먼저 선언한다.
      // 상세는 목록 페이지 재사용(마스터-디테일 — Clarifications), breadcrumb는 목록과 동일.
      {
        path: 'report/integrated/new',
        element: <IntegratedReportFormPage mode="create" />,
        handle: {
          breadcrumb: ['CMP', '보고서', '통합 보고서', '통합 보고서 생성'],
          title: '통합 보고서 생성',
        } satisfies AppRouteHandle,
      },
      {
        path: 'report/integrated/:reportId',
        element: <IntegratedReportPage />,
        handle: {
          breadcrumb: ['CMP', '보고서', '통합 보고서'],
          title: '통합 보고서',
        } satisfies AppRouteHandle,
      },
      {
        path: 'report/integrated/:reportId/edit',
        element: <IntegratedReportFormPage mode="edit" />,
        handle: {
          breadcrumb: ['CMP', '보고서', '통합 보고서', '통합 보고서 수정'],
          title: '통합 보고서 수정',
        } satisfies AppRouteHandle,
      },
      // 가격 정책 상세 (specs/014 contracts C-7 — breadcrumb는 Figma 10:107057 그대로).
      {
        path: 'billing/price-policy/:policyId',
        element: <PricePolicyDetailPage />,
        handle: {
          breadcrumb: ['CMP', '미터링/빌링', '가격 정책', '가격 정책 상세'],
          title: '가격 정책 상세',
        } satisfies AppRouteHandle,
      },
      // 청구 금액 상세·청구서 (specs/015 contracts C-8 — breadcrumb는 Figma 26:79216·10:111216).
      {
        path: 'billing/charge/:chargeId',
        element: <BillingChargeDetailPage />,
        handle: {
          breadcrumb: ['CMP', '미터링/빌링', '청구 금액', '상세'],
          title: '청구 금액 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'billing/charge/:chargeId/invoice',
        element: <BillingInvoicePage />,
        handle: {
          breadcrumb: ['CMP', '미터링/빌링', '청구 금액', '청구서'],
          title: '청구서',
        } satisfies AppRouteHandle,
      },
      // 이용 금액 현황 상세 (specs/016 contracts C-6 — breadcrumb는 Figma 10:114109).
      {
        path: 'billing/usage-amount/:scopeId',
        element: <UsageAmountDetailPage />,
        handle: {
          breadcrumb: ['CMP', '미터링/빌링', '이용 금액 현황', '상세'],
          title: '이용 금액 현황 상세',
        } satisfies AppRouteHandle,
      },
      // 스케줄러 생성·상세·편집 (specs/017 ui-contract §1 — breadcrumb는 Figma
      // 10:118351·10:119383, 편집은 010/012 파생 규칙). 생성 라우트는 :schedulerId보다 먼저 선언한다.
      {
        path: 'diagnostics/scheduler/create',
        element: <SchedulerFormPage mode="create" />,
        handle: {
          breadcrumb: ['CMP', '지능형 예측 진단', '스케줄러', '생성'],
          title: '스케줄러 생성',
        } satisfies AppRouteHandle,
      },
      {
        path: 'diagnostics/scheduler/:schedulerId',
        element: <SchedulerDetailPage />,
        handle: {
          breadcrumb: ['CMP', '지능형 예측 진단', '스케줄러', '상세'],
          title: '스케줄러 상세',
        } satisfies AppRouteHandle,
      },
      {
        path: 'diagnostics/scheduler/:schedulerId/edit',
        element: <SchedulerFormPage mode="edit" />,
        handle: {
          breadcrumb: ['CMP', '지능형 예측 진단', '스케줄러', '편집'],
          title: '스케줄러 편집',
        } satisfies AppRouteHandle,
      },
      // Openstack 플랫폼 (specs/002 증분 2026-09-30). 경로 접두어 `/openstack`이
      // 곧 플랫폼 판정 기준이다(features/navigation/model/platform.ts).
      // 루트는 전환 UI의 진입 경로 — 선택 메뉴 없음, 리프 리다이렉트 없음(FR-028).
      { path: 'openstack', element: <NotImplementedPage /> },
      ...openstackLeafRoutes,
      // Openstack 가상서버 상세 (specs/028 contracts/ui-contract.md §1, 사용자 결정 B).
      // LNB 활성은 prefix 매칭으로 '가상서버' 리프가 유지된다.
      {
        path: 'openstack/compute/virtual-server/:serverId',
        element: <OpenstackVirtualServerDetailPage />,
        handle: {
          breadcrumb: ['OPENSTACK', '컴퓨트', '가상서버', '상세'],
          title: '가상서버',
        } satisfies AppRouteHandle,
      },
      // Openstack 사양 상세 (specs/029 research R-13, DIFF-005: breadcrumb 4단계·제목 Figma 원문 "사양 상세").
      // LNB 활성은 prefix 매칭으로 '사양' 리프가 유지된다. 직접 진입·새로고침은 URL 파라미터만으로 동작한다.
      {
        path: 'openstack/compute/flavor/:flavorId',
        element: <OpenstackFlavorDetailPage />,
        handle: {
          breadcrumb: ['OPENSTACK', '컴퓨트', '사양', '상세'],
          title: '사양 상세',
        } satisfies AppRouteHandle,
      },
      // Openstack 이미지 상세 (specs/030 research R-02, DIFF-004: breadcrumb 4단계·제목 Figma 원문 "이미지 상세").
      // LNB 활성은 prefix 매칭으로 '이미지' 리프가 유지된다. 직접 진입·새로고침은 URL 파라미터만으로 동작한다.
      {
        path: 'openstack/compute/image/:imageId',
        element: <OpenstackImageDetailPage />,
        handle: {
          breadcrumb: ['OPENSTACK', '컴퓨트', '이미지', '상세'],
          title: '이미지 상세',
        } satisfies AppRouteHandle,
      },
      // Openstack 보안 그룹 상세 (specs/031 research R-02, SG-DIFF-005: breadcrumb 4단계·제목 "보안 그룹 상세").
      // LNB 활성은 prefix 매칭으로 '보안 그룹' 리프가 유지된다. 직접 진입·새로고침은 URL 파라미터만으로 동작한다.
      {
        path: 'openstack/network/security-groups/:securityGroupId',
        element: <OpenstackSecurityGroupDetailPage />,
        handle: {
          breadcrumb: ['OPENSTACK', '네트워크', '보안 그룹', '상세'],
          title: '보안 그룹 상세',
        } satisfies AppRouteHandle,
      },
      // Openstack 유동 IP 상세 (specs/032 research R-02, FIP-DIFF-007: breadcrumb 4단계·제목 "유동 IP 상세").
      // 파라미터는 유동 IP ID(IP 주소 아님). LNB 활성은 prefix 매칭으로 '유동 IP' 리프가 유지된다.
      {
        path: 'openstack/network/floating-ips/:floatingIpId',
        element: <OpenstackFloatingIpDetailPage />,
        handle: {
          breadcrumb: ['OPENSTACK', '네트워크', '유동 IP', '상세'],
          title: '유동 IP 상세',
        } satisfies AppRouteHandle,
      },
      // Openstack 폴백 — Openstack 메뉴를 유지한 채 미구현 안내(FR-014 확장).
      { path: 'openstack/*', element: <NotImplementedPage /> },
      { path: '*', element: <PlaceholderPage /> },
    ],
  },
])
