import { Button, Switch } from '@innogrid/ui'

interface NetworkMapToolbarProps {
  connectMode: boolean
  onConnectModeChange: (next: boolean) => void
  dirty: boolean
  onCancel: () => void
  onSave: () => void
  /** 저장 직후 잠시 표시되는 안내 */
  savedNotice: boolean
}

/**
 * 맵 상단 우측 컨트롤 (Figma 15:183765 — "요소간 연결" Switch + 구분선 + 취소·저장).
 * 변경이 없으면 취소·저장 비활성(FR-042).
 */
export default function NetworkMapToolbar({
  connectMode,
  onConnectModeChange,
  dirty,
  onCancel,
  onSave,
  savedNotice,
}: NetworkMapToolbarProps) {
  return (
    <div className="flex items-center justify-end gap-3">
      {savedNotice && (
        <span role="status" className="text-[13px] font-medium text-status-positive">
          저장되었습니다.
        </span>
      )}
      <label className="flex items-center gap-2.5 text-[13px] font-medium text-gray-300">
        요소간 연결
        <Switch checked={connectMode} onCheckedChange={onConnectModeChange} />
      </label>
      <div className="h-7 w-px bg-gray-75" />
      <div className="flex items-center gap-1.5">
        <Button color="secondary" disabled={!dirty} onClick={onCancel}>
          취소
        </Button>
        <Button color="primary" disabled={!dirty} onClick={onSave}>
          저장
        </Button>
      </div>
    </div>
  )
}
