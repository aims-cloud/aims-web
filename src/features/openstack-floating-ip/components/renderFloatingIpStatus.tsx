import type { RenderFloatingIpStatus } from '../model/floatingIpDetailItems'
import FloatingIpStatusBadge from './FloatingIpStatusBadge'

/**
 * 상세 항목 빌더에 주입하는 상태 렌더 함수 (specs/032 R-08·R-15, 030 선례).
 * 컴포넌트 파일과 분리해 react-refresh "only export components" 경고를 피한다.
 */
export const renderFloatingIpStatus: RenderFloatingIpStatus = (status) => <FloatingIpStatusBadge status={status} />
