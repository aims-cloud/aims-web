import { Button, Switch } from '@innogrid/ui'

interface NetworkMapToolbarProps {
  connectMode: boolean
  onConnectModeChange: (next: boolean) => void
  dirty: boolean
  onCancel: () => void
  onSave: () => void
  isSaving: boolean
}

/**
 * 맵 상단 우측 컨트롤 (Figma 15:183765 — "요소간 연결" Switch + 구분선 + 취소·저장).
 * 변경이 없으면 취소·저장 비활성(FR-042). VSG-API-UI-DIFF-013: 저장은 PUT 1회, 결과는 공통 Mutation 토스트(specs/025), 실패 시 draft 유지.
 */
export default function NetworkMapToolbar({
  connectMode,
  onConnectModeChange,
  dirty,
  onCancel,
  onSave,
  isSaving,
}: NetworkMapToolbarProps) {
  return (
    <div className="flex items-center justify-end gap-3">
      <label className="flex items-center gap-2.5 text-[13px] font-medium text-gray-300">
        요소간 연결
        <Switch checked={connectMode} onCheckedChange={onConnectModeChange} />
      </label>
      <div className="h-7 w-px bg-gray-75" />
      <div className="flex items-center gap-1.5">
        <Button color="secondary" disabled={!dirty || isSaving} onClick={onCancel}>
          취소
        </Button>
        <Button color="primary" disabled={!dirty || isSaving} isLoading={isSaving} onClick={onSave}>
          저장
        </Button>
      </div>
    </div>
  )
}
