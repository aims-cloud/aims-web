import computeIcon from '../../../shared/assets/icons/menu/compute.svg'
import networkIcon from '../../../shared/assets/icons/menu/network.svg'
import storageIcon from '../../../shared/assets/icons/menu/storage.svg'
import type { MenuItem } from '../types/menu'

/**
 * Figma LNB(PuiZBVgfA7nUCKunjFessY, 591:78943, `Property 1=Openstack`)에
 * **보이는** 항목만으로 구성한 Openstack 메뉴 트리.
 *
 * 전체 매핑: specs/002-layout-redesign/contracts/routes.md 「Openstack 플랫폼」
 * 근거: research R-015-3. 1depth 4개, 2depth 6개(컴퓨트 하위).
 *
 * `네트워크`·`스토리지`·`시스템 / 인프라`는 Figma에서 접힌 채 그려져 하위를
 * 확인할 수 없다. 추측하지 않고 **빈 그룹(`children: []`)**으로 둔다 —
 * chevron이 있는 그룹으로 렌더되고 펼쳐도 자식이 없으며 라우트를 만들지
 * 않는다(clarify 2026-09-30, data-model 9). hidden 프레임(591:78957 등)은
 * 근거로 쓰지 않는다. 디자이너가 하위를 공개하면 routes.md에 행을 추가한다.
 *
 * 경로 접두어 `/openstack`이 곧 플랫폼 판정 기준이다(platform.ts). 이 트리의
 * 모든 path는 그 접두어로 시작해야 하며, CMP 트리(menuTree.ts)의 어떤 path도
 * 이 접두어를 갖지 않아야 한다.
 *
 * `네트워크` 아이콘은 CMP `network.svg`와 path 데이터가 동일해 재사용한다.
 * 나머지 3종은 Figma에서 내려받은 신규 자산이다(손으로 그리지 않음).
 */
export const openstackMenuTree: MenuItem[] = [
  {
    path: '/openstack/compute',
    label: '컴퓨트',
    depth: 1,
    icon: computeIcon,
    children: [
      { path: '/openstack/compute/virtual-server', label: '가상서버', depth: 2 },
      // { path: '/openstack/compute/hypervisor', label: '하이퍼바이저(노드)', depth: 2 },
      // { path: '/openstack/compute/host-aggregate', label: '호스트 집합', depth: 2 },
      { path: '/openstack/compute/flavor', label: '사양', depth: 2 },
      { path: '/openstack/compute/image', label: '이미지', depth: 2 },
      // { path: '/openstack/compute/keypair', label: '키페어', depth: 2 },
    ],
  },
  // 아래 세 그룹은 하위 미확인 — 빈 그룹(research R-015-3, R-015-9-1).
  {
    path: '/openstack/network',
    label: '네트워크',
    depth: 1,
    icon: networkIcon,
    children: [
      { path: '/openstack/network/security-groups', label: '보안 그룹', depth: 2 },
      { path: '/openstack/network/floating-ips', label: '유동 IP', depth: 2 },
    ]
  },
  {
    path: '/openstack/storage',
    label: '스토리지',
    depth: 1,
    icon: storageIcon,
    children: [
      { path: '/openstack/storage/volume', label: '볼륨', depth: 2 },
    ]
  },
  // {
  //   path: '/openstack/system-infra',
  //   label: '시스템 / 인프라',
  //   depth: 1,
  //   icon: systemInfraIcon,
  //   children: [],
  // },
]
