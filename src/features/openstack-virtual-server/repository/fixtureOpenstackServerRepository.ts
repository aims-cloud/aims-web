import {
  ACTION_LOG_FIXTURES,
  ALARM_POLICY_FIXTURES,
  HISTORY_FIXTURES,
  PARTITION_FIXTURES,
  SERVER_FIXTURES,
  TAG_FIXTURES,
  VOLUME_FIXTURES,
} from '../mocks/openstackServerFixtures.ts'
import type { OsServer } from '../types/openstackServer'
import type { OpenstackServerRepository } from './openstackServerRepository'

/**
 * 메모리 fixture 구현 (specs/028 contracts/repository-contract.md).
 * - 하위 목록은 모듈 로드 시 serverId별로 1회 그룹핑해 같은 인자에 같은 참조를 돌려준다(C-3).
 * - 미존재 serverId는 공유 EMPTY 배열(C-4). throw 없음(C-6 — 무결성은 테스트가 보증).
 * - 쓰기·subscribe 없음(C-2). 데이터는 세션 동안 불변이다.
 */

const EMPTY: readonly never[] = Object.freeze([])

function groupByServer<T extends { serverId: string }>(rows: readonly T[]): Map<string, readonly T[]> {
  const map = new Map<string, T[]>()
  for (const row of rows) {
    const bucket = map.get(row.serverId)
    if (bucket === undefined) map.set(row.serverId, [row])
    else bucket.push(row)
  }
  return map
}

const SERVER_BY_ID = new Map<string, OsServer>(SERVER_FIXTURES.map((server) => [server.id, server]))
const VOLUMES = groupByServer(VOLUME_FIXTURES)
const PARTITIONS = groupByServer(PARTITION_FIXTURES)
const ACTION_LOGS = groupByServer(ACTION_LOG_FIXTURES)
const ALARM_POLICIES = groupByServer(ALARM_POLICY_FIXTURES)
const TAGS = groupByServer(TAG_FIXTURES)
const HISTORIES = groupByServer(HISTORY_FIXTURES)

export const fixtureOpenstackServerRepository: OpenstackServerRepository = {
  listServers: () => SERVER_FIXTURES,
  getServer: (serverId) => SERVER_BY_ID.get(serverId),
  listVolumes: (serverId) => VOLUMES.get(serverId) ?? EMPTY,
  listPartitions: (serverId) => PARTITIONS.get(serverId) ?? EMPTY,
  listActionLogs: (serverId) => ACTION_LOGS.get(serverId) ?? EMPTY,
  listAlarmPolicies: (serverId) => ALARM_POLICIES.get(serverId) ?? EMPTY,
  listTags: (serverId) => TAGS.get(serverId) ?? EMPTY,
  listHistories: (serverId) => HISTORIES.get(serverId) ?? EMPTY,
}
