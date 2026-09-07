import type { GroupInput, VirtualServerGroup } from '../types/virtualServerGroup'

/** 생성·편집 공통 폼 draft (data-model §3) */
export interface GroupFormDraft {
  deploymentZone: string
  name: string
  enabled: boolean
  description: string
}

export function emptyGroupDraft(): GroupFormDraft {
  return { deploymentZone: '', name: '', enabled: false, description: '' }
}

export function draftFromGroup(group: VirtualServerGroup): GroupFormDraft {
  return {
    deploymentZone: group.deploymentZone,
    name: group.name,
    enabled: group.enabled,
    description: group.description,
  }
}

/** 필수: 배포영역, 그룹명(공백만은 비어 있음). 사용 여부는 Toggle이라 항상 값이 있다(FR-021). */
export function isGroupDraftSubmittable(draft: GroupFormDraft): boolean {
  return draft.deploymentZone !== '' && draft.name.trim() !== ''
}

export function inputFromDraft(draft: GroupFormDraft): GroupInput {
  return {
    deploymentZone: draft.deploymentZone,
    name: draft.name.trim(),
    enabled: draft.enabled,
    description: draft.description.trim(),
  }
}
