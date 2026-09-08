import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type {
  ExternalGateway,
  Host,
  HypervisorDetail,
  Network,
  NetworkDetail,
  ProjectDetail,
  ResourceRef,
  Router,
  RouterDetail,
  ServerDetail,
  Zone,
} from '../types/topology'
import { adminStateText, presentHostState, presentResourceStatus, presentVmStatus, rawStatusLabel } from './statusPresentation'

/**
 * 상세 패널 KV 정의 (contracts/api-contract.md §4). 메인 응답 파생 값과 상세 API 값을 구분한다.
 * undefined만 '-'로 그린다 — 0·false·빈 문자열 이외의 값은 그대로(FR-028).
 * API에 없는 필드를 만들거나 상태에서 추론하지 않는다(FR-022).
 */

export function dashIfUndefined(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '-'
  if (typeof value === 'string') return value === '' ? '-' : value
  return String(value)
}

export function boolText(value: boolean | undefined, yes: string, no: string): string {
  if (value === undefined) return '-'
  return value ? yes : no
}

export function usedTotal(used: number | undefined, total: number | undefined, unit: string): string {
  if (used === undefined && total === undefined) return '-'
  return `${used ?? '-'} / ${total ?? '-'} ${unit}`
}

export function ipVersionText(version: number | undefined): string {
  return version === undefined ? '-' : `IPv${version}`
}

export function formatDateTime(value: string | undefined): string {
  if (value === undefined || value === '') return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// ── 네트워크 (캡처 425:77843 KV 6행) — 상세 전 메인 파생, 상세 후 상세 값 ──
export function networkKv(main: Network | undefined, detail: NetworkDetail | undefined): KeyValueItem[] {
  const status = detail?.status ?? main?.status
  const adminStateUp = detail?.adminStateUp ?? main?.adminStateUp
  return [
    { label: '상태', value: status === undefined ? '-' : rawStatusLabel(status.raw) },
    { label: '관리 상태', value: adminStateText(adminStateUp) },
    // TOPOLOGY-API-UI-DIFF-004: 유형은 상세 API 전용(networkType). 로딩 전에는 '…'로 대기 표시.
    { label: '유형', value: detail === undefined ? '…' : dashIfUndefined(detail.networkType) },
    { label: 'MTU', value: dashIfUndefined(detail?.mtu ?? main?.mtu) },
    { label: '공유', value: boolText(detail?.shared ?? main?.shared, '공유', '비공유') },
    { label: '외부 네트워크', value: boolText(detail?.external ?? main?.external, '외부', '내부') },
  ]
}

export function routerKv(main: Router | undefined, detail: RouterDetail | undefined): KeyValueItem[] {
  const status = detail?.status ?? main?.status
  const gw = detail?.externalGateway ?? main?.externalGateway ?? null
  return [
    { label: '상태', value: status === undefined ? '-' : rawStatusLabel(status.raw) },
    { label: '관리 상태', value: adminStateText(detail?.adminStateUp ?? main?.adminStateUp) },
    { label: '분산 라우터', value: detail === undefined ? '…' : boolText(detail.distributed, '예', '아니오') },
    { label: '생성일', value: detail === undefined ? '…' : formatDateTime(detail.createdAt) },
    { label: '외부 게이트웨이', value: gw === null ? '없음' : `${dashIfUndefined(gw.networkName)} / ${dashIfUndefined(gw.ipAddress)}` },
    { label: '정적 경로 수', value: dashIfUndefined(main?.staticRouteCount ?? detail?.staticRoutes.length) },
  ]
}

export function projectKv(detail: ProjectDetail | undefined): KeyValueItem[] {
  return [
    { label: '도메인', value: detail === undefined ? '…' : dashIfUndefined(detail.domain) },
    { label: '활성', value: detail === undefined ? '…' : boolText(detail.enabled, '활성', '비활성') },
    {
      label: '실행 VM / 전체 VM',
      value: detail === undefined ? '…' : `${dashIfUndefined(detail.runningVms)} / ${dashIfUndefined(detail.totalVms)}`,
    },
    { label: '생성일', value: detail === undefined ? '…' : formatDateTime(detail.createdAt) },
  ]
}

export function serverKv(mainStatusRaw: string | undefined, detail: ServerDetail | undefined): KeyValueItem[] {
  const status = detail?.status.raw ?? mainStatusRaw
  return [
    { label: '상태', value: status === undefined ? '-' : rawStatusLabel(status) },
    { label: '전원 상태', value: detail === undefined ? '…' : dashIfUndefined(detail.powerState) },
    { label: 'vCPU', value: detail === undefined ? '…' : dashIfUndefined(detail.vcpus) },
    { label: '메모리(MB)', value: detail === undefined ? '…' : dashIfUndefined(detail.ramMb) },
    { label: '디스크(GB)', value: detail === undefined ? '…' : dashIfUndefined(detail.diskGb) },
    { label: '이미지', value: detail === undefined ? '…' : dashIfUndefined(detail.imageName) },
    { label: '사양', value: detail === undefined ? '…' : dashIfUndefined(detail.flavorName) },
  ]
}

export function hypervisorKv(main: Host | undefined, detail: HypervisorDetail | undefined): KeyValueItem[] {
  const state = detail?.state ?? main?.state
  return [
    { label: '호스트 IP', value: detail === undefined ? '…' : dashIfUndefined(detail.hostIp) },
    { label: '가용영역', value: detail === undefined ? '…' : dashIfUndefined(detail.availabilityZone) },
    { label: '서비스', value: detail === undefined ? '…' : dashIfUndefined(detail.service) },
    { label: 'state', value: state === undefined ? '-' : dashIfUndefined(state.rawState) },
    { label: 'status', value: state === undefined ? '-' : dashIfUndefined(state.rawStatus) },
    { label: '하이퍼바이저 유형', value: detail === undefined ? '…' : dashIfUndefined(detail.hypervisorType) },
    { label: 'vCPU', value: detail === undefined ? '…' : usedTotal(detail.vcpusUsed, detail.vcpus, 'core') },
    { label: '메모리', value: detail === undefined ? '…' : usedTotal(detail.memoryUsedMb, detail.memoryMb, 'MB') },
    { label: '디스크', value: detail === undefined ? '…' : usedTotal(detail.diskUsedGb, detail.diskGb, 'GB') },
    { label: '실행 VM 수', value: detail === undefined ? '…' : dashIfUndefined(detail.runningVms) },
  ]
}

// TOPOLOGY-API-UI-DIFF-014: 게이트웨이는 메인 응답 필드만(포트 id 없음 → ports/{id} 미조회).
export function gatewayKv(gw: ExternalGateway): KeyValueItem[] {
  return [
    { label: '네트워크', value: dashIfUndefined(gw.networkName) },
    { label: 'IP', value: dashIfUndefined(gw.ipAddress) },
  ]
}

export function zoneKv(zone: Zone): KeyValueItem[] {
  return [
    { label: '가용 여부', value: zone.available ? '가용' : '비가용' },
    { label: '물리노드 수', value: String(zone.hosts.length) },
  ]
}

/** 상세 패널 헤더용 상태 텍스트(메인 응답 기준). */
export function refStatusText(ref: ResourceRef | undefined): string | undefined {
  if (ref === undefined) return undefined
  switch (ref.kind) {
    case 'network':
    case 'router':
      return presentResourceStatus(ref.data.status).text
    case 'vm':
      return presentVmStatus(ref.data.status).text
    case 'host':
      return presentHostState(ref.data.state).text
    case 'zone':
      return ref.data.available ? '가용' : '비가용'
    default:
      return undefined
  }
}
