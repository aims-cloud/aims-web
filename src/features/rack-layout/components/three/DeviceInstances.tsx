import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Color, type InstancedMesh, Matrix4 } from 'three'
import type { RackDevice, RackSummary } from '../../types/rackLayout'
import type { Rack3dSceneRack } from '../../types/rack3d'
import { collectDevices, type PlacedDevice } from '../../model/rack3dScene'
export type { PlacedDevice } from '../../model/rack3dScene'
import { deviceGeometry } from './geometry/deviceGeometry'
import type { MaterialId } from './geometry/parts'
import type { RackMaterials } from './materials'

interface DeviceInstancesProps {
  racks: Rack3dSceneRack[]
  materials: RackMaterials
  focusedRackId: number | null
  hoveredUnitId: number | null
  /** 패널 선택 장비 — hover 와 별도의 선택 강조(Phase 3 FR-052) */
  selectedUnitId: number | null
  showDetail: boolean
  onHover: (device: PlacedDevice | null) => void
  onSelect: (rack: RackSummary, device: RackDevice) => void
}

const WHITE = new Color('#ffffff')
const DIM = new Color('#3a3d44') // 포커스 외 랙 — 배경(#1b1e24)보다는 밝게 유지해 형태가 남는다
const HOVER = new Color('#8fc0ff') // 차콜 배경 대비 hover 강조(하늘색 틴트)
const SELECTED = new Color('#ffd166') // 패널 선택 장비 — hover 와 구분되는 강조(상태 색이 아님, FR-048)
const tmp = new Matrix4()

/**
 * 장비 인스턴싱 (specs/019 FR-037·047). 위치·높이는 데이터 `startUnit`·`unitSize` 파생값이며
 * 스케일·보정 없이 그대로 쓴다. hover/click 은 섀시(painted) 파트에서만 받아 instanceId → 장비로 푼다.
 */
export default function DeviceInstances({ racks, materials, focusedRackId, hoveredUnitId, selectedUnitId, showDetail, onHover, onSelect }: DeviceInstancesProps) {
  const templates = useMemo(() => {
    const all = collectDevices(racks)
    const byKey = new Map<string, PlacedDevice[]>()
    all.forEach((d) => {
      const key = `${d.placement.kind}-${d.placement.device.unitSize}`
      const list = byKey.get(key) ?? []
      list.push(d)
      byKey.set(key, list)
    })
    return [...byKey.entries()].map(([key, list]) => ({
      key,
      list,
      parts: deviceGeometry(list[0].placement.kind, list[0].placement.device.unitSize),
    }))
  }, [racks])

  return (
    <>
      {templates.map(({ key, list, parts }) => (
        <group key={key}>
          {(Object.keys(parts.base) as MaterialId[]).map((id) => (
            <DevicePart
              key={`b-${id}`}
              geometry={parts.base[id]!}
              material={materials[id]}
              devices={list}
              focusedRackId={focusedRackId}
              hoveredUnitId={hoveredUnitId}
              selectedUnitId={selectedUnitId}
              interactive={id === 'painted' || id === 'plastic'}
              onHover={onHover}
              onSelect={onSelect}
            />
          ))}
          {(Object.keys(parts.detail) as MaterialId[]).map((id) => (
            <DevicePart
              key={`d-${id}`}
              geometry={parts.detail[id]!}
              material={materials[id]}
              devices={list}
              focusedRackId={focusedRackId}
              hoveredUnitId={hoveredUnitId}
              selectedUnitId={selectedUnitId}
              visible={showDetail}
            />
          ))}
        </group>
      ))}
    </>
  )
}

interface DevicePartProps {
  geometry: NonNullable<ReturnType<typeof deviceGeometry>['base'][MaterialId]>
  material: RackMaterials[MaterialId]
  devices: PlacedDevice[]
  focusedRackId: number | null
  hoveredUnitId: number | null
  selectedUnitId: number | null
  interactive?: boolean
  visible?: boolean
  onHover?: (device: PlacedDevice | null) => void
  onSelect?: (rack: RackSummary, device: RackDevice) => void
}

function DevicePart({ geometry, material, devices, focusedRackId, hoveredUnitId, selectedUnitId, interactive = false, visible = true, onHover, onSelect }: DevicePartProps) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (mesh === null) return
    devices.forEach((d, i) => {
      const [x, y, z] = d.world
      tmp.identity().setPosition(x, y, z)
      mesh.setMatrixAt(i, tmp)
      const dim = focusedRackId !== null && focusedRackId !== d.rackId
      const hovered = hoveredUnitId !== null && hoveredUnitId === d.placement.unitId
      const selected = selectedUnitId !== null && selectedUnitId === d.placement.unitId
      mesh.setColorAt(i, hovered ? HOVER : selected ? SELECTED : dim ? DIM : WHITE)
    })
    mesh.count = devices.length
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [devices, focusedRackId, hoveredUnitId, selectedUnitId])

  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>): PlacedDevice | undefined =>
    e.instanceId === undefined ? undefined : devices[e.instanceId]

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, Math.max(1, devices.length)]}
      castShadow
      receiveShadow
      visible={visible}
      frustumCulled={false}
      onPointerMove={
        interactive
          ? (e) => {
              const d = pick(e)
              if (d !== undefined) {
                e.stopPropagation()
                onHover?.(d)
              }
            }
          : undefined
      }
      onPointerOut={interactive ? () => onHover?.(null) : undefined}
      onClick={
        interactive
          ? (e) => {
              const d = pick(e)
              if (d !== undefined) {
                e.stopPropagation()
                onSelect?.(d.rack, d.placement.device)
              }
            }
          : undefined
      }
    />
  )
}
