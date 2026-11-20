import type { SelectedTarget } from '../types/rackOperations'

/**
 * 패널 선택 전이 순수 함수 (specs/019 FR-052, data-model §22).
 * 장비 선택은 소속 랙을 포함하고, 해제는 한 단계씩 올라간다(device → rack → none).
 */
export const NO_SELECTION: SelectedTarget = { kind: 'none' }

export function selectRack(rackId: number): SelectedTarget {
  return { kind: 'rack', rackId }
}

export function selectDevice(rackId: number, unitId: number): SelectedTarget {
  return { kind: 'device', rackId, unitId }
}

export function stepUp(current: SelectedTarget): SelectedTarget {
  if (current.kind === 'device') return { kind: 'rack', rackId: current.rackId }
  return NO_SELECTION
}

/** 포커스 모드 대상 랙 — 독립 state 대신 선택에서 파생한다(FR-035 유지). */
export function focusedRackIdOf(current: SelectedTarget): number | null {
  return current.kind === 'none' ? null : current.rackId
}

/**
 * 필터·검색 결과에서 선택 대상 랙이 빠지면 선택 없음으로 돌아간다(FR-052).
 * 같은 객체를 돌려주면 변경 없음 — 호출자는 참조 비교로 안내 여부를 정한다.
 */
export function reconcileSelection(current: SelectedTarget, visibleRackIds: ReadonlySet<number>): SelectedTarget {
  if (current.kind === 'none') return current
  return visibleRackIds.has(current.rackId) ? current : NO_SELECTION
}
