import type { OsFlavor, OsFlavorHistory } from '../types/openstackFlavor'

/**
 * 결정적 사양 fixture (specs/029 data-model.md §3, repository-contract C-4).
 * 모든 값은 리터럴·고정 ID다 — Math.random·Date.now 금지(FR-060).
 * Figma 608:198910·609:11586의 예시 수치(4 vCores/12 GB/40 GB, 2/4 MB/10 GB, 전체 326)는
 * 서로 상충하는 자리표시자이므로 계약으로 복사하지 않는다(spec DIFF-002).
 *
 * 분포(FR-062): 26건(10/10/6 → 3페이지), 배포영역 A팜 14·B팜 12, 접두어 m1./c2./r2./g1./custom-,
 * vCores 1~64 동률 포함, memoryMb 512~65536(1536은 "1536 MB" 표시 검증용), rootDiskGb 0 1건,
 * ephemeral·swap 0 다수, rxTxFactor 1/1.5/2, isPublic false 5건, 배열 순서는 vCores 비정렬.
 * 무결성은 tests/openstack-flavor/fixtureIntegrity.test.ts가 검증한다.
 */

const fid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const A = 'Openstack-A팜'
const B = 'Openstack-B팜'

/** [n, zone, name, vcpus, memoryMb, rootDiskGb, ephemeralDiskGb, swapDiskGb, rxTxFactor, isPublic] */
type Seed = readonly [number, string, string, number, number, number, number, number, number, boolean]

const SEEDS: readonly Seed[] = [
  [1, A, 'm1.tiny', 1, 512, 1, 0, 0, 1, true],
  [2, A, 'm1.small', 1, 2048, 20, 0, 0, 1, true],
  [3, B, 'm1.medium', 2, 4096, 40, 0, 0, 1, true],
  [4, A, 'm1.large', 4, 8192, 80, 0, 0, 1, true],
  [5, B, 'm1.xlarge', 8, 16384, 160, 0, 0, 1, true],
  [6, A, 'c2.large', 4, 4096, 50, 10, 0, 1, true],
  [7, B, 'c2.xlarge', 8, 8192, 100, 20, 0, 1.5, true],
  [8, A, 'c2.2xlarge', 16, 16384, 200, 40, 2, 1.5, true],
  [9, B, 'r2.large', 2, 16384, 50, 0, 2, 1, true],
  [10, A, 'r2.xlarge', 4, 32768, 100, 0, 4, 1, true],
  [11, A, 'r2.2xlarge', 8, 65536, 200, 0, 8, 1, false],
  [12, B, 'g1.small', 4, 8192, 80, 100, 0, 2, true],
  [13, A, 'g1.large', 16, 32768, 160, 200, 0, 2, false],
  [14, B, 'custom-db-01', 8, 24576, 120, 0, 4, 1, false],
  [15, A, 'custom-web-01', 2, 1536, 20, 0, 0, 1, true],
  [16, B, 'custom-cache-01', 2, 6144, 0, 0, 0, 1, true],
  [17, A, 'm2.large', 4, 6144, 60, 0, 1, 1, true],
  [18, B, 'm2.xlarge', 8, 12288, 120, 0, 2, 1, true],
  [19, A, 'c3.medium', 2, 2048, 30, 5, 0, 1, true],
  [20, B, 'c3.large', 4, 3072, 60, 10, 0, 1.5, true],
  [21, A, 't1.micro', 1, 1024, 10, 0, 0, 1, true],
  [22, B, 't1.small', 1, 1024, 20, 0, 1, 1, true],
  [23, A, 'hpc.64c', 64, 65536, 500, 500, 16, 2, false],
  [24, B, 'hpc.32c', 32, 32768, 400, 400, 8, 2, false],
  [25, A, 'custom-batch-01', 16, 4096, 100, 50, 0, 1, true],
  [26, B, 'custom-edge-01', 2, 512, 8, 0, 0, 1, true],
]

export const FLAVOR_FIXTURES: readonly OsFlavor[] = SEEDS.map(
  ([n, deploymentZone, name, vcpus, memoryMb, rootDiskGb, ephemeralDiskGb, swapDiskGb, rxTxFactor, isPublic]) =>
    ({
      id: fid(n),
      deploymentZone,
      name,
      vcpus,
      memoryMb,
      rootDiskGb,
      ephemeralDiskGb,
      swapDiskGb,
      rxTxFactor,
      isPublic,
    }) satisfies OsFlavor,
)

/** 행위 이력은 실제 기록처럼 생성하지 않는다(사용자 요구, FR-041). 항상 이 동일 참조를 반환한다. */
export const EMPTY_HISTORIES: readonly OsFlavorHistory[] = Object.freeze([])
