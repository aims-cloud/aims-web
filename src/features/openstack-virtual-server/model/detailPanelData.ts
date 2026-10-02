import type { OpenstackServerRepository } from '../repository/openstackServerRepository'
import type { OsDetailPanelData } from '../types/openstackServer'

/**
 * 선택 가상서버 ID → 하단 패널·상세 페이지가 공유하는 데이터 묶음 (plan D-2, tasks T012).
 * 목록 행과 모든 탭이 같은 ID를 참조함을 이 한 곳에서 보장한다(FR-061, US2-7).
 * 미존재 ID는 null — 상세 페이지의 "찾을 수 없음" 분기(FR-057).
 */
export function selectDetailPanelData(
  repository: OpenstackServerRepository,
  serverId: string,
): OsDetailPanelData | null {
  const server = repository.getServer(serverId)
  if (server === undefined) return null
  return {
    server,
    volumes: repository.listVolumes(serverId),
    partitions: repository.listPartitions(serverId),
    actionLogs: repository.listActionLogs(serverId),
    alarmPolicies: repository.listAlarmPolicies(serverId),
    tags: repository.listTags(serverId),
    histories: repository.listHistories(serverId),
  }
}
