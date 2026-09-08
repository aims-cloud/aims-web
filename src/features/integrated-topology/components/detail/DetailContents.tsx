import { Badge, type ColDef, type TableRow } from '@innogrid/ui'
import KeyValueTable from '../../../../shared/components/KeyValueTable'
import {
  boolText,
  dashIfUndefined,
  gatewayKv,
  hypervisorKv,
  ipVersionText,
  networkKv,
  projectKv,
  routerKv,
  serverKv,
  zoneKv,
} from '../../model/detailPresentation'
import {
  adminStateBadge,
  rawStatusLabel,
  resourceBadgeColor,
  vmBadgeColor,
} from '../../model/statusPresentation'
import type {
  ExternalGateway,
  Host,
  Network,
  NetworkDetail,
  PortDetail,
  ProjectDetail,
  ProjectVm,
  Router,
  RouterDetail,
  RouterInterface,
  SecurityGroupRule,
  ServerDetail,
  ServerIp,
  StaticRoute,
  SubnetDetail,
  Vm,
  Zone,
  HypervisorDetail,
} from '../../types/topology'
import DetailSectionTable from './DetailSectionTable'

export type DetailStatus = 'idle' | 'loading' | 'error'

interface DetailQueryProps {
  status: DetailStatus
  errorMessage?: string
  onRetry?: () => void
}

/**
 * 유형별 상세 콘텐츠 (TOPOLOGY-API-UI-DIFF-013, contracts/api-contract.md §4).
 * 메인 응답 파생 KV는 즉시 표시하고, 상세 전용 값·표는 상세 조회 상태에 따라 로딩/오류/표로 그린다.
 * 표 행 키는 id가 없는 스키마(포트·인터페이스·경로·IP·규칙)라 안정 필드 + 인덱스로 조합한다(이름 단독 금지).
 */

// TOPOLOGY-API-UI-DIFF-016: 기본 정보는 공통 KeyValueTable(2열 페어링) 재사용 — 캡처의 1열과 시각 차이만.

// ── 네트워크 (TOPOLOGY-API-UI-DIFF-004: 관리 상태·유형·IP 버전·DHCP·포트 수·포트 관리 상태는 상세 API) ──
const SUBNET_COLUMNS: ColDef<SubnetDetail>[] = [
  { id: 'name', header: '이름', accessorFn: (r: SubnetDetail) => dashIfUndefined(r.name) },
  { id: 'cidr', header: 'CIDR', accessorFn: (r: SubnetDetail) => dashIfUndefined(r.cidr) },
  { id: 'ipVersion', header: 'IP 버전', accessorFn: (r: SubnetDetail) => ipVersionText(r.ipVersion) },
  { id: 'gatewayIp', header: '게이트웨이', accessorFn: (r: SubnetDetail) => dashIfUndefined(r.gatewayIp) },
  { id: 'enableDhcp', header: 'DHCP', accessorFn: (r: SubnetDetail) => boolText(r.enableDhcp, '사용', '미사용') },
  { id: 'portCount', header: '포트 수', accessorFn: (r: SubnetDetail) => dashIfUndefined(r.portCount) },
]

const PORT_COLUMNS: ColDef<PortDetail>[] = [
  { id: 'subnetName', header: '서브넷', accessorFn: (r: PortDetail) => dashIfUndefined(r.subnetName) },
  { id: 'vmName', header: 'VM', accessorFn: (r: PortDetail) => dashIfUndefined(r.vmName) },
  { id: 'ipAddress', header: 'IP', accessorFn: (r: PortDetail) => dashIfUndefined(r.ipAddress) },
  { id: 'macAddress', header: 'MAC', accessorFn: (r: PortDetail) => dashIfUndefined(r.macAddress) },
  {
    id: 'status',
    header: '상태',
    cell: ({ row }: { row: TableRow<PortDetail> }) => (
      <Badge color={resourceBadgeColor(row.original.status)}>{rawStatusLabel(row.original.status.raw)}</Badge>
    ),
    meta: { enableTooltip: false },
  },
  {
    id: 'adminStateUp',
    header: '관리 상태',
    cell: ({ row }: { row: TableRow<PortDetail> }) => {
      const badge = adminStateBadge(row.original.adminStateUp)
      return badge === null ? <span>-</span> : <Badge color={badge.color}>{badge.label}</Badge>
    },
    meta: { enableTooltip: false },
  },
]

