import { LoginContainer } from '@innogrid/ui'
import { Navigate } from 'react-router-dom'
import LoginForm from '../../features/auth/components/LoginForm'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { DEFAULT_PATH } from '../../features/auth/model/returnTo'
import logo from '../../shared/assets/icons/logo-gray.svg'

/**
 * 로그인 페이지 — Figma PuiZBVgfA7nUCKunjFessY 543:78095 기준 (specs/026-login-page-ui).
 *
 * AppLayout(GNB/LNB) 밖의 독립 화면이며 인증 동작은 023을 그대로 승계한다.
 * 이미 인증된 사용자는 기본 페이지로 이동한다 — 이 가드가 LoginContainer 렌더보다
 * 먼저 평가되므로 새 화면이 한 프레임도 보이지 않는다(spec FR-016).
 *
 * 디자인 근거 (research R-1·R-2):
 * - Figma 노드는 로그인 화면 전체가 담긴 비트맵 1장 + 로고 인스턴스다. 치수·색은
 *   픽셀 판독 근사값이며 디자인 시스템 기본값·기존 토큰을 우선한다(spec FR-004).
 * - 하단 링크 3개(비밀번호 초기화·접속 허용 IP 초기화·사용자 등록 신청)는
 *   대응 기능이 없어 표시하지 않는다(spec Clarification Q2).
 *
 * 페이지 셸은 `LoginContainer`다 (MCP LAY-LAYOUT-LOGIN, research R-4).
 * 023 research R-6의 "센터 레이아웃 컴포넌트 없음" 판단은 설치본 0.0.54에서
 * 틀렸음이 확인되어 이 화면으로 정정된다.
 *
 * 카드 컨테이너는 직접 구성한다 (FR-008, research R-5):
 * innogrid 46종 목록에 Card가 없고, 공용 `ContentCard`는 제목 헤더 바(h-11 +
 * border-b) 구조라 헤더 없이 상단 여백·로고·제목이 콘텐츠 안에 있는 이 카드와
 * 맞지 않는다. Tailwind는 구조 배치에만 쓴다.
 */
export default function LoginPage() {
  const { status } = useAuth()
  if (status === 'authenticated') return <Navigate to={DEFAULT_PATH} replace />

  return (
    /*
      className 오버라이드 이유 (research R-4 제약 1):
      LoginContainer CSS는 `height:100vh; overflow:hidden`이라 창 높이가 카드보다
      낮으면 콘텐츠를 잘라낸다(spec FR-022 위반). `h-auto min-h-screen overflow-y-auto`로
      세로 스크롤만 허용한다. 배경색은 셸이 지정하지 않아 gray-10(#F9F9F9)을 준다.

      `!`(important)를 쓰는 이유: 컴포넌트 CSS 모듈이 Tailwind 유틸리티보다 뒤에
      주입되어 같은 specificity에서 `height:100vh`·`overflow:hidden`이 이긴다
      (브라우저 실측 — h-auto가 무시되어 카드가 copyright와 겹쳤다). 오버라이드는
      높이·오버플로 두 속성에만 한정한다.

      `pb-[100px]`: copyright가 `position:absolute; bottom:40px`라 컨테이너 하단
      100px을 비워 두어야 카드가 길어져도(오류 문구 표시 시) 겹치지 않는다.
    */
    <LoginContainer
      className="!h-auto !min-h-screen !overflow-y-auto bg-gray-10 px-4 pb-[100px] text-[12px]"
      copyright="2026 Innogrid. All rights reserved copyright."
    >
      {/*
        카드 폭 ≈580, 콘텐츠 폭 ≈450(좌우 65), 상단 여백 ≈160은 비트맵 판독값(R-2).
        640 미만에서는 좌우 패딩을 24로 줄여 카드가 화면 폭에 맞춰진다(spec FR-021).
        하단 여백 80은 LoginContainer copyright(bottom:40px + 글자)와 겹치지 않기 위한
        값이다(spec FR-022).
      */}
      <main className="w-full max-w-[580px] self-start rounded-md bg-white px-6 pb-[80px] pt-[80px] sm:px-[65px]">
        {/*
          `self-start`: LoginContainer는 flex 행 컨테이너라 기본 align-items(stretch)가 카드를
          컨테이너 높이까지 늘린다. 카드는 콘텐츠 높이만 가져야 copyright와 겹치지 않는다.

          로고: Figma 로그인 로고 인스턴스(543:78082)는 GNB 로고(logo.svg, fill white)와
          글리프·viewBox가 같고 fill만 #A9A9A9다. 흰 카드 위에서 흰 로고는 보이지 않으므로
          Figma가 내보낸 SVG를 그대로 `logo-gray.svg`로 둔다 — 손으로 그리거나 색을 발명하지
          않았다(research R-3 정정). 위치는 섹션 좌표에서 추론 — 디자이너 확인 사항(R-12-3).
        */}
        <img src={logo} alt="AIMS Cloud" className="h-[30px] w-[205px]" />
        <h1 className="mt-[60px] border-b border-gray-50 pb-[24px] text-[20px] font-bold leading-[1.4] text-gray-900">
          로그인
        </h1>
        <div className="mt-[40px]">
          <LoginForm />
        </div>
      </main>
    </LoginContainer>
  )
}
