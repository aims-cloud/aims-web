import type { VirtualServer, VirtualizationAsset } from '../types/virtualAsset'
import type { VirtualAssetRepository } from './virtualAssetRepository'

type AssetInput = Omit<VirtualizationAsset, 'virtualServerCount'>

/** 가상서버 수는 하위 목록 길이에서 파생한다 — 불일치 원천 제거(FR-022). */
function asset(input: AssetInput): VirtualizationAsset {
  return { ...input, virtualServerCount: input.virtualServers.length }
}

function server(
  id: string,
  name: string,
  alias: string,
  systemStatus: VirtualServer['systemStatus'],
  ipAddresses: string[],
  cluster: string,
  datastores: string[],
): VirtualServer {
  return { id, name, alias, systemStatus, ipAddresses, cluster, datastores }
}

/**
 * 결정적 fixture (specs/021 data-model §6): 상위 12건(server 8·desktop 4),
 * 자식 없는 행 4건, 자식 1~5건, 상태 3종, 다중 IP·데이터스토어 포함.
 * 난수·현재 시간·URL 의존 없음. 배열은 export하지 않는다 — repository로만 접근(FR-020).
 */
const VIRTUAL_ASSETS: VirtualizationAsset[] = [
  asset({
    id: 'vasset-01',
    category: 'server',
    deploymentDomain: 'vCenter',
    hostName: 'esxi-host-01',
    alias: 'prod-compute-a',
    serialNumber: 'GGC878S87AS',
    datastoreCount: 2,
    vCore: 64,
    allocatedCore: 48,
    virtualServers: [
      server('vs-01-01', 'web-prod-01', '웹 서버 1', 'active', ['192.168.173.42', 'fe80::250:56ff:feb7:2ba5'], 'TC_CL_01', ['edu02_Local_Datastore', '173.41_local_datastore2']),
      server('vs-01-02', 'web-prod-02', '웹 서버 2', 'active', ['192.168.173.43'], 'TC_CL_01', ['edu02_Local_Datastore']),
      server('vs-01-03', 'api-prod-01', 'API 서버 1', 'active', ['192.168.173.44'], 'TC_CL_01', ['173.41_local_datastore2']),
      server('vs-01-04', 'batch-prod-01', '배치 서버', 'inactive', ['192.168.173.45'], 'TC_CL_01', ['edu02_Local_Datastore']),
      server('vs-01-05', 'cache-prod-01', '캐시 서버', 'error', ['192.168.173.46', 'fe80::250:56ff:feb7:2ba6'], 'TC_CL_01', ['edu02_Local_Datastore', '173.41_local_datastore2']),
    ],
  }),
  asset({
    id: 'vasset-02',
    category: 'server',
    deploymentDomain: 'vCenter',
    hostName: 'esxi-host-02',
    alias: 'prod-compute-b',
    serialNumber: 'GGC878S87BT',
    datastoreCount: 1,
    vCore: 64,
    allocatedCore: 32,
    virtualServers: [
      server('vs-02-01', 'db-prod-01', 'DB 마스터', 'active', ['192.168.173.50'], 'TC_CL_01', ['edu02_Local_Datastore']),
      server('vs-02-02', 'db-prod-02', 'DB 리플리카', 'active', ['192.168.173.51'], 'TC_CL_01', ['edu02_Local_Datastore']),
    ],
  }),
  asset({
    id: 'vasset-03',
    category: 'server',
    deploymentDomain: 'vCenter',
    hostName: 'esxi-host-03',
    alias: 'standby-compute',
    serialNumber: 'GGC878S87CU',
    datastoreCount: 1,
    vCore: 32,
    allocatedCore: 0,
    virtualServers: [],
  }),
  asset({
    id: 'vasset-04',
    category: 'server',
    deploymentDomain: 'OpenStack',
    hostName: 'nova-compute-01',
    alias: 'ostack-zone-a',
    serialNumber: 'OSK114C01AA',
    datastoreCount: 3,
    vCore: 96,
    allocatedCore: 72,
    virtualServers: [
      server('vs-04-01', 'k8s-master-01', '쿠버네티스 마스터', 'active', ['10.10.0.11'], 'OS_AZ_A', ['ceph-pool-ssd']),
      server('vs-04-02', 'k8s-worker-01', '쿠버네티스 워커 1', 'active', ['10.10.0.21'], 'OS_AZ_A', ['ceph-pool-ssd', 'ceph-pool-hdd']),
      server('vs-04-03', 'k8s-worker-02', '쿠버네티스 워커 2', 'active', ['10.10.0.22'], 'OS_AZ_A', ['ceph-pool-hdd']),
    ],
  }),
  asset({
    id: 'vasset-05',
    category: 'server',
    deploymentDomain: 'OpenStack',
    hostName: 'nova-compute-02',
    alias: 'ostack-zone-b',
    serialNumber: 'OSK114C02AB',
    datastoreCount: 2,
    vCore: 96,
    allocatedCore: 16,
    virtualServers: [
      server('vs-05-01', 'monitoring-01', '모니터링 서버', 'active', ['10.10.1.11', 'fd00:10:10:1::11'], 'OS_AZ_B', ['ceph-pool-ssd']),
    ],
  }),
  asset({
    id: 'vasset-06',
    category: 'server',
    deploymentDomain: 'OpenStack',
    hostName: 'nova-compute-03',
    alias: 'ostack-reserve',
    serialNumber: 'OSK114C03AC',
    datastoreCount: 1,
    vCore: 48,
    allocatedCore: 0,
    virtualServers: [],
  }),
  asset({
    id: 'vasset-07',
    category: 'server',
    deploymentDomain: 'vCenter',
    hostName: 'esxi-host-04',
    alias: 'dev-compute',
    serialNumber: 'GGC878S87DV',
    datastoreCount: 2,
    vCore: 32,
    allocatedCore: 28,
    virtualServers: [
      server('vs-07-01', 'dev-app-01', '개발 앱 서버', 'active', ['192.168.180.11'], 'TC_CL_02', ['dev_datastore']),
      server('vs-07-02', 'dev-db-01', '개발 DB', 'inactive', ['192.168.180.12'], 'TC_CL_02', ['dev_datastore']),
      server('vs-07-03', 'dev-ci-01', 'CI 러너', 'active', ['192.168.180.13'], 'TC_CL_02', ['dev_datastore', 'dev_datastore_backup']),
      server('vs-07-04', 'dev-test-01', '테스트 서버', 'error', ['192.168.180.14'], 'TC_CL_02', ['dev_datastore']),
    ],
  }),
  asset({
    id: 'vasset-08',
    category: 'server',
    deploymentDomain: 'vCenter',
    hostName: 'esxi-host-05',
    alias: 'dr-compute',
    serialNumber: 'GGC878S87DR',
    datastoreCount: 1,
    vCore: 64,
    allocatedCore: 8,
    virtualServers: [
      server('vs-08-01', 'dr-replica-01', 'DR 복제 서버', 'inactive', ['192.168.190.11'], 'TC_CL_DR', ['dr_datastore']),
    ],
  }),
  asset({
    id: 'vasset-09',
    category: 'desktop',
    deploymentDomain: 'vCenter',
    hostName: 'vdi-host-01',
    alias: 'vdi-pool-finance',
    serialNumber: 'VDI55K01FN',
    datastoreCount: 1,
    vCore: 48,
    allocatedCore: 40,
    virtualServers: [
      server('vs-09-01', 'vdi-fin-001', '재무팀 데스크톱 1', 'active', ['172.16.5.101'], 'VDI_CL_01', ['vdi_datastore_01']),
      server('vs-09-02', 'vdi-fin-002', '재무팀 데스크톱 2', 'active', ['172.16.5.102'], 'VDI_CL_01', ['vdi_datastore_01']),
      server('vs-09-03', 'vdi-fin-003', '재무팀 데스크톱 3', 'inactive', ['172.16.5.103'], 'VDI_CL_01', ['vdi_datastore_01']),
    ],
  }),
  asset({
    id: 'vasset-10',
    category: 'desktop',
    deploymentDomain: 'vCenter',
    hostName: 'vdi-host-02',
    alias: 'vdi-pool-hr',
    serialNumber: 'VDI55K02HR',
    datastoreCount: 1,
    vCore: 48,
    allocatedCore: 24,
    virtualServers: [
      server('vs-10-01', 'vdi-hr-001', '인사팀 데스크톱 1', 'active', ['172.16.6.101'], 'VDI_CL_01', ['vdi_datastore_02']),
      server('vs-10-02', 'vdi-hr-002', '인사팀 데스크톱 2', 'active', ['172.16.6.102', 'fd00:172:16:6::102'], 'VDI_CL_01', ['vdi_datastore_02', 'vdi_profile_store']),
    ],
  }),
  asset({
    id: 'vasset-11',
    category: 'desktop',
    deploymentDomain: 'OpenStack',
    hostName: 'vdi-nova-01',
    alias: 'vdi-pool-lab',
    serialNumber: 'VDI55K03LB',
    datastoreCount: 2,
    vCore: 64,
    allocatedCore: 0,
    virtualServers: [],
  }),
  asset({
    id: 'vasset-12',
    category: 'desktop',
    deploymentDomain: 'OpenStack',
    hostName: 'vdi-nova-02',
    alias: 'vdi-pool-spare',
    serialNumber: 'VDI55K04SP',
    datastoreCount: 1,
    vCore: 32,
    allocatedCore: 0,
    virtualServers: [],
  }),
]

/** 세션 내 변경이 없으므로 subscribe는 no-op 해제 함수를 반환한다(contracts C-2). */
export const fixtureVirtualAssetRepository: VirtualAssetRepository = {
  list: () => VIRTUAL_ASSETS,
  subscribe: () => () => {},
}
