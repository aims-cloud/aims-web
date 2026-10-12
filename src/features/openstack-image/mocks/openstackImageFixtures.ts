import type { OsImage, OsImageDiskFormat, OsImageStatus, OsImageVisibility } from '../types/openstackImage'

/**
 * 결정적 이미지 fixture (specs/030 data-model.md §3, repository-contract C-4).
 * 모든 값은 리터럴·고정 ID다 — Math.random·Date.now 금지(FR-050).
 * Figma 611:18317의 예시 행(Openstack-A팜 / OP-Rocky-9.6-Minimal-10G / Active / qcow2 / 40 GB / 공용 / 아니오,
 * 전체 326)은 자리표시자이므로 전 필드가 같은 레코드를 두지 않는다(spec DIFF). 접두어 `OP-Rocky-`는 명명 관행으로만 쓴다.
 *
 * 분포(FR-052): 27건(10/10/7 → 3페이지), 배포영역 A팜 15·B팜 12,
 * status Active 18·Queued 3·Saving 3·Deactivated 3, diskFormat qcow2 17·raw 5·iso 3·vmdk 2,
 * sizeMb 1024 배수 다수 + 비배수(12·16·24·512·700·1536·3500), visibility public 20·private 7,
 * isProtected true 7건, 60자 초과 이름 1건(#8)·공백 포함 이름 1건(#23), 배열 순서는 상태·크기 비정렬.
 * 무결성은 tests/openstack-image/fixtureIntegrity.test.ts가 검증한다.
 */

const iid = (n: number): string => `00000000-0000-4000-8001-${String(n).padStart(12, '0')}`

const A = 'Openstack-A팜'
const B = 'Openstack-B팜'

/** [n, zone, name, status, diskFormat, sizeMb, visibility, isProtected] */
type Seed = readonly [number, string, string, OsImageStatus, OsImageDiskFormat, number, OsImageVisibility, boolean]

const SEEDS: readonly Seed[] = [
  [1, A, 'OP-Rocky-9.6-Minimal-10G', 'Active', 'qcow2', 20480, 'public', false],
  [2, B, 'OP-Rocky-9.6-Generic-20G', 'Active', 'qcow2', 40960, 'public', true],
  [3, A, 'OP-Rocky-8.10-Minimal-10G', 'Deactivated', 'qcow2', 10240, 'private', false],
  [4, B, 'OP-Rocky-9.4-Base-10G', 'Active', 'raw', 10240, 'public', false],
  [5, A, 'OP-Ubuntu-24.04-Minimal-10G', 'Active', 'qcow2', 8192, 'public', true],
  [6, A, 'OP-Ubuntu-22.04-Server-20G', 'Active', 'qcow2', 20480, 'public', false],
  [7, B, 'OP-Ubuntu-20.04-Server-20G', 'Deactivated', 'qcow2', 20480, 'public', false],
  [
    8,
    A,
    'OP-Ubuntu-24.04-LTS-Server-Cloud-Minimal-With-Cloud-Init-And-Qemu-Guest-Agent-amd64',
    'Saving',
    'qcow2',
    3500,
    'private',
    false,
  ],
  [9, B, 'OP-CentOS-Stream-9-Generic-10G', 'Active', 'qcow2', 10240, 'public', true],
  [10, A, 'OP-CentOS-7.9-Legacy-10G', 'Deactivated', 'qcow2', 10240, 'public', false],
  [11, B, 'OP-Windows-Server-2022-Std-60G', 'Active', 'vmdk', 61440, 'public', true],
  [12, A, 'OP-Windows-Server-2019-Std-60G', 'Active', 'vmdk', 61440, 'private', true],
  [13, B, 'OP-Debian-12-Minimal-10G', 'Active', 'qcow2', 4096, 'public', false],
  [14, A, 'OP-Debian-11-Base-10G', 'Active', 'raw', 10240, 'public', false],
  [15, B, 'OP-AlmaLinux-9.4-Generic-10G', 'Active', 'qcow2', 10240, 'public', false],
  [16, A, 'OP-Fedora-40-Cloud-Base-10G', 'Queued', 'qcow2', 12, 'public', false],
  [17, B, 'custom-db-postgres-16', 'Active', 'qcow2', 81920, 'private', false],
  [18, A, 'custom-web-nginx-1.26', 'Active', 'qcow2', 2048, 'private', true],
  [19, B, 'custom-cache-redis-7', 'Saving', 'raw', 1536, 'private', true],
  [20, A, 'custom-gpu-cuda-12.4', 'Active', 'raw', 40960, 'private', false],
  [21, B, 'cirros-0.6.2-x86_64', 'Active', 'qcow2', 24, 'public', false],
  [22, A, 'cirros-0.5.2-x86_64', 'Queued', 'qcow2', 16, 'public', false],
  [23, B, 'OP-Rocky-9.6-Minimal-10G ISO Installer', 'Active', 'iso', 700, 'public', false],
  [24, A, 'OP-Ubuntu-24.04-Desktop-ISO', 'Saving', 'iso', 5120, 'public', false],
  [25, B, 'OP-Windows-Server-2022-ISO', 'Queued', 'iso', 5120, 'public', false],
  [26, A, 'OP-Alpine-3.20-Virt-Minimal', 'Active', 'raw', 512, 'public', false],
  [27, A, 'OP-Rocky-9.6-Cloud-Base-10G', 'Active', 'qcow2', 10240, 'public', false],
]

export const IMAGE_FIXTURES: readonly OsImage[] = SEEDS.map(
  ([n, deploymentZone, name, status, diskFormat, sizeMb, visibility, isProtected]) => ({
    id: iid(n),
    deploymentZone,
    name,
    status,
    diskFormat,
    sizeMb,
    visibility,
    isProtected,
  }),
) satisfies readonly OsImage[]
