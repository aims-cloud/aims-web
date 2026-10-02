import type {
  OsServer,
  OsServerActionLog,
  OsServerAlarmPolicy,
  OsServerHistory,
  OsServerPartition,
  OsServerTag,
  OsServerVolume,
} from '../types/openstackServer'

/**
 * Openstack 가상서버 읽기 전용 데이터 경계
 * (specs/028-openstack-virtual-server/contracts/repository-contract.md C-1~C-7).
 *
 * - 동기·결정적. Promise·지연·subscribe 없음(데이터가 변하지 않는다).
 * - 쓰기(생성·수정·삭제·전원·콘솔) 메서드는 두지 않는다(FR-063).
 * - 같은 인자에는 같은 참조를 반환해야 한다(Table pageIndex 리셋 방지, 013 선례).
 * - 미존재 serverId는 throw 없이 빈 배열/undefined.
 * API 연동 시 페이지의 주입 한 줄만 TanStack Query 훅으로 교체한다(020·022 Phase 2 선례).
 */
export interface OpenstackServerRepository {
  listServers(): readonly OsServer[]
  getServer(serverId: string): OsServer | undefined
  listVolumes(serverId: string): readonly OsServerVolume[]
  listPartitions(serverId: string): readonly OsServerPartition[]
  listActionLogs(serverId: string): readonly OsServerActionLog[]
  listAlarmPolicies(serverId: string): readonly OsServerAlarmPolicy[]
  listTags(serverId: string): readonly OsServerTag[]
  listHistories(serverId: string): readonly OsServerHistory[]
}
