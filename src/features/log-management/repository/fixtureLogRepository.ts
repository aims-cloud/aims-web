import { LOG_FIXTURES } from '../mocks/logs'
import type { LogRepository } from './logRepository'

/** fixture 기반 구현 (FR-020 — 네트워크·지연 흉내 없음) */
export const fixtureLogRepository: LogRepository = {
  listLogs: () => LOG_FIXTURES,
  getLogById: (id) => LOG_FIXTURES.find((entry) => entry.id === id) ?? null,
}
