import { useEffect } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { OptionItem } from '../types/alarm'

/**
 * 필터 선택값이 로드된 옵션에 없으면 '전체'(null)로 되돌린다(DIFF-049 — 서버가 거부할 값을 사용자 조작 없이 보내지 않기 위해).
 * isSuccess 일 때만, 옵션 배열 참조가 바뀐 시점에 1회 판정한다. 로딩·오류 중에는 판정하지 않는다(R9).
 */
export function useSyncFilterWithOptions(
  result: UseQueryResult<OptionItem[], unknown>,
  selected: string | null,
  reset: () => void,
) {
  const options = result.isSuccess ? result.data : null
  useEffect(() => {
    if (options === null || selected === null) return
    if (!options.some((option) => option.value === selected)) reset()
    // reset 은 최신 클로저를 쓰지만 판정 시점은 options·selected 변경으로만 정한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, selected])
}