export function NetworkDetailContent({
  main,
  detail,
  ...query
}: { main: Network | undefined; detail: NetworkDetail | undefined } & DetailQueryProps) {
  return (
    <>
      <KeyValueTable items={networkKv(main, detail)} />
      <DetailSectionTable<SubnetDetail>
        title="서브넷"
        columns={SUBNET_COLUMNS}
        rows={detail?.subnets ?? []}
        getRowId={(r) => r.id}
        emptyMessage="서브넷이 없습니다."
        {...query}
      />
      <DetailSectionTable<PortDetail>
        title="포트"
        columns={PORT_COLUMNS}
        rows={detail?.ports ?? []}
        getRowId={(r, i) => `${r.subnetId ?? r.subnetName}:${r.macAddress}:${i}`}
        emptyMessage="포트가 없습니다."
        {...query}
      />
    </>
  )
}

// ── 라우터 ──
const INTERFACE_COLUMNS: ColDef<RouterInterface>[] = [
  { id: 'ip', header: 'IP', accessorFn: (r: RouterInterface) => dashIfUndefined(r.ip) },
  { id: 'networkName', header: '네트워크', accessorFn: (r: RouterInterface) => dashIfUndefined(r.networkName) },
  { id: 'subnetName', header: '서브넷', accessorFn: (r: RouterInterface) => dashIfUndefined(r.subnetName) },
]

const ROUTE_COLUMNS: ColDef<StaticRoute>[] = [
  { id: 'destination', header: '목적지', accessorFn: (r: StaticRoute) => dashIfUndefined(r.destination) },
  { id: 'nexthop', header: '넥스트홉', accessorFn: (r: StaticRoute) => dashIfUndefined(r.nexthop) },
]

export function RouterDetailContent({
  main,
  detail,
  ...query
}: { main: Router | undefined; detail: RouterDetail | undefined } & DetailQueryProps) {
  return (
    <>
      <KeyValueTable items={routerKv(main, detail)} />
      <DetailSectionTable<RouterInterface>
        title="내부 인터페이스"
        columns={INTERFACE_COLUMNS}
        rows={detail?.interfaces ?? []}
        getRowId={(r, i) => `${r.subnetId ?? r.subnetName}:${r.ip}:${i}`}
        emptyMessage="내부 인터페이스가 없습니다."
        {...query}
      />
      <DetailSectionTable<StaticRoute>
        title="정적 경로"
        columns={ROUTE_COLUMNS}
        rows={detail?.staticRoutes ?? []}
        getRowId={(r, i) => `${r.destination}>${r.nexthop}:${i}`}
        emptyMessage="정적 경로가 없습니다."
        {...query}
      />
    </>
  )
}

// ── 프로젝트 ──
const PROJECT_VM_COLUMNS: ColDef<ProjectVm>[] = [
  { id: 'name', header: '이름', accessorFn: (r: ProjectVm) => dashIfUndefined(r.name) },
  {
    id: 'status',
    header: '상태',
    cell: ({ row }: { row: TableRow<ProjectVm> }) => (
      <Badge color={vmBadgeColor(row.original.status)}>{rawStatusLabel(row.original.status.raw)}</Badge>
    ),
    meta: { enableTooltip: false },
  },
  { id: 'powerState', header: '전원 상태', accessorFn: (r: ProjectVm) => dashIfUndefined(r.powerState) },
  { id: 'vcpus', header: 'vCPU', accessorFn: (r: ProjectVm) => dashIfUndefined(r.vcpus) },
  { id: 'ramMb', header: '메모리(MB)', accessorFn: (r: ProjectVm) => dashIfUndefined(r.ramMb) },
  { id: 'diskGb', header: '디스크(GB)', accessorFn: (r: ProjectVm) => dashIfUndefined(r.diskGb) },
  {
    id: 'ips',
    header: 'IP',
    accessorFn: (r: ProjectVm) => (r.ips.length === 0 ? '-' : r.ips.map((ip: ServerIp) => ip.ipAddress).filter((v: string) => v !== '').join(', ')),
  },
]

