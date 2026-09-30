import { BreadCrumb, MainContainer, MainContent, MainHeader, MainNav } from '@innogrid/ui'
import type { ReactNode } from 'react'
import { Outlet, useMatches } from 'react-router-dom'
import Navigation from '../../../features/navigation/components/Navigation'
import { isAppRouteHandle, type AppRouteHandle } from '../../types/route'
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
interface AppLayoutProps {
  /** Header 로그아웃 동작 — app 계층이 주입한다(specs/023-common-api-auth FR-013). */
  onLogout?: () => void
  /** Header 좌측 플랫폼 전환 컴포넌트 — app 계층이 주입한다(specs/002 FR-023). */
  platformSwitcher?: ReactNode
}

export default function AppLayout({ onLogout, platformSwitcher }: AppLayoutProps) {
  /*
   * MainContent는 breadcrumb·title 슬롯을 항상 렌더하므로(002 research R-012-3
   * 보류 지점), 라우트 handle이 있는 페이지는 슬롯을 props로 채운다
   * (specs/003-gpu-dashboard — 사용자 결정 2026-08-31).
   */
  const matches = useMatches()
  const routeHandle: AppRouteHandle | undefined = [...matches]
    .reverse()
    .map((match) => match.handle)
    .find(isAppRouteHandle)

  return (
    <MainContainer>
      {/*
        배경색은 셸이 지정하지 않는다. 컴포넌트를 재구현하는 것이 아니라
        Figma가 정의한 슬롯 배경을 채우는 것이다(research R-005).
      */}
      <MainHeader className="bg-neutral-800">
        <Header onLogout={onLogout} platformSwitcher={platformSwitcher} />
      </MainHeader>
      <MainNav className="bg-gray-10">
        <Navigation />
      </MainNav>
      <MainContent
        breadcrumb={
          routeHandle !== undefined && (
            <div className="flex h-full items-center">
              <BreadCrumb items={routeHandle.breadcrumb.map((label) => ({ label }))} />
            </div>
          )
        }
        title={
          routeHandle !== undefined && (
            <h1 className="text-[20px] font-bold leading-[1.4] text-gray-900">
              {routeHandle.title}
            </h1>
          )
        }
      >
        <Outlet />
      </MainContent>
    </MainContainer>
  )
}
