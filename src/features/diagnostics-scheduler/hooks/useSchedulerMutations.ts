import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import { createSchedule, deleteSchedules, runScheduleNow, updateSchedule, validateCron } from '../api/schedulerApi'
import { mapCronPreview, mapRun, mapSchedule, toScheduleRequest } from '../api/schedulerMapper'
import { schedulerKeys } from '../api/schedulerQueries'
import type { Scheduler, SchedulerDraft, SchedulerRun } from '../types/scheduler'

/**
 * 스케줄러 변경 훅 (specs/017 contracts/api-query-contract.md §5).
 *
 * 결과 알림은 025 공통 Mutation 토스트(meta.toast)가 mutation 최종 결과에 1회 표시한다 — 재조회·invalidate로 반복되지 않는다.
 * 성공 토스트는 API 성공 직후이며 재조회 실패는 화면의 조회 오류 표시가 담당한다(저장 실패로 표현하지 않음).
 * 실패 시 호출부가 폼·다이얼로그·draft를 유지하고 성공 콜백에서만 닫기·이동·선택 정리를 한다. 취소(Abort)·401은 025가 생략.
 */
const SCHEDULER = '스케줄러'

/** SCHEDULER-API-UI-DIFF-014: 생성 — 스케줄 ID 중복 409·실행 주기 400은 서버 message가 토스트에 우선 표시(필드 오류 스키마 없음) */
export function useCreateSchedule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (draft: SchedulerDraft) => createSchedule(toScheduleRequest(draft, 'create')).then((r) => mapSchedule(r)),
    meta: mutationToast({ success: toastMessages.created(SCHEDULER), failure: toastMessages.failed('스케줄러 생성') }),
    onSuccess: async (created: Scheduler) => {
      queryClient.setQueryData(schedulerKeys.detail(created.id), created)
      await queryClient.invalidateQueries({ queryKey: ['schedules', 'list'] })
    },
  })
}

/** SCHEDULER-API-UI-DIFF-012·015: 편집 — scheduleId 생략, 엔진·정책 필드 생략(서버 기존 값 유지) */
export function useUpdateSchedule(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (draft: SchedulerDraft) => updateSchedule(id, toScheduleRequest(draft, 'edit')).then((r) => mapSchedule(r)),
    meta: mutationToast({ success: toastMessages.updated(SCHEDULER), failure: toastMessages.failed('스케줄러 수정') }),
    onSuccess: async (updated: Scheduler) => {
      queryClient.setQueryData(schedulerKeys.detail(id), updated)
      await queryClient.invalidateQueries({ queryKey: ['schedules', 'list'] })
    },
  })
}

/**
 * SCHEDULER-API-UI-DIFF-018: 삭제 — `DELETE ?ids=` 1회(단일 선택 UI). 실행 중 포함 시 서버 409 → message 토스트, 다이얼로그 유지.
 *   실행 이력은 서버가 함께 삭제한다. 실행 취소·강제 종료를 프런트가 호출하지 않는다.
 */
export function useDeleteSchedules() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => deleteSchedules(ids).then(() => ids),
    meta: mutationToast({ success: toastMessages.deleted(SCHEDULER), failure: toastMessages.failed('스케줄러 삭제') }),
    onSuccess: async (ids) => {
      // 상세 페이지에서 삭제하면 detail·runs 관찰자가 아직 살아 있어 remove 시 즉시 재조회(404)된다 —
      // 비활성 캐시만 제거하고 활성 관찰자는 목록 이동 후 gc에 맡긴다(다음 진입은 staleTime 0 재조회 → 404 안내).
      for (const id of ids) {
        queryClient.removeQueries({ queryKey: schedulerKeys.detail(id), type: 'inactive' })
        queryClient.removeQueries({ queryKey: schedulerKeys.runsAll(id), type: 'inactive' })
      }
      await queryClient.invalidateQueries({ queryKey: ['schedules', 'list'] })
    },
  })
}

function runResultMessage(run: SchedulerRun): string | { status: 'issue' | 'neutral'; message: string } {
  if (run.status === 'Completed') return '즉시 실행이 완료되었습니다.'
  if (run.status === 'Failed') return { status: 'issue', message: `즉시 실행이 실패로 끝났습니다. ${run.message ?? ''}`.trim() }
  return { status: 'neutral', message: `즉시 실행 결과: ${run.statusRaw || run.status}` }
}

/**
 * SCHEDULER-API-UI-DIFF-016: 즉시 실행 — 서버가 **동기로 실행을 마치고 완료된 실행 이력을 돌려준다**. 응답 `status`로만 결과를 알린다
 *   (Completed → 성공 / Failed → issue / 그 외 → neutral). "접수" 문구·완료 상태 선생성 없음. 요청 실패(409 사용 중지·실행 중, 404, 5xx,
 *   네트워크)는 failure 토스트(4xx message 우선). **`retry: 0` — 중복 실행 위험이 있어 자동 재시도 금지.** 공통 client에 timeout이 없어
 *   응답까지 pending을 유지한다(호출부가 버튼 로딩·중복 클릭 차단). 결과는 이 응답만 사용해 다른 사용자의 실행과 혼동하지 않는다.
 */
export function useRunScheduleNow() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => runScheduleNow(id).then((r) => mapRun(r)),
    retry: 0,
    meta: mutationToast<SchedulerRun, string>({
      success: runResultMessage,
      failure: '즉시 실행 요청에 실패했습니다.',
    }),
    onSuccess: async (_run, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: schedulerKeys.detail(id) }),
        queryClient.invalidateQueries({ queryKey: schedulerKeys.runsAll(id) }),
        queryClient.invalidateQueries({ queryKey: ['schedules', 'list'] }),
      ])
    },
  })
}

/** SCHEDULER-API-UI-DIFF-013: 실행 주기 검증 미리보기 — 토스트 없음(meta 미지정), 결과·400 message는 폼 필드 아래 인라인 표시 */
export function useValidateCron() {
  return useMutation({
    mutationFn: (cronExpression: string) => validateCron(cronExpression).then(mapCronPreview),
    retry: 0,
  })
}
