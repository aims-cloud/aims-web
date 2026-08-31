import { InnogridUIProvider } from '@innogrid/ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

/**
 * 애플리케이션 전역 Provider.
 *
 * 이번 기능에는 서버 데이터 호출이 없어 QueryClient에 쿼리가 등록되지 않는다.
 * 후속 기능이 사용할 수 있도록 인스턴스만 배선해 둔다.
 * (specs/002-layout-redesign/plan.md Complexity Tracking)
 *
 * `InnogridUIProvider`는 innogrid-ui 컴포넌트가 테마를 갖고 렌더링되기 위한
 * 전제다. 이것 없이 컴포넌트를 넣으면 테마가 빠진 상태를 정상으로 오인한다.
 *
 * theme 값은 현행 유지다. 새 Figma(AIMSCloud)에는 테마 프로퍼티 표기가 없어
 * `cloudit`/`tabcloudit` 중 무엇이 맞는지 판정할 근거가 없다
 * (specs/002-layout-redesign/research.md R-012-2, R-015).
 * theme/language의 허용값은 innogrid-ui 타입 정의에서 확인한 것이다
 * (`ThemeProviderProps`, `UseTranslationProviderProps`).
 */
const queryClient = new QueryClient()

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <InnogridUIProvider theme="tabcloudit">
        {children}
      </InnogridUIProvider>
    </QueryClientProvider>
  )
}
