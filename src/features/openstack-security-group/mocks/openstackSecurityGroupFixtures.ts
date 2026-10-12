import type {
  OsRuleDirection,
  OsRuleEtherType,
  OsRuleIpProtocol,
  OsSecurityGroup,
  OsSecurityGroupHistory,
  OsSecurityGroupRule,
} from '../types/openstackSecurityGroup'

/**
 * 결정적 보안 그룹·규칙·행위 이력 fixture (specs/031 data-model.md §4, repository-contract C-4).
 * 모든 값은 리터럴·고정 ID다 — Math.random·Date.now 금지(FR-075). 생성 헬퍼로 분산 생성하지 않고
 * 행마다 명시한다(R-07). Figma 예시 행(`Openstack-A팜 / default / -`)은 전 필드 그대로 두지 않는다
 * (A팜 default에는 설명을 넣는다, SG-DIFF-001).
 *
 * 분포(FR-072~074): 보안 그룹 26건(A팜 14·B팜 12, `default`가 두 배포영역에 각 1건, 설명 null 7건,
 * 60자 초과 설명·40자 초과 이름 각 1건), 규칙 47건(`web-frontend-a` 12건 → 규칙 탭 2페이지, 규칙 0건 그룹 12개,
 * ingress 34·egress 13, IPv6 8, ipProtocol null 15·udp 4·icmp 3, 포트 "전체"·단일·범위, Remote 3형태),
 * 행위 이력 12건(그룹 8개에 1×5·2×2·3×1, 결과 3종, 진행 중 1건). `remoteSecurityGroupName`은
 * 이름이 유일한 보안 그룹만 참조한다(`default`처럼 두 배포영역에 있는 이름은 쓰지 않음).
 * 무결성은 tests/openstack-security-group/fixtureIntegrity.test.ts가 검증한다.
 */

const gid = (n: number): string => `00000000-0000-4000-8002-${String(n).padStart(12, '0')}`
const rid = (n: number): string => `00000000-0000-4000-8012-${String(n).padStart(12, '0')}`
const hid = (n: number): string => `00000000-0000-4000-8022-${String(n).padStart(12, '0')}`

const A = 'Openstack-A팜'
const B = 'Openstack-B팜'

export const SECURITY_GROUP_FIXTURES = [
  { id: gid(1), deploymentZone: A, name: 'default', description: '기본 보안 그룹' },
  { id: gid(2), deploymentZone: B, name: 'web-frontend-b', description: null },
  { id: gid(3), deploymentZone: A, name: 'web-frontend-a', description: '웹 프런트엔드 80·443 허용' },
  { id: gid(4), deploymentZone: B, name: 'default', description: null },
  { id: gid(5), deploymentZone: A, name: 'db-mysql-a', description: 'MySQL 3306 내부 허용' },
  {
    id: gid(6),
    deploymentZone: B,
    name: 'k8s-worker-b',
    description:
      '쿠버네티스 워커 노드 NodePort 30000-32767 및 kubelet 10250 허용 — 운영 클러스터 전용 보안 그룹(설명 길이 검증용)',
  },
  { id: gid(7), deploymentZone: A, name: 'bastion-ssh-a', description: '운영자 SSH 접근' },
  { id: gid(8), deploymentZone: B, name: 'monitoring-prometheus-b', description: null },
  { id: gid(9), deploymentZone: A, name: 'k8s-master-a', description: 'API 서버 6443' },
  { id: gid(10), deploymentZone: B, name: 'db-postgres-b', description: 'PostgreSQL 5432' },
  { id: gid(11), deploymentZone: A, name: 'web-api-gateway-a', description: 'API 게이트웨이 8000-8999' },
  { id: gid(12), deploymentZone: A, name: 'monitoring-grafana-a', description: 'Grafana 3000' },
  { id: gid(13), deploymentZone: B, name: 'bastion-ssh-b', description: null },
  { id: gid(14), deploymentZone: A, name: 'db-redis-cache-a', description: 'Redis 6379' },
  { id: gid(15), deploymentZone: B, name: 'web-static-cdn-origin-b', description: '정적 콘텐츠 원본' },
  { id: gid(16), deploymentZone: A, name: 'k8s-ingress-controller-a', description: null },
  { id: gid(17), deploymentZone: B, name: 'monitoring-alertmanager-b', description: 'Alertmanager 9093' },
  { id: gid(18), deploymentZone: A, name: 'bastion-vpn-concentrator-a', description: 'VPN 집선' },
  { id: gid(19), deploymentZone: B, name: 'db-mongodb-replicaset-b', description: null },
  { id: gid(20), deploymentZone: A, name: 'web-internal-admin-console-a', description: '내부 관리 콘솔' },
  { id: gid(21), deploymentZone: B, name: 'k8s-etcd-b', description: 'etcd 2379-2380' },
  { id: gid(22), deploymentZone: A, name: 'monitoring-node-exporter-a', description: 'Node Exporter 9100' },
  {
    id: gid(23),
    deploymentZone: B,
    name: 'web-legacy-portal-migration-temporary-group-b',
    description: '레거시 포털 마이그레이션 임시',
  },
  { id: gid(24), deploymentZone: A, name: 'db-backup-agent-a', description: null },
  { id: gid(25), deploymentZone: A, name: 'k8s-worker-a', description: '워커 노드' },
  { id: gid(26), deploymentZone: B, name: 'bastion-jump-b', description: '점프 호스트' },
] as const satisfies readonly OsSecurityGroup[]

