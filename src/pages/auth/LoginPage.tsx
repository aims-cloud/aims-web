import { Navigate } from 'react-router-dom'
import LoginForm from '../../features/auth/components/LoginForm'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { DEFAULT_PATH } from '../../features/auth/model/returnTo'
import logo from '../../shared/assets/icons/logo.svg'

/**
 * 로그인 페이지 (specs/023-common-api-auth FR-001). AppLayout(GNB/LNB) 밖의 독립 화면.
 * Figma 정의가 없어 최소 카드 레이아웃(Tailwind flex — innogrid 에 카드/센터 레이아웃 컴포넌트 부재, research R-6).
 * 이미 인증된 사용자는 기본 페이지로 이동한다(Edge Case).
 */
export default function LoginPage() {
  const { status } = useAuth()
  if (status === 'authenticated') return <Navigate to={DEFAULT_PATH} replace />

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 px-4">
      <div className="w-full max-w-[400px] rounded-md border border-gray-75 bg-white p-8 shadow-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <img src={logo} alt="AIMS Cloud" className="h-7" />
          <h1 className="text-lg font-semibold text-gray-900">로그인</h1>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
