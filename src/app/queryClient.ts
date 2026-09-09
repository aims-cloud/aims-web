import { QueryClient } from '@tanstack/react-query'
import { createMutationCache } from '../shared/notification/mutationToast'

/**
 * 전역 서버 상태 캐시. 로그아웃 시 authSession.logout 이 cancelQueries → clear 순으로 정리한다
 * (specs/023-common-api-auth data-model §4). 컴포넌트 파일과 분리해 둔다(react-refresh export 규칙).
 *
 * mutationCache: meta.toast 를 지정한 mutation 의 최종 성공·실패를 공통 토스트로 알린다(specs/025-common-mutation-toast).
 */
export const queryClient = new QueryClient({ mutationCache: createMutationCache() })
