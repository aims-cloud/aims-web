import { sanitizeRackDevices } from '../model/rackLayoutValidation'
import { colorKeyForAssetType } from '../model/rackPresentation'
import type {
  RackDevice,
  RackLayout,
  RackSummary,
  RackUnitHardware,
} from '../types/rackLayout'
import type {
  RackLayoutResponse,
  RackLayoutUnitResponse,
  RackResponse,
  UnitHardwareResponse,
} from './rackLayoutApi'

/**
 * DTO → 렌더링 모델 변환 계층 (specs/019 data-model.md §11).
 * 계약 불일치는 MappingError 로 노출하고 빈 데이터로 숨기지 않는다(FR-025, 024 선례).
 * 메시지에는 필드 경로와 이유만 담고 값은 담지 않는다.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`랙실장도 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '숫자 아님')
  return value
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new MappingError(field, 'boolean 아님')
  return value
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

/** 표시용 문자열 — 부재는 ''(화면에서 '-' 로 그린다). 위치·분류 값이 비면 옵션에서 제외된다. */
function stringOrEmpty(value: unknown, field: string): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

function nullableString(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

/** RACK-LAYOUT-API-UI-DIFF-016: 수치 필드는 null 실측 — 0 으로 대체하지 않는다. */
function nullableNumber(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '숫자 아님')
  return value
}

/** 랙 목록 — id·name·totalUnits 는 렌더·경로 파라미터에 필수라 누락 시 계약 오류. */
export function mapRacks(raw: RackResponse[] | undefined): RackSummary[] {
  if (!Array.isArray(raw)) throw new MappingError('racks', '배열 아님')
  return raw.map((it, index) => {
    const field = `racks[${index}]`
    if (typeof it !== 'object' || it === null) throw new MappingError(field, '객체 아님')
    return {
      id: requireNumber(it.id, `${field}.id`),
      // RACK-LAYOUT-API-UI-DIFF-002: 서버 name 그대로(형식 가정·접두사 생성 없음)
      name: requireString(it.name, `${field}.name`),
      category: stringOrEmpty(it.category, `${field}.category`),
      location: stringOrEmpty(it.location, `${field}.location`),
      floorNo: stringOrEmpty(it.floorNo, `${field}.floorNo`),
      zoneName: stringOrEmpty(it.zoneName, `${field}.zoneName`),
      rowNo: stringOrEmpty(it.rowNo, `${field}.rowNo`),
      positionNo: stringOrEmpty(it.positionNo, `${field}.positionNo`),
      // RACK-LAYOUT-API-UI-DIFF-004: 42 하드코딩 대신 서버 값
      totalUnits: requireNumber(it.totalUnits, `${field}.totalUnits`),
      // RACK-LAYOUT-API-UI-DIFF-032: 정격 용량 — 0 유지, 누락 null
      powerCapacityKw: nullableNumber(it.powerCapacityKw, `${field}.powerCapacityKw`),
    }
  })
}

interface OccupiedUnit {
  unit: number
  unitId: number
  assetName: string
  assetType: string
  bmcEndpointId: string | null
}

/**
 * RACK-LAYOUT-API-UI-DIFF-010 — 다중 U 파생 (미확정: 백엔드 확인 필요)
 * - 화면 요구: 장비를 startUnit·unitSize 로 배치하고 다중 U 블록을 표시(FR-011/014).
 * - API 계약: layout 은 U 단위 점유 배열만 제공하며 startUnit·unitSize 필드가 없다.
 *   `Asset.unitSize` 는 layout `unitId` 와 이어줄 키가 없고 실측 자산 목록도 비어 있다.
 * - 결정: **연속 U + 동일 unitId** 를 한 장비로 병합한다(이름·유형 기반 매칭 금지).
 *   실측 데이터에 다중 U 장비가 없어 규칙은 검증되지 않았다 — 서버가 다중 U 를 같은
 *   unitId 로 표현하면 자동으로 다중 U 블록이 되고, 아니면 1U 블록으로 남는다.
 */
function mergeOccupiedUnits(units: OccupiedUnit[]): RackDevice[] {
  const sorted = [...units].sort((a, b) => a.unit - b.unit)
  const devices: RackDevice[] = []

  for (const current of sorted) {
    const previous = devices.at(-1)
    if (
      previous !== undefined &&
      previous.unitId === current.unitId &&
      previous.startUnit + previous.unitSize === current.unit
    ) {
      previous.unitSize += 1
      continue
    }
    devices.push({
      unitId: current.unitId,
      name: current.assetName,
      type: current.assetType,
      startUnit: current.unit,
      unitSize: 1,
      colorKey: colorKeyForAssetType(current.assetType),
      bmcEndpointId: current.bmcEndpointId,
    })
  }
  return devices
}

