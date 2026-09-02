import type { LogEntry } from '../types/log'

/**
 * 로그 데이터 접근 경계 (FR-021).
 * 화면은 이 인터페이스로만 데이터를 소비한다 — API 전환 시 구현체만 교체한다.
 * 동기 계약: 현 단계는 fixture라 가짜 Promise·지연을 만들지 않는다(FR-020).
 * API 전환 시 async 계약으로 바꾸고 TanStack Query와 연계하는 것은 그 시점의 변경이다.
 */
export interface LogRepository {
  listLogs(): LogEntry[]
  getLogById(id: string): LogEntry | null
}
