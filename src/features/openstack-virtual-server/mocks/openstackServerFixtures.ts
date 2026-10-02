import type {
  OsServer,
  OsServerActionLog,
  OsServerAlarmPolicy,
  OsServerHistory,
  OsServerPartition,
  OsServerTag,
  OsServerVolume,
} from '../types/openstackServer'

/**
 * 결정적 fixture 시드 (specs/028 research R-05, contracts/repository-contract.md C-5).
 * 모든 값은 리터럴·고정 ID다 — Math.random·Date.now 금지(FR-060).
 * Figma 606:179133의 값(`cmp-nfs-dev` 반복, 전체 326)은 자리표시자이므로 따르지 않는다.
 *
 * 분포(FR-062): 서버 23건(3페이지), Active/Running 18·Shutoff/Shutdown 5, 잠금 3, 별칭 6,
 * 볼륨 12건(9개 서버, 최대 3건 1개), 액션 로그 12행 서버·행위 이력 11행 서버(탭 페이징 검증),
 * 별칭 전용 검색 토큰 `backup` 1건, IP 대역 2종.
 * 참조 무결성은 tests/openstack-virtual-server/fixtureIntegrity.test.ts가 검증한다.
 */

const sid = (n: number): string => `3f1c2a40-7b1e-4d2a-9c01-${String(n).padStart(12, '0')}`
const vid = (n: number): string => `5b195f94-c4aa-4d8b-a75c-${String(n).padStart(12, '0')}`

interface ServerSeed {
  n: number
  name: string
  alias?: string
  ip: string
  zone?: 'Openstack-A팜' | 'Openstack-B팜'
  status?: 'Active' | 'Shutoff'
  locked?: boolean
  image?: 'Rocky-8.10' | 'Rocky-9.4-x86_64-Minimal-20G' | 'Ubuntu-22.04'
  flavor?: 'small' | 'medium' | 'large' | 'xlarge'
  az?: 'nova' | 'az-2'
  createdDay: number
  host?: string
  project?: string
  keypair?: string
  securityGroups?: string[]
  volumes?: number[]
  description?: string
  tags?: string[]
}

const FLAVOR_SPEC = {
  small: { vcore: 2, memoryGb: 4, diskGb: 20 },
  medium: { vcore: 4, memoryGb: 8, diskGb: 50 },
  large: { vcore: 8, memoryGb: 16, diskGb: 100 },
  xlarge: { vcore: 16, memoryGb: 32, diskGb: 200 },
} as const

const IMAGE_ID = {
  'Rocky-8.10': '1f45e0ce-db98-4180-a7e8-3d1068822c45',
  'Rocky-9.4-x86_64-Minimal-20G': '2a9b7f10-5e3c-4c7d-8b21-77f0c3e9a1d2',
  'Ubuntu-22.04': '9d0e4b2c-13af-4e65-b0c8-6a5d2f81e3b7',
} as const

function buildServer(seed: ServerSeed): OsServer {
  const flavor = seed.flavor ?? 'small'
  const image = seed.image ?? 'Rocky-8.10'
  const status = seed.status ?? 'Active'
  const day = String(seed.createdDay).padStart(2, '0')
  return {
    id: sid(seed.n),
    deploymentZone: seed.zone ?? 'Openstack-A팜',
    name: seed.name,
    alias: seed.alias ?? null,
    ipAddress: seed.ip,
    status,
    powerState: status === 'Active' ? 'Running' : 'Shutdown',
    locked: seed.locked ?? false,
    imageId: IMAGE_ID[image],
    imageName: image,
    flavorId: flavor,
    flavorName: flavor,
    availabilityZone: seed.az ?? 'nova',
    createdAt: `2026-06-${day} 12:58:20`,
    updatedAt: `2026-06-${day} 14:${String(10 + seed.n).padStart(2, '0')}:05`,
    openstackProjectId: seed.project === undefined ? null : `proj-${seed.project}`,
    openstackProjectName: seed.project ?? null,
    physicalServer: seed.host ?? 'com-1',
    ...FLAVOR_SPEC[flavor],
    keypairName: seed.keypair ?? null,
    securityGroups: seed.securityGroups ?? ['default'],
    volumeIds: (seed.volumes ?? []).map(vid),
    description: seed.description ?? null,
    tags: seed.tags ?? [],
  }
}

