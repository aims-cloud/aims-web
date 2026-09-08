import { useLogout } from '../features/auth/hooks/useLogout'
import AppLayout from '../shared/components/layout/AppLayout'

/**
 * 인증된 사용자용 업무 화면 셸. shared 의 AppLayout/Header 는 features 를 import 할 수 없어
 * (architecture 규칙: shared → features 금지) app 계층이 로그아웃 동작을 주입한다(specs/023 FR-013).
 */
export default function AuthenticatedShell() {
  const handleLogout = useLogout()
  return <AppLayout onLogout={() => void handleLogout()} />
}
