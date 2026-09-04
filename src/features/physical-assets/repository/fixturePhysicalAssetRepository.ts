import { assetFromDraft } from '../model/physicalAssetFormMapper'
import type { PhysicalAsset } from '../types/physicalAsset'
import type { PhysicalAssetRepository } from './physicalAssetRepository'

/**
 * 세션 메모리 fixture 구현 (015/017 선례 — specs/020 contracts C-2).
 * 자산 id는 결정적 카운터로 발급한다(Math.random·현재 시각 금지, FR-018).
 * top-level 7건 + 하위 자산 — Alpha·Echo가 하위 보유(확장 검증),
 * 하위 전용 이름(node) 포함(하위 검색 → 부모 표시 검증, FR-007).
 */

interface AssetSeed {
  id: string
  name: string
  parentId?: string
  serialNumber: string
  major?: string
  middle?: string
  minor?: string
  detail?: string
  dataCenter?: string
  rackLocation?: string
  mountPoint?: string
  unitSize?: number
  systemType?: string
  hostName?: string
}

function buildAsset(seed: AssetSeed): PhysicalAsset {
  return {
    id: seed.id,
    name: seed.name,
    parentId: seed.parentId ?? null,
    systemType: seed.systemType ?? '정보계시스템',
    classification: {
      major: seed.major ?? '서버',
      middle: seed.middle ?? 'Linux서버',
      minor: seed.minor ?? 'x86',
      detail: seed.detail ?? 'Ubuntu',
    },
    location: {
      dataCenter: seed.dataCenter ?? '서울센터',
      rackLocation: seed.rackLocation ?? 'DCOJ-2F-Z1-01-02',
      mountPoint: seed.mountPoint ?? 'F-10U',
      unitSize: seed.unitSize ?? 2,
    },
    business: {
      system: '정보게시스템',
      businessName: '운영서버',
      hostName: seed.hostName ?? seed.name.toLowerCase(),
      serverName: 'server_01',
    },
    equipment: {
      dependency: '',
      manufacturer: 'INNOGRID',
      modelName: `IG-${seed.id.toUpperCase()}`,
      equipmentType: '랙마운트',
      serialNumber: seed.serialNumber,
      power: 350,
      installedAt: '2025-11-16',
    },
    resource: {
      modelName: 'Xeon Silver 4310',
      clockGhz: '2.4',
      sockets: 2,
      cores: 12,
      totalCores: 24,
      memoryGb: '64',
    },
    os: { osVersion: 'Ubuntu 22.04', installedAt: '2025-11-20' },
    ips: [{ ipType: '관리', ipAddress: `10.0.0.${seed.id.replace(/\D/g, '') || '1'}` }],
    status: { status: '운영', remaining: '3년', operationStartedAt: '2025-12-01' },
    remarks: [],
  }
}

const INITIAL_ASSETS: PhysicalAsset[] = [
  buildAsset({ id: 'asset-1', name: 'Alpha', serialNumber: 'GGC878S87AS' }),
  // Alpha 하위 — 하위 전용 이름(node)·시리얼로 부모 포함 검색 검증
  buildAsset({
    id: 'asset-2',
    name: 'Bravo-node-1',
    parentId: 'asset-1',
    serialNumber: 'SN-BRV-001',
    middle: 'Linux서버',
    unitSize: 1,
  }),
  buildAsset({
    id: 'asset-3',
    name: 'Delta-node-2',
    parentId: 'asset-1',
    serialNumber: 'SN-DLT-002',
    unitSize: 1,
  }),
  buildAsset({
    id: 'asset-4',
    name: 'Charlie',
    serialNumber: 'GGC512K11BX',
    major: '네트워크',
    middle: '스위치',
    minor: 'L3',
    detail: 'Core',
    rackLocation: 'DCOJ-2F-Z1-02-01',
    unitSize: 1,
    systemType: '네트워크시스템',
  }),
  buildAsset({ id: 'asset-5', name: 'Echo', serialNumber: 'GGC633P22CY', unitSize: 4 }),
  buildAsset({
    id: 'asset-6',
    name: 'Foxtrot-node-1',
    parentId: 'asset-5',
    serialNumber: 'SN-FXT-001',
    unitSize: 1,
  }),
  buildAsset({
    id: 'asset-7',
    name: 'Golf',
    serialNumber: 'GGC744Q33DZ',
    major: '스토리지',
    middle: 'NAS',
    minor: 'NFS',
    detail: 'v4',
    dataCenter: '부산센터',
    rackLocation: 'DCOB-1F-Z1-01-01',
    mountPoint: 'F-20U',
    unitSize: 3,
  }),
  buildAsset({
    id: 'asset-8',
    name: 'Hotel',
    serialNumber: 'GGC855R44EA',
    dataCenter: '부산센터',
    rackLocation: 'DCOB-1F-Z2-01-01',
  }),
  buildAsset({ id: 'asset-9', name: 'India', serialNumber: 'GGC966S55FB', unitSize: 1 }),
]

let assets: PhysicalAsset[] = [...INITIAL_ASSETS]
let assetCounter = INITIAL_ASSETS.length
const listeners = new Set<() => void>()

function emitChange(next: PhysicalAsset[]) {
  assets = next
  listeners.forEach((listener) => listener())
}

export const fixturePhysicalAssetRepository: PhysicalAssetRepository = {
  list() {
    return assets
  },

  create(draft) {
    assetCounter += 1
    const created: PhysicalAsset = {
      ...assetFromDraft(draft),
      id: `asset-${assetCounter}`,
    }
    emitChange([...assets, created])
    return created
  },

  update(id, draft) {
    const existing = assets.find((asset) => asset.id === id)
    if (existing === undefined) return undefined
    const updated: PhysicalAsset = {
      ...assetFromDraft(draft, existing),
      id: existing.id,
    }
    emitChange(assets.map((asset) => (asset.id === id ? updated : asset)))
    return updated
  },

  remove(id) {
    // 연쇄 삭제하지 않는다 — 자식 있는 자산의 차단은 UI가 선행 처리(FR-010)
    emitChange(assets.filter((asset) => asset.id !== id))
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
