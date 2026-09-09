import { InnogridUIProvider, ToastProvider } from '@innogrid/ui'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import AuthBootstrap from '../features/auth/components/AuthBootstrap'
import { setupApiClient } from './apiClientSetup'
import ToastBridge from '../shared/notification/ToastBridge'
import { queryClient } from './queryClient'

/**
 * 애플리케이션 전역 Provider.
 *
 * `queryClient` 는 서버 상태 캐시이며 로그아웃 시 authSession.logout 이 cancel·clear 한다
 * (specs/023-common-api-auth data-model §4). 공통 API Client 의 인증 의존은 setupApiClient 가 주입한다.
 *
 * `InnogridUIProvider`는 innogrid-ui 컴포넌트가 테마를 갖고 렌더링되기 위한
 * 전제다. 이것 없이 컴포넌트를 넣으면 테마가 빠진 상태를 정상으로 오인한다.
 *
 * `ToastProvider` + `ToastBridge` 는 공통 Mutation 토스트(specs/025-common-mutation-toast)의 표시 지점이다.
 *
 * theme 값은 현행 유지다. 새 Figma(AIMSCloud)에는 테마 프로퍼티 표기가 없어
 * `cloudit`/`tabcloudit` 중 무엇이 맞는지 판정할 근거가 없다
 * (specs/002-layout-redesign/research.md R-012-2, R-015).
 */
setupApiClient(queryClient)

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <InnogridUIProvider theme="cloudit">
        {/* ToastProvider 는 라우터·모달보다 상위 — 모달 닫힘·페이지 이동 뒤에도 토스트 유지(specs/025 FR-002) */}
        <ToastProvider>
          <ToastBridge />
          <AuthBootstrap>{children}</AuthBootstrap>
        </ToastProvider>
      </InnogridUIProvider>
    </QueryClientProvider>
  )
}
