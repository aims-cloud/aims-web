import { Outlet } from 'react-router-dom'
import Navigation from '../../../features/navigation/components/Navigation'
import Header from './Header'

/**
 * 공통 레이아웃. 라우터의 부모 라우트 element로만 사용한다.
 *
 * 자식 라우트가 바뀌어도 이 컴포넌트는 언마운트되지 않으므로
 * Header/Navigation의 DOM과 Navigation의 스크롤 위치·펼침 상태가
 * 유지된다(FR-006, SC-005).
 *
 * 루트를 h-screen + overflow-hidden으로 두어 문서(body) 세로 스크롤이
 * 아예 생기지 않게 한다. 하단 행과 콘텐츠 영역의 min-h-0은 필수다 —
 * 없으면 자식이 콘텐츠 높이만큼 늘어나 스크롤이 부모로 샌다(FR-018).
 *
 * 이 셸이 Tailwind로 직접 구현된 이유는 설치된 innogrid-ui@0.0.26에
 * 대응 컴포넌트가 없기 때문이다. innogrid-ui MCP 문서에는
 * MainContainer / MainHeader / MainNav / MainContent가 존재하지만
 * 설치본은 이들을 export하지 않는다(research.md R-010).
 *
 * 해당 컴포넌트를 포함한 버전으로 올라가면 이 파일이 교체 대상이다.
 * 그 전까지는 import하지 않는다 — 0.0.26에서는 컴파일되지 않는다.
 */
export default function AppLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Navigation />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
