import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages, toUserErrorMessage } from '../../../shared/notification/mutationToast'
import { deleteIp, reserveIp, updateIp } from '../api/ipAddressApi'
import { mapIpRow, toReserveIpRequest } from '../api/ipAddressMapper'
import { RELATED_CACHE_KEYS, ipKeys } from '../api/ipAddressQueries'
import type { DeleteIpsResult, IpAddressViewModel, ReserveIpInput } from '../types/ipAddress'

/**
 * IP 주소 변경 훅 (specs/007-ip-address/contracts/api-query-contract.md §5).
 *
 * IP-ADDRESS-API-UI-DIFF-013: 결과 알림은 025 공통 Mutation 토스트(meta.toast)가 최종 결과에 1회 표시. inline 문구 없음.
 *   성공 토스트는 API 성공 직후이며 재조회 실패는 화면의 조회 오류 표시가 담당한다(저장 실패로 표현하지 않음).
 *   취소(Abort)·401은 025가 생략한다. 실패 시 호출부가 모달·다이얼로그·입력값을 유지하고 성공 콜백에서만 닫기·이동·선택 정리를 한다.
 * IP-ADDRESS-API-UI-DIFF-021: 변경 후 갱신 = `ipKeys.all`(목록 전 조건·상세·bySubnet) + 006 서브넷 캐시(`usedCount`에 RESERVED 포함).
 */
const IP = 'IP 주소'

async function invalidateAfterChange(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ipKeys.all }),
    queryClient.invalidateQueries({ queryKey: RELATED_CACHE_KEYS.subnets }),
  ])
}

/**
 * IP-ADDRESS-API-UI-DIFF-009·010: 예약 생성(단일·범위 공용 endpoint). 응답 정수(건수 vs id 미기재)는 해석하지 않는다.
 *   성공 문구는 "생성=예약"을 반영한다.
 */
export function useReserveIp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ReserveIpInput) => reserveIp(toReserveIpRequest(input)),
    meta: mutationToast({ success: 'IP 주소가 예약되었습니다.', failure: toastMessages.failed('IP 주소 생성') }),
    onSuccess: () => invalidateAfterChange(queryClient),
  })
}

/** IP-ADDRESS-API-UI-DIFF-011: 설명만 편집(PUT `{description}`). 서버 필드 오류 형태 미기재 → message 토스트까지(DIFF-013) */
export function useUpdateIp(ipId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (description: string) => updateIp(ipId, { description }).then((r) => mapIpRow(r)),
    meta: mutationToast({ success: toastMessages.updated(IP), failure: toastMessages.failed('IP 주소 수정') }),
    onSuccess: async (updated: IpAddressViewModel) => {
      queryClient.setQueryData(ipKeys.detail(ipId), updated)
      await queryClient.invalidateQueries({ queryKey: ipKeys.all })
    },
  })
}

function deleteSummaryMessage(result: DeleteIpsResult): string | { status: 'issue'; message: string } {
  const total = result.succeeded.length + result.failed.length
  if (result.failed.length === 0) {
    return total === 1 ? toastMessages.deleted(IP) : `IP 주소 ${total}건이 삭제되었습니다.`
  }
  const reason = toUserErrorMessage(result.failed[0].error, '')
  return {
    status: 'issue',
    message: `IP 주소 ${total}건 중 ${result.failed.length}건 삭제에 실패했습니다. ${reason}`.trim(),
  }
}

/**
 * IP-ADDRESS-API-UI-DIFF-012: 일괄 삭제 endpoint가 없어 항목별 `DELETE /{ipId}`를 **순차(동시 1건)** 호출하고 결과를 집계한다.
 *   첫 실패에서 중단하지 않고 자동 재시도도 하지 않는다 — 실패 건은 호출부가 다이얼로그에 남겨 수동 재시도. 전부 실패면 reject(첫 실패 error).
 *   할당된 IP 삭제 정책은 미기재 → 서버 거부 message 안내. **할당 해제·포트 삭제·`/ips/{ipId}`(releaseIp)로 대체하지 않는다.**
 * IP-ADDRESS-API-UI-DIFF-013: 사용자 작업 1회 = 토스트 1회(전부 성공 positive / 일부 실패 issue / 전부 실패 negative).
 */
export function useDeleteIps() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (targets: IpAddressViewModel[]): Promise<DeleteIpsResult> => {
      const result: DeleteIpsResult = { succeeded: [], failed: [] }
      for (const target of targets) {
        try {
          await deleteIp(target.id)
          result.succeeded.push(target)
        } catch (error) {
          result.failed.push({ target, error })
        }
      }
      if (result.succeeded.length === 0 && result.failed.length > 0) throw result.failed[0].error
      return result
    },
    meta: mutationToast<DeleteIpsResult, IpAddressViewModel[]>({
      success: deleteSummaryMessage,
      failure: toastMessages.failed('IP 주소 삭제'),
    }),
    onSuccess: async (result) => {
      for (const ip of result.succeeded) queryClient.removeQueries({ queryKey: ipKeys.detail(ip.id) })
      await invalidateAfterChange(queryClient)
    },
  })
}
