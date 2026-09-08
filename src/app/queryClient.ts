import { QueryClient } from '@tanstack/react-query'

/**
 * 전역 서버 상태 캐시. 로그아웃 시 authSession.logout 이 cancelQueries → clear 순으로 정리한다
 * (specs/023-common-api-auth data-model §4). 컴포넌트 파일과 분리해 둔다(react-refresh export 규칙).
 */
export const queryClient = new QueryClient()