const SERVER_SEEDS: readonly ServerSeed[] = [
  { n: 1, name: 'cmp-nfs-dev', ip: '192.168.110.218', flavor: 'xlarge', image: 'Rocky-9.4-x86_64-Minimal-20G', createdDay: 25, securityGroups: ['all', 'all'], volumes: [1], tags: ['nfs', 'dev'], description: 'NFS 개발 서버' },
  { n: 2, name: 'cmp-nfs-prod', ip: '192.168.110.219', status: 'Shutoff', flavor: 'xlarge', createdDay: 24, locked: true, volumes: [2, 3, 4], tags: ['nfs', 'prod'], keypair: 'ops-key' },
  { n: 3, name: 'cmp-web-01', alias: 'web-front', ip: '192.168.110.21', flavor: 'medium', createdDay: 23, volumes: [5], tags: ['web'], project: 'admin' },
  { n: 4, name: 'cmp-web-02', alias: 'web-front-2', ip: '192.168.110.22', flavor: 'medium', createdDay: 22, volumes: [6], project: 'admin' },
  { n: 5, name: 'cmp-db-master', ip: '10.0.20.11', zone: 'Openstack-B팜', flavor: 'large', az: 'az-2', createdDay: 21, locked: true, volumes: [7, 8], tags: ['db'], host: 'com-2', securityGroups: ['default', 'db-internal'] },
  { n: 6, name: 'cmp-db-replica', ip: '10.0.20.12', zone: 'Openstack-B팜', flavor: 'large', az: 'az-2', createdDay: 20, status: 'Shutoff', volumes: [9], host: 'com-2' },
  { n: 7, name: 'cmp-batch-01', alias: 'nightly-backup', ip: '10.0.20.31', zone: 'Openstack-B팜', createdDay: 19, host: 'com-3' },
  { n: 8, name: 'cmp-monitor', ip: '192.168.110.40', image: 'Ubuntu-22.04', createdDay: 18, volumes: [10], tags: ['monitoring'] },
  { n: 9, name: 'cmp-log-collector', ip: '192.168.110.41', image: 'Ubuntu-22.04', flavor: 'medium', createdDay: 17, volumes: [11] },
  { n: 10, name: 'cmp-ci-runner', alias: 'gitlab-runner', ip: '192.168.110.50', createdDay: 16, status: 'Shutoff' },
  { n: 11, name: 'cmp-api-gw', ip: '192.168.110.60', flavor: 'medium', createdDay: 15, volumes: [12], project: 'service' },
  { n: 12, name: 'cmp-cache-01', ip: '192.168.110.61', createdDay: 14, project: 'service' },
  { n: 13, name: 'cmp-cache-02', ip: '192.168.110.62', createdDay: 13, status: 'Shutoff', project: 'service' },
  { n: 14, name: 'cmp-mq-01', alias: 'rabbit', ip: '10.0.20.41', zone: 'Openstack-B팜', az: 'az-2', createdDay: 12, host: 'com-3' },
  { n: 15, name: 'cmp-auth', ip: '192.168.110.70', flavor: 'medium', image: 'Rocky-9.4-x86_64-Minimal-20G', createdDay: 11, locked: true },
  { n: 16, name: 'cmp-report', ip: '192.168.110.71', createdDay: 10 },
  { n: 17, name: 'cmp-sandbox-a', alias: 'poc', ip: '10.0.20.90', zone: 'Openstack-B팜', createdDay: 9, host: 'com-4' },
  { n: 18, name: 'cmp-sandbox-b', ip: '10.0.20.91', zone: 'Openstack-B팜', createdDay: 8, host: 'com-4' },
  { n: 19, name: 'cmp-edge-01', ip: '192.168.110.80', image: 'Ubuntu-22.04', createdDay: 7 },
  { n: 20, name: 'cmp-edge-02', ip: '192.168.110.81', image: 'Ubuntu-22.04', createdDay: 6 },
  { n: 21, name: 'cmp-ml-train', ip: '10.0.20.100', zone: 'Openstack-B팜', flavor: 'xlarge', az: 'az-2', createdDay: 5, host: 'com-5', tags: ['gpu'] },
  { n: 22, name: 'cmp-ml-serve', ip: '10.0.20.101', zone: 'Openstack-B팜', flavor: 'large', az: 'az-2', createdDay: 3, host: 'com-5' },
  { n: 23, name: 'cmp-legacy', ip: '192.168.110.99', createdDay: 1 },
]

export const SERVER_FIXTURES: readonly OsServer[] = SERVER_SEEDS.map(buildServer)

const volume = (
  n: number,
  serverN: number,
  name: string,
  sizeGb: number,
  opts: Partial<Pick<OsServerVolume, 'status' | 'bootable' | 'description' | 'projectName' | 'availabilityZone'>> = {},
): OsServerVolume => ({
  id: vid(n),
  serverId: sid(serverN),
  projectName: opts.projectName ?? 'admin',
  name,
  description: opts.description ?? null,
  sizeGb,
  status: opts.status ?? 'In Use',
  availabilityZone: opts.availabilityZone ?? 'nova',
  bootable: opts.bootable ?? true,
})