/** [규칙 번호, 보안 그룹 번호, direction, etherType, ipProtocol, portMin, portMax, remoteIpPrefix, remoteSecurityGroupName] */
const rule = (
  n: number,
  groupNo: number,
  direction: OsRuleDirection,
  etherType: OsRuleEtherType,
  ipProtocol: OsRuleIpProtocol | null,
  portRangeMin: number | null,
  portRangeMax: number | null,
  remoteIpPrefix: string | null,
  remoteSecurityGroupName: string | null,
): OsSecurityGroupRule => ({
  id: rid(n),
  securityGroupId: gid(groupNo),
  direction,
  etherType,
  ipProtocol,
  portRangeMin,
  portRangeMax,
  remoteIpPrefix,
  remoteSecurityGroupName,
})

export const SECURITY_GROUP_RULE_FIXTURES: readonly OsSecurityGroupRule[] = [
  // #3 web-frontend-a — 12건(규칙 탭 2페이지 검증)
  rule(1, 3, 'ingress', 'IPv4', 'tcp', 80, 80, '0.0.0.0/0', null),
  rule(2, 3, 'ingress', 'IPv4', 'tcp', 443, 443, '0.0.0.0/0', null),
  rule(3, 3, 'ingress', 'IPv6', 'tcp', 80, 80, '::/0', null),
  rule(4, 3, 'ingress', 'IPv6', 'tcp', 443, 443, '::/0', null),
  rule(5, 3, 'ingress', 'IPv4', 'tcp', 22, 22, null, 'bastion-ssh-a'),
  rule(6, 3, 'ingress', 'IPv4', 'icmp', null, null, '10.0.0.0/8', null),
  rule(7, 3, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  rule(8, 3, 'egress', 'IPv6', null, null, null, '::/0', null),
  rule(9, 3, 'ingress', 'IPv4', 'tcp', 8000, 8999, null, 'web-api-gateway-a'),
  rule(10, 3, 'ingress', 'IPv4', 'udp', 53, 53, '10.0.0.0/8', null),
  rule(11, 3, 'ingress', 'IPv4', 'tcp', 9100, 9100, null, 'monitoring-node-exporter-a'),
  rule(12, 3, 'egress', 'IPv4', 'tcp', 3306, 3306, null, 'db-mysql-a'),
  // #1 default(A팜) — Remote 둘 다 없는 "전체" 규칙 포함
  rule(13, 1, 'ingress', 'IPv4', null, null, null, null, null),
  rule(14, 1, 'ingress', 'IPv6', null, null, null, null, null),
  rule(15, 1, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  rule(16, 1, 'egress', 'IPv6', null, null, null, '::/0', null),
  // #4 default(B팜) — 같은 이름·다른 ID·다른 규칙
  rule(17, 4, 'ingress', 'IPv4', null, null, null, null, null),
  rule(18, 4, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  rule(19, 4, 'egress', 'IPv6', null, null, null, '::/0', null),
  // #5 db-mysql-a
  rule(20, 5, 'ingress', 'IPv4', 'tcp', 3306, 3306, null, 'web-frontend-a'),
  rule(21, 5, 'ingress', 'IPv4', 'tcp', 22, 22, null, 'bastion-ssh-a'),
  rule(22, 5, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  // #6 k8s-worker-b
  rule(23, 6, 'ingress', 'IPv4', 'tcp', 30000, 32767, '0.0.0.0/0', null),
  rule(24, 6, 'ingress', 'IPv4', 'tcp', 10250, 10250, '192.168.10.0/24', null),
  rule(25, 6, 'ingress', 'IPv4', 'udp', 8472, 8472, '192.168.10.0/24', null),
  rule(26, 6, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  // #7 bastion-ssh-a
  rule(27, 7, 'ingress', 'IPv4', 'tcp', 22, 22, '203.0.113.0/24', null),
  rule(28, 7, 'ingress', 'IPv6', 'tcp', 22, 22, '2001:db8::/32', null),
  rule(29, 7, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  // #9 k8s-master-a
  rule(30, 9, 'ingress', 'IPv4', 'tcp', 6443, 6443, '192.168.10.0/24', null),
  rule(31, 9, 'ingress', 'IPv4', 'tcp', 2379, 2380, null, 'k8s-worker-a'),
  rule(32, 9, 'ingress', 'IPv4', 'icmp', null, null, '192.168.10.0/24', null),
  rule(33, 9, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  // #11 web-api-gateway-a
  rule(34, 11, 'ingress', 'IPv4', 'tcp', 8000, 8999, '10.0.0.0/8', null),
  rule(35, 11, 'ingress', 'IPv4', 'tcp', 443, 443, '0.0.0.0/0', null),
  rule(36, 11, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  // #12 monitoring-grafana-a
  rule(37, 12, 'ingress', 'IPv4', 'tcp', 3000, 3000, '10.0.0.0/8', null),
  rule(38, 12, 'egress', 'IPv4', null, null, null, '0.0.0.0/0', null),
  // #15 web-static-cdn-origin-b
  rule(39, 15, 'ingress', 'IPv4', 'tcp', 80, 80, '0.0.0.0/0', null),
  rule(40, 15, 'ingress', 'IPv6', 'tcp', 80, 80, '::/0', null),
  // #17 monitoring-alertmanager-b
  rule(41, 17, 'ingress', 'IPv4', 'tcp', 9093, 9093, null, 'monitoring-prometheus-b'),
  rule(42, 17, 'ingress', 'IPv4', 'udp', 9094, 9094, null, 'monitoring-prometheus-b'),
  // #20 web-internal-admin-console-a
  rule(43, 20, 'ingress', 'IPv4', 'tcp', 443, 443, null, 'bastion-vpn-concentrator-a'),
  rule(44, 20, 'ingress', 'IPv4', 'icmp', null, null, '10.0.0.0/8', null),
  // #21 k8s-etcd-b
  rule(45, 21, 'ingress', 'IPv4', 'tcp', 2379, 2380, null, 'k8s-worker-b'),
  rule(46, 21, 'ingress', 'IPv4', 'udp', 53, 53, '192.168.10.0/24', null),
  // #25 k8s-worker-a
  rule(47, 25, 'ingress', 'IPv4', 'tcp', 10250, 10250, null, 'k8s-master-a'),
  // 규칙 0건: #2 #8 #10 #13 #14 #16 #18 #19 #22 #23 #24 #26
]

export const SECURITY_GROUP_HISTORY_FIXTURES = [
  {
    id: hid(1),
    targetId: gid(3),
    user: 'fixture-user-01',
    clientIp: '192.0.2.10',
    operation: '보안 그룹 생성',
    content: 'web-frontend-a 보안 그룹 생성',
    result: '성공',
    description: '샘플 이력',
    createdAt: '2026-05-02 09:12:00',
    completedAt: '2026-05-02 09:12:03',
  },
  {
    id: hid(2),
    targetId: gid(3),
    user: 'fixture-user-02',
    clientIp: '192.0.2.11',
    operation: '규칙 추가',
    content: 'web-frontend-a 규칙 추가 (ingress TCP 443)',
    result: '성공',
    description: null,
    createdAt: '2026-05-02 09:20:15',
    completedAt: '2026-05-02 09:20:16',
  },
  {
    id: hid(3),
    targetId: gid(3),
    user: 'fixture-user-01',
    clientIp: '198.51.100.7',
    operation: '규칙 삭제',
    content: 'web-frontend-a 규칙 삭제 (egress IPv6)',
    result: '실패',
    description: '샘플 실패 이력',
    createdAt: '2026-05-03 14:05:40',
    completedAt: '2026-05-03 14:05:41',
  },
  {
    id: hid(4),
    targetId: gid(1),
    user: 'fixture-user-03',
    clientIp: '192.0.2.21',
    operation: '설명 변경',
    content: 'default 설명 변경',
    result: '성공',
    description: null,
    createdAt: '2026-05-04 10:00:00',
    completedAt: '2026-05-04 10:00:01',
  },
  {
    id: hid(5),
    targetId: gid(1),
    user: 'fixture-user-01',
    clientIp: '192.0.2.21',
    operation: '규칙 추가',
    content: 'default 규칙 추가 (ingress 전체)',
    result: '진행 중',
    description: '샘플 진행 중 이력',
    createdAt: '2026-05-05 16:30:00',
    completedAt: null,
  },
  {
    id: hid(6),
    targetId: gid(5),
    user: 'fixture-user-02',
    clientIp: '198.51.100.12',
    operation: '보안 그룹 생성',
    content: 'db-mysql-a 보안 그룹 생성',
    result: '성공',
    description: '샘플 이력',
    createdAt: '2026-05-06 11:11:11',
    completedAt: '2026-05-06 11:11:12',
  },
  {
    id: hid(7),
    targetId: gid(5),
    user: 'fixture-user-02',
    clientIp: '198.51.100.12',
    operation: '규칙 추가',
    content: 'db-mysql-a 규칙 추가 (ingress TCP 3306)',
    result: '성공',
    description: null,
    createdAt: '2026-05-06 11:15:00',
    completedAt: '2026-05-06 11:15:01',
  },
  {
    id: hid(8),
    targetId: gid(6),
    user: 'fixture-user-03',
    clientIp: '192.0.2.33',
    operation: '보안 그룹 생성',
    content: 'k8s-worker-b 보안 그룹 생성',
    result: '성공',
    description: null,
    createdAt: '2026-05-07 08:45:10',
    completedAt: '2026-05-07 08:45:12',
  },
  {
    id: hid(9),
    targetId: gid(9),
    user: 'fixture-user-01',
    clientIp: '192.0.2.10',
    operation: '규칙 추가',
    content: 'k8s-master-a 규칙 추가 (ingress TCP 6443)',
    result: '성공',
    description: '샘플 이력',
    createdAt: '2026-05-08 13:00:00',
    completedAt: '2026-05-08 13:00:02',
  },
  {
    id: hid(10),
    targetId: gid(13),
    user: 'fixture-user-02',
    clientIp: '198.51.100.40',
    operation: '보안 그룹 생성',
    content: 'bastion-ssh-b 보안 그룹 생성',
    result: '성공',
    description: null,
    createdAt: '2026-05-09 09:00:00',
    completedAt: '2026-05-09 09:00:01',
  },
  {
    id: hid(11),
    targetId: gid(17),
    user: 'fixture-user-03',
    clientIp: '192.0.2.55',
    operation: '규칙 삭제',
    content: 'monitoring-alertmanager-b 규칙 삭제 (ingress UDP 9094)',
    result: '성공',
    description: '샘플 이력',
    createdAt: '2026-05-10 17:20:30',
    completedAt: '2026-05-10 17:20:31',
  },
  {
    id: hid(12),
    targetId: gid(23),
    user: 'fixture-user-01',
    clientIp: '198.51.100.8',
    operation: '설명 변경',
    content: 'web-legacy-portal-migration-temporary-group-b 설명 변경',
    result: '실패',
    description: '샘플 실패 이력',
    createdAt: '2026-05-11 12:00:00',
    completedAt: '2026-05-11 12:00:00',
  },
] as const satisfies readonly OsSecurityGroupHistory[]

/** 규칙·이력이 없는 보안 그룹에 돌려주는 공유 빈 배열(C-3 — 같은 참조). */
export const EMPTY_RULES: readonly OsSecurityGroupRule[] = []
export const EMPTY_HISTORIES: readonly OsSecurityGroupHistory[] = []
