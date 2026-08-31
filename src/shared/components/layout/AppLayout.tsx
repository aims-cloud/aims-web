import { MainContainer, MainContent, MainHeader, MainNav } from '@innogrid/ui'
import { Outlet } from 'react-router-dom'
import Navigation from '../../../features/navigation/components/Navigation'
import Header from './Header'

/**
 * 공통 레이아웃. 라우터의 부모 라우트 element로만 사용한다.
 *
 * 셸은 디자인 시스템 컴포넌트를 그대로 쓴다(Constitution I).
 * `@innogrid/ui@0.0.54`의 `MainContainer`는 다음 그리드를 제공하며
 * Figma(GNB 9:11828 60px, LNB 14:179909 248px)와 정확히 일치한다.
 *
 *   grid-template-columns: 248px minmax(0, 1fr)
 *   grid-template-rows: 60px 1fr
 *   grid-template-areas: "header header" "nav content"
 *   height: 100vh
 *
 * `MainNav`와 `MainContent`가 각각 `overflow-y: auto`를 가지므로
 * Header 고정과 영역별 독립 스크롤이 셸만으로 성립한다(FR-004, FR-005).
 * 근거: specs/002-layout-redesign/research.md R-005.
 *
 * 슬롯은 셸의 직계 자식이어야 한다 — 중간 래퍼로 감싸면 그리드 영역이
 * 어긋난다(MCP `LAY-SYS-MAIN-COMPOSITION`).
 *
 * 자식 라우트가 바뀌어도 이 컴포넌트는 언마운트되지 않으므로
 * Navigation의 펼침 상태와 스크롤 위치가 유지된다(FR-003, SC-007).
 */
export default function AppLayout() {
  return (
    <MainContainer>
      {/*
        배경색은 셸이 지정하지 않는다. 컴포넌트를 재구현하는 것이 아니라
        Figma가 정의한 슬롯 배경을 채우는 것이다(research R-005).
      */}
      <MainHeader className="bg-neutral-800">
        <Header />
      </MainHeader>
      <MainNav className="bg-gray-10">
        <Navigation />
      </MainNav>
      {/*
        breadcrumb·title은 전달하지 않는다. 두 Figma 노드에 콘텐츠 영역
        정의가 없어 적합성을 판정할 근거가 없으므로 컴포넌트 기본 동작을
        그대로 둔다(research R-012-3).
      */}
      <MainContent>
        <Outlet />
      </MainContent>
    </MainContainer>
  )
}