/**
 * 랙 레이아웃 — RACK-LAYOUT-API-UI-DIFF-009 로 채택한 실측 계약을 런타임 검증한다.
 * Swagger 는 Map<String,Object> 무형식이라 문서 검증이 불가능하다.
 *
 * 좌표계(RACK-LAYOUT-API-UI-DIFF-024): `unit` 값을 그대로 U 번호로 쓰고
 * U1 = 랙 최하단으로 고정한다. API 에 방향·면(front/rear) 필드가 없어 추론하지 않는다.
 */
export function mapRackLayout(rack: RackSummary, raw: RackLayoutResponse | undefined): RackLayout {
  if (typeof raw !== 'object' || raw === null) throw new MappingError('layout', '객체 아님')
  if (!Array.isArray(raw.units)) throw new MappingError('layout.units', '배열 아님')

  const units: RackLayoutUnitResponse[] = raw.units
  const occupied: OccupiedUnit[] = []

  units.forEach((it, index) => {
    const field = `layout.units[${index}]`
    if (typeof it !== 'object' || it === null) throw new MappingError(field, '객체 아님')
    const unit = requireNumber(it.unit, `${field}.unit`)
    if (!requireBoolean(it.occupied, `${field}.occupied`)) return
    // unitId 없는 점유 슬롯은 상세 조회 키가 없어 장비로 만들 수 없다 — 계약 오류로 드러낸다.
    occupied.push({
      unit,
      unitId: requireNumber(it.unitId, `${field}.unitId`),
      assetName: stringOrEmpty(it.assetName, `${field}.assetName`),
      assetType: stringOrEmpty(it.assetType, `${field}.assetType`),
      bmcEndpointId: nullableString(it.bmcEndpointId, `${field}.bmcEndpointId`),
    })
  })

  // RACK-LAYOUT-API-UI-DIFF-004: 응답 totalUnits 와 units[] 길이가 다르면 실제 슬롯 수를 권위값으로 삼는다.
  const declaredUnits = nullableNumber(raw.totalUnits, 'layout.totalUnits')
  const totalUnits = units.length > 0 ? units.length : (declaredUnits ?? rack.totalUnits)

  const merged = mergeOccupiedUnits(occupied)
  // RACK-LAYOUT-API-UI-DIFF-023: 범위 이탈·중첩은 렌더에서 제외하되 개수를 남겨 랙에 경고로 표시한다.
  // 장비를 이동·축소하거나 임의 배치해 오류를 감추지 않는다.
  const devices = sanitizeRackDevices(totalUnits, merged)

  return {
    rack: { ...rack, totalUnits },
    totalUnits,
    devices,
    excludedUnitCount: merged.length - devices.length,
    // RACK-LAYOUT-API-UI-DIFF-031/032: 서버 집계·전력 용량은 보존만(표시 권위값은 슬롯 집계, 0 유지)
    serverUsedUnits: nullableNumber(raw.usedUnits, 'layout.usedUnits'),
    serverFreeUnits: nullableNumber(raw.freeUnits, 'layout.freeUnits'),
    powerCapacityKw: nullableNumber(raw.powerCapacityKw, 'layout.powerCapacityKw'),
  }
}

/**
 * 하드웨어 상세 — RACK-LAYOUT-API-UI-DIFF-014
 * BMC 미연동 장비는 200 + data 없음(undefined)으로 오며 이는 오류가 아니다.
 * 호출자가 undefined 를 "미연동" 상태로 다루므로 이 함수는 data 가 있을 때만 호출한다.
 */
export function mapUnitHardware(raw: UnitHardwareResponse): RackUnitHardware {
  if (typeof raw !== 'object' || raw === null) throw new MappingError('hardware', '객체 아님')
  const hardware = raw.hardware
  if (typeof hardware !== 'object' || hardware === null) throw new MappingError('hardware.hardware', '객체 아님')

  return {
    // live 누락은 스냅샷으로 간주하지 않고 계약 오류로 드러낸다(실시간/스냅샷 구분이 표시에 직결).
    live: requireBoolean(raw.live, 'hardware.live'),
    collectedAt: nullableString(raw.collectedAt, 'hardware.collectedAt'),
    hardware: {
      endpointId: nullableString(hardware.endpointId, 'hardware.endpointId'),
      manufacturer: nullableString(hardware.manufacturer, 'hardware.manufacturer'),
      model: nullableString(hardware.model, 'hardware.model'),
      serialNumber: nullableString(hardware.serialNumber, 'hardware.serialNumber'),
      hostName: nullableString(hardware.hostName, 'hardware.hostName'),
      powerState: nullableString(hardware.powerState, 'hardware.powerState'),
      health: nullableString(hardware.health, 'hardware.health'),
      cpuModel: nullableString(hardware.cpuModel, 'hardware.cpuModel'),
      cpuCount: nullableNumber(hardware.cpuCount, 'hardware.cpuCount'),
      coreCount: nullableNumber(hardware.coreCount, 'hardware.coreCount'),
      threadCount: nullableNumber(hardware.threadCount, 'hardware.threadCount'),
      memoryGiB: nullableNumber(hardware.memoryGiB, 'hardware.memoryGiB'),
    },
  }
}
