import { Html } from '@react-three/drei'
import { Button } from '@innogrid/ui'
import type { RackLayoutState } from '../../hooks/useRackLayoutQueries'
import { RACK_3D_DEFAULTS } from '../../model/rack3dDefaults'
import { rackFrameHeight } from '../../model/rack3dScene'
import { MODEL_KIND_LABELS } from '../../model/rackPresentation'
import type { Rack3dSceneRack } from '../../types/rack3d'
import type { PlacedDevice } from './DeviceInstances'

interface RackOverlaysProps {
  racks: Rack3dSceneRack[]
  stateByRackId: ReadonlyMap<number, RackLayoutState>
  errorMessageByRackId: ReadonlyMap<number, string>
  onRetry: (rackId: number) => void
  hovered: PlacedDevice | null
}

/**
 * 캔버스 안 DOM 오버레이 (drei Html). 랙 이름은 서버 `name` 그대로(DIFF-002).
 * 랙 단위 로딩·오류·재시도·제외 슬롯 경고는 2D `RackFrame` 과 같은 문구·동작(US9-9, DIFF-020·023).
 * 툴팁에는 치수(mm)·제조사를 표시하지 않는다(3d-view-contract §7).
 */
export default function RackOverlays({ racks, stateByRackId, errorMessageByRackId, onRetry, hovered }: RackOverlaysProps) {
  return (
    <>
      {racks.map((r) => {
        const [x, , z] = r.placement.position
        const top = rackFrameHeight(r.totalUnits, RACK_3D_DEFAULTS)
        const state = stateByRackId.get(r.rack.id) ?? 'idle'
        const error = errorMessageByRackId.get(r.rack.id)
        return (
          <group key={r.rack.id} position={[x, 0, z]}>
            <Html center position={[0, top + 0.12, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
              <div className="whitespace-nowrap rounded-[4px] border border-white/15 bg-[#2a2e36]/95 px-2 py-0.5 text-[12px] font-semibold text-white shadow-md">
                {r.rack.name}
              </div>
            </Html>
            {r.layout === null && (
              <Html center position={[0, top / 2, RACK_3D_DEFAULTS.rackDepthM / 2 + 0.02]} zIndexRange={[20, 0]}>
                <div className="flex w-[180px] flex-col items-center gap-2 rounded-[4px] border border-gray-75 bg-white/95 p-2 text-center text-[12px] shadow-sm">
                  {state === 'error' ? (
                    <>
                      <p role="alert" className="font-medium text-red-500">
                        {error ?? '슬롯 정보를 불러오지 못했습니다.'}
                      </p>
                      <Button size="small" color="secondary" onClick={() => onRetry(r.rack.id)}>
                        재시도
                      </Button>
                    </>
                  ) : (
                    <p className="font-medium text-gray-500">
                      {state === 'pending' ? '슬롯 정보를 불러오는 중입니다.' : '조회 대기 중입니다.'}
                    </p>
                  )}
                </div>
              </Html>
            )}
            {r.excludedUnitCount > 0 && (
              <Html center position={[0, RACK_3D_DEFAULTS.baseHeightM / 2, RACK_3D_DEFAULTS.rackDepthM / 2 + 0.02]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
                <p role="status" className="whitespace-nowrap rounded-[4px] bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 shadow-sm">
                  표시할 수 없는 슬롯 {r.excludedUnitCount}개
                </p>
              </Html>
            )}
          </group>
        )
      })}
      {hovered !== null && (
        <Html
          position={[hovered.world[0], hovered.world[1] + hovered.placement.heightM + 0.04, RACK_3D_DEFAULTS.rackDepthM / 2 - 0.1]}
          center
          zIndexRange={[30, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-[4px] border border-white/15 bg-[#2a2e36]/95 px-2.5 py-1.5 text-[12px] shadow-md">
            <p className="font-semibold text-white">{hovered.placement.device.name}</p>
            <p className="text-gray-200">
              {hovered.placement.device.type || '-'} · U{hovered.placement.device.startUnit}
              {hovered.placement.device.unitSize > 1 ? `~U${hovered.placement.device.startUnit + hovered.placement.device.unitSize - 1}` : ''}
            </p>
            <p className="text-[11px] text-gray-400">
              {MODEL_KIND_LABELS[hovered.placement.kind]}
              {hovered.placement.isFallback ? ' · 대체 표현' : ''}
            </p>
          </div>
        </Html>
      )}
    </>
  )
}
