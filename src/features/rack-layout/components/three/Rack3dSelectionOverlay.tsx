import { Button } from '@innogrid/ui'
import type { RackDevice, RackSummary } from '../../types/rackLayout'
import type { SelectedTarget } from '../../types/rackOperations'

interface Rack3dSelectionOverlayProps {
  selected: SelectedTarget
  rack: RackSummary | null
  device: RackDevice | null
  onStepUp: () => void
}

/**
 * 캔버스 위 선택 라벨 (specs/019 ui-contract §12.1). 캔버스 안에는 선택 강조(색)와 이 한 줄만 둔다 —
 * 상세 수치·목록은 우측 패널(접근 가능한 DOM)이 담당한다(FR-064, 사용자 원칙).
 */
export default function Rack3dSelectionOverlay({ selected, rack, device, onStepUp }: Rack3dSelectionOverlayProps) {
  if (selected.kind === 'none' || rack === null) return null
  const label =
    selected.kind === 'device' && device !== null
      ? `${rack.name} · ${device.name === '' ? '(이름 없음)' : device.name} · U${device.startUnit}${device.unitSize > 1 ? `~U${device.startUnit + device.unitSize - 1}` : ''}`
      : rack.name
  return (
    <div role="status" aria-live="polite" className="pointer-events-auto absolute bottom-3 left-3 flex items-center gap-2 rounded-[4px] border border-white/15 bg-[#2a2e36]/95 px-2.5 py-1.5 text-[12px] text-white shadow-md">
      <span className="font-semibold">{selected.kind === 'device' ? '선택 장비' : '선택 랙'}</span>
      <span className="max-w-[320px] truncate">{label}</span>
      <Button size="small" color="tertiary" onClick={onStepUp}>{selected.kind === 'device' ? '랙으로' : '선택 해제'}</Button>
    </div>
  )
}
