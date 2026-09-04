import { deviceBlockHeight } from '../model/rackLayoutGeometry'
import { DEVICE_COLOR_CLASSES } from '../model/rackPresentation'
import type { RackDevice } from '../types/rackLayout'

/**
 * 장비 블록 (Figma 13:148416 — specs/019 US6).
 * 종류와 무관한 단일 배치 공식(deviceBlockHeight)으로 높이를 계산한다(FR-011).
 * 다중 U는 중앙 흰색 장비명, 1U는 텍스트 숨김(Figma). 클릭·hover·tooltip 없음(FR-015).
 */
export default function RackDeviceBlock({ device }: { device: RackDevice }) {
  return (
    <div
      className={`flex w-full items-center justify-center rounded-[2px] ${DEVICE_COLOR_CLASSES[device.colorKey]}`}
      style={{ height: deviceBlockHeight(device.unitSize) }}
    >
      {device.unitSize >= 2 && (
        <span className="max-w-full truncate px-1 text-[13px] font-medium text-white">
          {device.name}
        </span>
      )}
    </div>
  )
}
