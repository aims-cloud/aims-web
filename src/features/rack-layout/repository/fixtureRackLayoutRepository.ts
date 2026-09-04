import type { RackLayout } from '../types/rackLayout'
import type { RackLayoutRepository } from './rackLayoutRepository'

/**
 * 읽기 전용 fixture 구현 (specs/019 data-model §8 — 013/016/018 선례).
 * 랙 8개(고유 id·이름), 장소 2곳(DCOJ·DCOB)·분류 2종, 랙별 상이한 결정적
 * 장비 배치(겹침·42U 범위 초과 없음 — sanitize는 방어 계층일 뿐).
 * startUnit=1은 랙 최하단 U. Math.random·현재 시각 미사용(FR-022).
 * host_008은 [DCOJ]2F-Z2-01-01에만 실장 — 장비명 검색 검증용.
 */

const RACKS: RackLayout[] = [
  {
    id: 'rack-dcoj-2f-z1-01-01',
    name: '[DCOJ]2F-Z1-01-01',
    classification: '서버랙',
    place: 'DCOJ',
    floor: '2F',
    zone: 'Z1',
    row: '01',
    position: '01',
    totalUnits: 42,
    devices: [
      { id: 'd-101', name: 'host_003', type: '서버', startUnit: 39, unitSize: 1, colorKey: 'purple' },
      { id: 'd-102', name: 'host_004', type: '서버', startUnit: 38, unitSize: 1, colorKey: 'green' },
      { id: 'd-103', name: 'host_005', type: '네트워크', startUnit: 37, unitSize: 1, colorKey: 'blue' },
      { id: 'd-104', name: 'innogrid', type: '서버', startUnit: 24, unitSize: 5, colorKey: 'green' },
      { id: 'd-105', name: 'host_002', type: '스토리지', startUnit: 12, unitSize: 3, colorKey: 'purple' },
    ],
  },
  {
    id: 'rack-dcoj-2f-z1-01-02',
    name: '[DCOJ]2F-Z1-01-02',
    classification: '서버랙',
    place: 'DCOJ',
    floor: '2F',
    zone: 'Z1',
    row: '01',
    position: '02',
    totalUnits: 42,
    devices: [
      { id: 'd-201', name: 'host_001', type: '서버', startUnit: 33, unitSize: 9, colorKey: 'green' },
      { id: 'd-202', name: 'host_001', type: '네트워크', startUnit: 20, unitSize: 2, colorKey: 'blue' },
      { id: 'd-203', name: 'innogrid', type: '서버', startUnit: 13, unitSize: 3, colorKey: 'green' },
    ],
  },
  {
    id: 'rack-dcoj-2f-z1-02-01',
    name: '[DCOJ]2F-Z1-02-01',
    classification: '네트워크랙',
    place: 'DCOJ',
    floor: '2F',
    zone: 'Z1',
    row: '02',
    position: '01',
    totalUnits: 42,
    devices: [
      { id: 'd-301', name: 'host_006', type: '네트워크', startUnit: 30, unitSize: 2, colorKey: 'purple' },
      { id: 'd-302', name: 'host_007', type: '네트워크', startUnit: 28, unitSize: 1, colorKey: 'blue' },
      { id: 'd-303', name: 'host_001', type: '서버', startUnit: 16, unitSize: 2, colorKey: 'purple' },
      { id: 'd-304', name: 'host_001', type: '서버', startUnit: 14, unitSize: 2, colorKey: 'purple' },
      { id: 'd-305', name: 'host_009', type: '네트워크', startUnit: 8, unitSize: 1, colorKey: 'blue' },
    ],
  },
  {
    id: 'rack-dcoj-2f-z2-01-01',
    name: '[DCOJ]2F-Z2-01-01',
    classification: '서버랙',
    place: 'DCOJ',
    floor: '2F',
    zone: 'Z2',
    row: '01',
    position: '01',
    totalUnits: 42,
    devices: [
      { id: 'd-401', name: 'host_001', type: '서버', startUnit: 33, unitSize: 9, colorKey: 'green' },
      { id: 'd-402', name: 'host_001', type: '네트워크', startUnit: 20, unitSize: 2, colorKey: 'blue' },
      { id: 'd-403', name: 'host_008', type: '서버', startUnit: 13, unitSize: 3, colorKey: 'green' },
      { id: 'd-404', name: 'host_010', type: '스토리지', startUnit: 6, unitSize: 1, colorKey: 'purple' },
    ],
  },
  {
    id: 'rack-dcoj-3f-z1-01-01',
    name: '[DCOJ]3F-Z1-01-01',
    classification: '서버랙',
    place: 'DCOJ',
    floor: '3F',
    zone: 'Z1',
    row: '01',
    position: '01',
    totalUnits: 42,
    devices: [
      { id: 'd-501', name: 'host_011', type: '서버', startUnit: 39, unitSize: 1, colorKey: 'purple' },
      { id: 'd-502', name: 'host_012', type: '서버', startUnit: 38, unitSize: 1, colorKey: 'green' },
      { id: 'd-503', name: 'host_013', type: '네트워크', startUnit: 36, unitSize: 1, colorKey: 'blue' },
      { id: 'd-504', name: 'host_001', type: '서버', startUnit: 22, unitSize: 5, colorKey: 'green' },
      { id: 'd-505', name: 'host_014', type: '스토리지', startUnit: 10, unitSize: 2, colorKey: 'purple' },
      { id: 'd-506', name: 'host_015', type: '네트워크', startUnit: 7, unitSize: 1, colorKey: 'blue' },
    ],
  },
  {
    id: 'rack-dcob-1f-z1-01-01',
    name: '[DCOB]1F-Z1-01-01',
    classification: '서버랙',
    place: 'DCOB',
    floor: '1F',
    zone: 'Z1',
    row: '01',
    position: '01',
    totalUnits: 42,
    devices: [
      { id: 'd-601', name: 'innogrid', type: '서버', startUnit: 30, unitSize: 5, colorKey: 'green' },
      { id: 'd-602', name: 'host_016', type: '네트워크', startUnit: 24, unitSize: 1, colorKey: 'blue' },
      { id: 'd-603', name: 'host_017', type: '스토리지', startUnit: 12, unitSize: 3, colorKey: 'purple' },
    ],
  },
  {
    id: 'rack-dcob-1f-z1-01-02',
    name: '[DCOB]1F-Z1-01-02',
    classification: '네트워크랙',
    place: 'DCOB',
    floor: '1F',
    zone: 'Z1',
    row: '01',
    position: '02',
    totalUnits: 42,
    devices: [
      { id: 'd-701', name: 'host_018', type: '네트워크', startUnit: 40, unitSize: 1, colorKey: 'blue' },
      { id: 'd-702', name: 'host_019', type: '네트워크', startUnit: 38, unitSize: 1, colorKey: 'blue' },
      { id: 'd-703', name: 'host_020', type: '서버', startUnit: 25, unitSize: 2, colorKey: 'purple' },
      { id: 'd-704', name: 'host_021', type: '서버', startUnit: 15, unitSize: 4, colorKey: 'green' },
    ],
  },
  {
    id: 'rack-dcob-1f-z2-01-01',
    name: '[DCOB]1F-Z2-01-01',
    classification: '서버랙',
    place: 'DCOB',
    floor: '1F',
    zone: 'Z2',
    row: '01',
    position: '01',
    totalUnits: 42,
    devices: [
      { id: 'd-801', name: 'host_022', type: '서버', startUnit: 34, unitSize: 7, colorKey: 'green' },
      { id: 'd-802', name: 'host_023', type: '네트워크', startUnit: 27, unitSize: 1, colorKey: 'blue' },
      { id: 'd-803', name: 'host_024', type: '스토리지', startUnit: 18, unitSize: 2, colorKey: 'purple' },
      { id: 'd-804', name: 'host_025', type: '서버', startUnit: 9, unitSize: 1, colorKey: 'green' },
    ],
  },
]

export const fixtureRackLayoutRepository: RackLayoutRepository = {
  listRacks() {
    return RACKS
  },
}