export function ProjectDetailContent({ detail, ...query }: { detail: ProjectDetail | undefined } & DetailQueryProps) {
  return (
    <>
      <KeyValueTable items={projectKv(detail)} />
      <DetailSectionTable<ProjectVm>
        title="VM"
        columns={PROJECT_VM_COLUMNS}
        rows={detail?.vms ?? []}
        getRowId={(r) => r.id}
        emptyMessage="VM이 없습니다."
        {...query}
      />
    </>
  )
}

// ── VM ──
const IP_COLUMNS: ColDef<ServerIp>[] = [
  { id: 'networkName', header: '네트워크', accessorFn: (r: ServerIp) => dashIfUndefined(r.networkName) },
  { id: 'ipAddress', header: 'IP', accessorFn: (r: ServerIp) => dashIfUndefined(r.ipAddress) },
]

const RULE_COLUMNS: ColDef<SecurityGroupRule>[] = [
  { id: 'securityGroup', header: '보안그룹', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.securityGroup) },
  { id: 'direction', header: '방향', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.direction) },
  { id: 'etherType', header: 'EtherType', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.etherType) },
  { id: 'protocol', header: '프로토콜', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.protocol) },
  { id: 'portRange', header: '포트 범위', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.portRange) },
  { id: 'remoteIpPrefix', header: '원격 IP', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.remoteIpPrefix) },
  { id: 'remoteGroup', header: '원격 그룹', accessorFn: (r: SecurityGroupRule) => dashIfUndefined(r.remoteGroup) },
]

export function ServerDetailContent({
  main,
  detail,
  ...query
}: { main: Vm | undefined; detail: ServerDetail | undefined } & DetailQueryProps) {
  return (
    <>
      <KeyValueTable items={serverKv(main?.status.raw, detail)} />
      <DetailSectionTable<ServerIp>
        title="IP"
        columns={IP_COLUMNS}
        rows={detail?.ips ?? []}
        getRowId={(r, i) => `${r.networkName}:${r.ipAddress}:${i}`}
        emptyMessage="IP가 없습니다."
        {...query}
      />
      <DetailSectionTable<SecurityGroupRule>
        title="보안그룹 규칙"
        columns={RULE_COLUMNS}
        rows={detail?.securityGroupRules ?? []}
        getRowId={(r, i) => `${r.securityGroup}:${r.direction}:${r.protocol}:${r.portRange}:${i}`}
        emptyMessage="보안그룹 규칙이 없습니다."
        {...query}
      />
    </>
  )
}

// ── 물리노드 ──
export function HypervisorDetailContent({
  main,
  detail,
  status,
  errorMessage,
  onRetry,
}: { main: Host | undefined; detail: HypervisorDetail | undefined } & DetailQueryProps) {
  return (
    <>
      <KeyValueTable items={hypervisorKv(main, detail)} />
      {status === 'loading' && (
        <p data-testid="topology-detail-loading" className="text-[13px] text-gray-300">
          상세 정보를 불러오는 중입니다.
        </p>
      )}
      {status === 'error' && (
        <div
          data-testid="topology-detail-error"
          role="alert"
          className="flex items-center justify-between gap-3 rounded border border-red-500/40 bg-red-500/5 px-3 py-2 text-[13px] text-red-500"
        >
          <span>{errorMessage ?? '상세 정보를 불러오지 못했습니다.'}</span>
          {onRetry !== undefined && (
            <button type="button" className="underline" onClick={onRetry}>
              다시 시도
            </button>
          )}
        </div>
      )}
    </>
  )
}

// ── 메인 응답만 (TOPOLOGY-API-UI-DIFF-014 게이트웨이, 가용영역) ──
export function GatewayDetailContent({ gateway }: { gateway: ExternalGateway }) {
  return (
    <>
      <KeyValueTable items={gatewayKv(gateway)} />
      <p className="text-[12px] text-gray-300">외부 게이트웨이 포트 상세는 API가 포트 식별자를 제공하지 않아 조회하지 않습니다.</p>
    </>
  )
}

export function ZoneDetailContent({ zone }: { zone: Zone }) {
  return <KeyValueTable items={zoneKv(zone)} />
}
