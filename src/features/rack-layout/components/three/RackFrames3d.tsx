import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Color, type InstancedMesh, Matrix4 } from 'three'
import type { Rack3dSceneRack } from '../../types/rack3d'
import { rackFrameGeometry } from './geometry/rackFrameGeometry'
import type { MaterialId } from './geometry/parts'
import type { RackMaterials } from './materials'

interface RackFramesProps {
  racks: Rack3dSceneRack[]
  materials: RackMaterials
  focusedRackId: number | null
  showDetail: boolean
  onFocusRack: (rackId: number) => void
}

const WHITE = new Color('#ffffff')
const DIM = new Color('#3a3d44') // 포커스 외 랙 — 배경(#1b1e24)보다는 밝게 유지해 형태가 남는다
const tmp = new Matrix4()

/**
 * 랙 프레임 인스턴싱 (specs/019 FR-037·042). totalUnits 별 형상 1개를 재질별 InstancedMesh 로
 * 그린다 — 랙 20개도 재질 수(≤5)×2(base/detail) draw call. 포커스 랙 외는 인스턴스 색을 어둡게
 * 해 "흐리게" 표현한다(FR-035 — InstancedMesh 는 인스턴스별 불투명도를 지원하지 않는다).
 * 프레임 클릭 → 포커스(3d-view-contract §5).
 */
export default function RackFrames3d({ racks, materials, focusedRackId, showDetail, onFocusRack }: RackFramesProps) {
  const groups = useMemo(() => {
    const byUnits = new Map<number, Rack3dSceneRack[]>()
    racks.forEach((r) => {
      const list = byUnits.get(r.totalUnits) ?? []
      list.push(r)
      byUnits.set(r.totalUnits, list)
    })
    return [...byUnits.entries()].map(([totalUnits, list]) => ({ totalUnits, list, parts: rackFrameGeometry(totalUnits) }))
  }, [racks])

  return (
    <>
      {groups.map(({ totalUnits, list, parts }) => (
        <group key={totalUnits}>
          {(Object.keys(parts.base) as MaterialId[]).map((id) => (
            <FrameInstances
              key={`b-${id}`}
              geometry={parts.base[id]!}
              material={materials[id]}
              racks={list}
              focusedRackId={focusedRackId}
              interactive={id === 'painted'}
              onFocusRack={onFocusRack}
            />
          ))}
          {(Object.keys(parts.detail) as MaterialId[]).map((id) => (
            <FrameInstances
              key={`d-${id}`}
              geometry={parts.detail[id]!}
              material={materials[id]}
              racks={list}
              focusedRackId={focusedRackId}
              visible={showDetail}
            />
          ))}
        </group>
      ))}
    </>
  )
}

interface FrameInstancesProps {
  geometry: NonNullable<ReturnType<typeof rackFrameGeometry>['base'][MaterialId]>
  material: RackMaterials[MaterialId]
  racks: Rack3dSceneRack[]
  focusedRackId: number | null
  interactive?: boolean
  visible?: boolean
  onFocusRack?: (rackId: number) => void
}

function FrameInstances({ geometry, material, racks, focusedRackId, interactive = false, visible = true, onFocusRack }: FrameInstancesProps) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (mesh === null) return
    racks.forEach((r, i) => {
      const [x, y, z] = r.placement.position
      tmp.makeRotationY(r.placement.rotationY).setPosition(x, y, z)
      mesh.setMatrixAt(i, tmp)
      mesh.setColorAt(i, focusedRackId === null || focusedRackId === r.rack.id ? WHITE : DIM)
    })
    mesh.count = racks.length
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [racks, focusedRackId])

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || onFocusRack === undefined || e.instanceId === undefined) return
    e.stopPropagation()
    const rack = racks[e.instanceId]
    if (rack !== undefined) onFocusRack(rack.rack.id)
  }

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, Math.max(1, racks.length)]}
      castShadow
      receiveShadow
      visible={visible}
      frustumCulled={false}
      onClick={interactive ? handleClick : undefined}
    />
  )
}
