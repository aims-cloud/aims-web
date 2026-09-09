import { useState } from 'react'
import { Button, Input, Modal, Select, Switch, Textarea } from '@innogrid/ui'
import {
  inputFromDraft,
  isGroupDraftSubmittable,
  type GroupFormDraft,
} from '../model/virtualServerGroupForm'
import type { DeployZoneOption, GroupInput } from '../types/virtualServerGroup'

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
  /** 편집 시 현재 그룹 4필드 전체로 채운다(전체 교체 PUT에서 유실 방지) */
  initial: GroupFormDraft
  /** GET /topology/deploy-zones — 페이지가 query 결과를 내린다 */
  deploymentZones: DeployZoneOption[]
  zonesLoading: boolean
  zonesError: boolean
  /**
   * VSG-API-UI-DIFF-020 / VSG-API-UI-DIFF-028: 편집 시 `memberCount > 0`이면 배포영역 변경 불가(FR-025).
   * 서버 제약은 Swagger에 없어 클라이언트 규칙으로만 막고, 서버가 거부하면 message를 표시한다.
   * memberCount가 없으면(undefined) 추측하지 않고 비활성으로 둔다.
   */
  zoneLocked: boolean
  zoneLockedReason?: string
  isSubmitting: boolean
  onSubmit: (input: GroupInput) => void
  onClose: () => void
}

/**
 * 가상서버 그룹 생성·편집 공통 폼 (Figma 1:38091 — 480px, 배포영역*·그룹명*·사용 여부*·설명).
 * VSG-API-UI-DIFF-004: 배포영역 옵션 값 = name, configured=false는 "(미설정)" 표기.
 * pending 중 저장 버튼 로딩·닫기 차단(중복 제출 방지). 결과는 공통 Mutation 토스트가 알리고 실패 시 모달·입력값을 유지한다.
 */
export default function VirtualServerGroupFormModal({
  mode,
  initial,
  deploymentZones,
  zonesLoading,
  zonesError,
  zoneLocked,
  zoneLockedReason = '소속 가상서버가 있어 배포영역을 변경할 수 없습니다.',
  isSubmitting,
  onSubmit,
  onClose,
}: VirtualServerGroupFormModalProps) {
  const [draft, setDraft] = useState<GroupFormDraft>(initial)
  const zoneOptions: ZoneOption[] = deploymentZones.map((zone) => ({
    value: zone.name,
    label: zone.configured ? zone.name : `${zone.name} (미설정)`,
  }))
  // 편집 중인 그룹의 배포영역이 옵션에 없어도(목록 변경) 현재 값을 잃지 않도록 표시용 옵션을 보강한다.
  const zoneValue =
    zoneOptions.find((option) => option.value === draft.deploymentZone) ??
    (draft.deploymentZone === '' ? null : { value: draft.deploymentZone, label: draft.deploymentZone })

  const handleClose = () => {
    if (!isSubmitting) onClose()
  }

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '가상서버 그룹 생성' : '가상서버 그룹 편집'}
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={() => {
        if (!isSubmitting) onSubmit(inputFromDraft(draft))
      }}
      buttonTitle={mode === 'create' ? '생성' : '저장'}
      buttonDisabled={!isGroupDraftSubmittable(draft) || isSubmitting}
      isButtonLoading={isSubmitting}
      subButton={
        <Button color="secondary" onClick={handleClose} disabled={isSubmitting}>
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
            placeholder={zonesError ? '배포영역을 불러오지 못했습니다.' : '선택해주세요.'}
            isLoading={zonesLoading}
            isError={zonesError}
            isDisabled={zoneLocked || zonesError}
            description={zoneLocked ? zoneLockedReason : undefined}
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
        {/* VSG-API-UI-DIFF-014: 400/409 형태 미기재 → 서버 message는 공통 실패 토스트로 표시(specs/025), 모달·입력값 유지 */}
      </div>
    </Modal>
  )
}
