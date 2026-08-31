import { createBrowserRouter } from 'react-router-dom'
import { flattenLeafItems } from '../features/navigation/model/menuTree'
import PlaceholderPage from '../pages/PlaceholderPage'
import AppLayout from '../shared/components/layout/AppLayout'

/**
 * 라우트는 menuTree의 리프에서 파생시킨다(FR-008, FR-022).
 * 두 목록을 손으로 따로 관리하면 활성 표시가 조용히 어긋난다.
 * 전체 매핑: specs/002-layout-redesign/contracts/routes.md (리프 22개)
 *
 * 그룹 메뉴는 라우트를 갖지 않는다(research.md R-004).
 * 루트 `/`는 리다이렉트하지 않는다 — Figma에 기본 진입 화면 정의가 없다.
 * 정의되지 않은 경로도 AppLayout 안에서 빈 콘텐츠를 렌더링하며,
 * 이때 선택 상태로 표시되는 메뉴는 없다.
 */
const leafRoutes = flattenLeafItems().map((item) => ({
  // createBrowserRouter의 자식 path는 선행 슬래시를 갖지 않는다.
  path: item.path.slice(1),
  element: <PlaceholderPage />,
}))

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <PlaceholderPage /> },
      ...leafRoutes,
      { path: '*', element: <PlaceholderPage /> },
    ],
  },
])
