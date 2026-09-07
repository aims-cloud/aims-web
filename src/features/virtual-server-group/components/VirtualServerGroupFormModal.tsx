import { useState } from 'react'
import { Button, Input, Modal, Select, Switch, Textarea } from '@innogrid/ui'
import {
  inputFromDraft,
  isGroupDraftSubmittable,
  type GroupFormDraft,
} from '../model/virtualServerGroupForm'
import type { GroupInput } from '../types/virtualServerGroup'

interface FieldLabelProps {
  children: string
  required?: boolean
}

// innogrid-ui Label은 MCP 미문서 → 사용하지 않는다(constitution I, 006 선례).
function FieldLabel({ children, required = false }: FieldLabelProps) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

interface ZoneOption {
  value: string
  label: string
}

interface VirtualServerGroupFormModalProps {
  mode: 'create' | 'edit'
  initial: GroupFormDraft
  deploymentZones: string[]
  /** 편집 시 소속 가상서버가 있으면 배포영역 변경 불가(FR-025) */
  zoneLocked: boolean
  onSubmit: (input: GroupInput) => void
  onClose: () => void
}

/**
 * 가상서버 그룹 생성·편집 공통 폼 (Figma 1:38091 — 480px, 배포영역*·그룹명*·사용 여부*·설명).
 * 편집 제목·버튼 문구는 Figma에 없어 spec [제안]을 따른다. repository를 모른다.
 */
export default function VirtualServerGroupFormModal({
  mode,
  initial,
  deploymentZones,
  zoneLocked,
  onSubmit,
  onClose,
}: VirtualServerGroupFormModalProps) {
  const [draft, setDraft] = useState<GroupFormDraft>(initial)
  const zoneOptions: ZoneOption[] = deploymentZones.map((zone) => ({ value: zone, label: zone }))
  const zoneValue = zoneOptions.find((option) => option.value === draft.deploymentZone) ?? null

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '가상서버 그룹 생성' : '가상서버 그룹 편집'}
      size={{ width: 480 }}
      onRequestClose={onClose}
      action={() => onSubmit(inputFromDraft(draft))}
      buttonTitle={mode === 'create' ? '생성' : '저장'}
      buttonDisabled={!isGroupDraftSubmittable(draft)}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>배포영역</FieldLabel>
          <Select
            options={zoneOptions}
            value={zoneValue}
            onChange={(next) => setDraft({ ...draft, deploymentZone: next?.value ?? '' })}
            placeholder="선택해주세요."
            isDisabled={zoneLocked}
            description={zoneLocked ? '소속 가상서버가 있어 배포영역을 변경할 수 없습니다.' : undefined}
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>가상서버 그룹명</FieldLabel>
          <Input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="가상서버 그룹명을 입력해주세요."
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>사용 여부</FieldLabel>
          <div className="py-1">
            <Switch
              checked={draft.enabled}
              onCheckedChange={(checked) => setDraft({ ...draft, enabled: checked })}
              aria-label="사용 여부"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel>설명</FieldLabel>
          <Textarea
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            placeholder="설명을 입력해주세요."
            customSize={{ width: '100%', height: 80 }}
          />
        </div>
      </div>
    </Modal>
  )
}