export const VOLUME_FIXTURES: readonly OsServerVolume[] = [
  volume(1, 1, 'volume', 100),
  volume(2, 2, 'nfs-root', 200),
  volume(3, 2, 'nfs-data-01', 500, { bootable: false, description: 'NFS 데이터' }),
  volume(4, 2, 'nfs-data-02', 500, { bootable: false, status: 'Available' }),
  volume(5, 3, 'web-01-root', 50),
  volume(6, 4, 'web-02-root', 50),
  volume(7, 5, 'db-root', 100, { availabilityZone: 'az-2' }),
  volume(8, 5, 'db-data', 1000, { bootable: false, availabilityZone: 'az-2', description: 'DB 데이터 영역' }),
  volume(9, 6, 'db-replica-root', 100, { availabilityZone: 'az-2' }),
  volume(10, 8, 'monitor-root', 20, { projectName: 'service' }),
  volume(11, 9, 'log-root', 50, { projectName: 'service' }),
  volume(12, 11, 'api-root', 50, { projectName: 'service' }),
]

const partition = (
  id: string,
  serverN: number,
  mountPoint: string,
  device: string,
  fileSystem: string,
  totalGb: number,
  usedGb: number,
): OsServerPartition => ({
  id,
  serverId: sid(serverN),
  mountPoint,
  device,
  fileSystem,
  totalGb,
  usedGb,
  availableGb: totalGb - usedGb,
  usagePercent: Math.round((usedGb / totalGb) * 100),
})

export const PARTITION_FIXTURES: readonly OsServerPartition[] = [
  partition('p-1-1', 1, '/', '/dev/vda1', 'xfs', 100, 63),
  partition('p-1-2', 1, '/boot', '/dev/vda2', 'xfs', 1, 0.2),
  partition('p-2-1', 2, '/', '/dev/vda1', 'xfs', 200, 120),
  partition('p-2-2', 2, '/data01', '/dev/vdb1', 'ext4', 500, 410),
  partition('p-2-3', 2, '/data02', '/dev/vdc1', 'ext4', 500, 45),
  partition('p-2-4', 2, '/boot', '/dev/vda2', 'xfs', 1, 0.3),
  partition('p-5-1', 5, '/', '/dev/vda1', 'xfs', 100, 30),
  partition('p-5-2', 5, '/var/lib/mysql', '/dev/vdb1', 'ext4', 1000, 870),
  partition('p-8-1', 8, '/', '/dev/vda1', 'ext4', 20, 11),
  partition('p-8-2', 8, '/var/log', '/dev/vda3', 'ext4', 10, 9),
]

const actionLog = (id: string, serverN: number, requestId: string, action: string, startedAt: string): OsServerActionLog => ({
  id,
  serverId: sid(serverN),
  requestId,
  action,
  startedAt,
})

const CREATE_SERVER_LOGS: readonly OsServerActionLog[] = Array.from({ length: 12 }, (_, i) =>
  actionLog(
    `a-1-${i + 1}`,
    1,
    `req-8f3a${String(i + 1).padStart(4, '0')}`,
    ['create', 'start', 'stop', 'reboot', 'resize', 'rebuild'][i % 6],
    `2026-06-${String(25 - Math.floor(i / 2)).padStart(2, '0')} ${String(9 + i).padStart(2, '0')}:15:00`,
  ),
)

export const ACTION_LOG_FIXTURES: readonly OsServerActionLog[] = [
  ...CREATE_SERVER_LOGS,
  actionLog('a-2-1', 2, 'req-9c01a001', 'create', '2026-06-24 12:58:20'),
  actionLog('a-2-2', 2, 'req-9c01a002', 'stop', '2026-06-26 18:00:00'),
  actionLog('a-3-1', 3, 'req-7b22c001', 'create', '2026-06-23 12:58:20'),
  actionLog('a-5-1', 5, 'req-6d33e001', 'create', '2026-06-21 12:58:20'),
  actionLog('a-5-2', 5, 'req-6d33e002', 'lock', '2026-06-21 13:10:00'),
  actionLog('a-6-1', 6, 'req-6d33f001', 'create', '2026-06-20 12:58:20'),
  actionLog('a-6-2', 6, 'req-6d33f002', 'stop', '2026-06-27 09:00:00'),
  actionLog('a-10-1', 10, 'req-5e44a001', 'create', '2026-06-16 12:58:20'),
]

