import { deviceBlockHeight } from '../model/rackLayoutGeometry'
import { DEVICE_COLOR_CLASSES } from '../model/rackPresentation'
import type { RackDevice } from '../types/rackLayout'

/**
 * 장비 블록 (Figma 13:148416 — specs/019 US6).
 * 종류와 무관한 단일 배치 공식(deviceBlockHeight)으로 높이를 계산한다(FR-011).
 * 다중 U는 중앙 흰색 장비명, 1U는 텍스트 숨김(Figma).
 *
 * RACK-LAYOUT-API-UI-DIFF-013: FR-015 개정 — 점유 슬롯은 클릭 가능한 button 으로
 * 렌더하고 클릭 시 하드웨어 상세를 연다(`GET .../units/{unitId}/hardware` 존재).
 * hover tooltip·다른 화면 이동은 여전히 없다.
 * RACK-LAYOUT-API-UI-DIFF-011: 색은 assetType→colorKey 매핑 결과이며 매핑 밖 유형은 중립 회색이다.
 */
export default function RackDeviceBlock({
  device,
  onSelect,
}: {
  device: RackDevice
  onSelect: (device: RackDevice) => void
}) {
  return (
    <button
      type="button"
      aria-label={`${device.name === '' ? `U${device.startUnit}` : device.name} 하드웨어 상세`}
      onClick={() => onSelect(device)}
      className={`flex w-full items-center justify-center rounded-[2px] outline-offset-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-600 hover:brightness-95 ${DEVICE_COLOR_CLASSES[device.colorKey]}`}
      style={{ height: deviceBlockHeight(device.unitSize) }}
    >
      {device.unitSize >= 2 && (
        <span className="max-w-full truncate px-1 text-[13px] font-medium text-white">
          {device.name}
        </span>
      )}
    </button>
  )
}
