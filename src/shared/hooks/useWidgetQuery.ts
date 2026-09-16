import { useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { deriveWidgetStatus, type WidgetErrorMessage, type WidgetStatus } from '../model/widgetStatus'

interface LastSuccess<T> {
  data: T
  at: Date
}

/**
 * 쿼리 결과 → 위젯 데이터·상태 (003에서 승격, 008 공용).
 *
 * 새로고침·자동 갱신·자원 전환은 key를 바꾸므로 실패 시 TanStack은 새 key에 데이터가 없다
 * (placeholder는 pending 동안만 유지되고 error가 되면 사라진다). "갱신 실패 시 이전 데이터 유지 + 오래됨 표시"를 위해
 * 마지막 성공 데이터·시각을 여기서 기억하고, 오류 상태에서는 그 데이터를 돌려준다(배지로 갱신 실패를 명시).
 * 최초 진입(성공 이력 없음)에서 실패하면 데이터 없이 오류만 표시된다. 파생 상태는 렌더 중 조정한다(effect·ref 쓰기 없음).
 */
export function useWidgetQuery<T>(
  query: UseQueryResult<T, unknown>,
  errorMessage: WidgetErrorMessage,
): { data: T | undefined; status: WidgetStatus } {
  const [last, setLast] = useState<LastSuccess<T> | null>(null)
  const isFreshSuccess = query.isSuccess && !query.isPlaceholderData && query.dataUpdatedAt > 0
  if (isFreshSuccess && (last === null || last.at.getTime() !== query.dataUpdatedAt)) {
    setLast({ data: query.data, at: new Date(query.dataUpdatedAt) })
  }

  const data = query.data !== undefined ? query.data : query.isError && last !== null ? last.data : undefined
  return { data, status: deriveWidgetStatus(query, data !== undefined, last?.at ?? null, errorMessage) }
}