const alarm = (
  id: string,
  serverN: number,
  policyName: string,
  level: OsServerAlarmPolicy['level'],
  criterion: string,
  notify: boolean,
  createdAt: string,
  zone: string = 'Openstack-A팜',
): OsServerAlarmPolicy => ({
  id,
  serverId: sid(serverN),
  policyName,
  role: '운영자',
  deploymentZone: zone,
  targetResourceType: '가상서버',
  criterion,
  level,
  notify,
  createdBy: 'admin',
  createdAt,
})

export const ALARM_POLICY_FIXTURES: readonly OsServerAlarmPolicy[] = [
  alarm('al-1-1', 1, 'nfs-cpu-high', 'Warning', 'CPU 사용률 > 80% (5분)', true, '2026-06-25 14:00:00'),
  alarm('al-1-2', 1, 'nfs-disk-full', 'Critical', '디스크 사용률 > 90%', true, '2026-06-25 14:05:00'),
  alarm('al-5-1', 5, 'db-mem-high', 'Critical', '메모리 사용률 > 85% (10분)', true, '2026-06-21 13:00:00', 'Openstack-B팜'),
  alarm('al-8-1', 8, 'monitor-heartbeat', 'Info', '응답 없음 3회', false, '2026-06-18 13:00:00'),
]

const tag = (id: string, serverN: number, name: string, description: string | null = null): OsServerTag => ({
  id,
  serverId: sid(serverN),
  name,
  description,
})

export const TAG_FIXTURES: readonly OsServerTag[] = [
  tag('t-1-1', 1, 'nfs', 'NFS 역할'),
  tag('t-1-2', 1, 'dev', '개발 환경'),
  tag('t-2-1', 2, 'nfs', 'NFS 역할'),
  tag('t-2-2', 2, 'prod', '운영 환경'),
  tag('t-3-1', 3, 'web'),
  tag('t-5-1', 5, 'db', '데이터베이스'),
  tag('t-8-1', 8, 'monitoring'),
  tag('t-21-1', 21, 'gpu', 'GPU 학습 노드'),
]

const history = (
  id: string,
  serverN: number,
  operation: string,
  content: string,
  result: OsServerHistory['result'],
  createdAt: string,
  completedAt: string | null,
  user: string = 'admin',
  clientIp: string = '10.10.1.5',
  description: string | null = null,
): OsServerHistory => ({
  id,
  serverId: sid(serverN),
  user,
  clientIp,
  operation,
  content,
  result,
  description,
  createdAt,
  completedAt,
})

const NFS_DEV_HISTORIES: readonly OsServerHistory[] = Array.from({ length: 11 }, (_, i) =>
  history(
    `h-1-${i + 1}`,
    1,
    ['가상서버 생성', '전원 켜기', '전원 끄기', '볼륨 연결', '태그 할당', '사양 변경'][i % 6],
    `cmp-nfs-dev ${['생성', '시작', '정지', '볼륨 volume 연결', '태그 nfs 할당', 'xlarge로 변경'][i % 6]}`,
    i === 7 ? '실패' : i === 10 ? '진행 중' : '성공',
    `2026-06-${String(25 - Math.floor(i / 3)).padStart(2, '0')} ${String(10 + i).padStart(2, '0')}:00:00`,
    i === 10 ? null : `2026-06-${String(25 - Math.floor(i / 3)).padStart(2, '0')} ${String(10 + i).padStart(2, '0')}:02:30`,
    i % 3 === 0 ? 'admin' : 'operator',
    i % 3 === 0 ? '10.10.1.5' : '10.10.1.7',
    i === 7 ? '권한 부족' : null,
  ),
)

export const HISTORY_FIXTURES: readonly OsServerHistory[] = [
  ...NFS_DEV_HISTORIES,
  history('h-2-1', 2, '가상서버 생성', 'cmp-nfs-prod 생성', '성공', '2026-06-24 12:58:20', '2026-06-24 13:01:00'),
  history('h-2-2', 2, '잠금', 'cmp-nfs-prod 잠금 설정', '성공', '2026-06-24 13:05:00', '2026-06-24 13:05:01'),
  history('h-2-3', 2, '전원 끄기', 'cmp-nfs-prod 정지', '성공', '2026-06-26 18:00:00', '2026-06-26 18:00:40'),
  history('h-5-1', 5, '가상서버 생성', 'cmp-db-master 생성', '성공', '2026-06-21 12:58:20', '2026-06-21 13:02:00'),
  history('h-10-1', 10, '전원 끄기', 'cmp-ci-runner 정지', '성공', '2026-06-30 20:00:00', '2026-06-30 20:00:30', 'operator', '10.10.1.7'),
]
