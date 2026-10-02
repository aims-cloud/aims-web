import { Link } from 'react-router-dom'
import { SERVER_NOT_FOUND_MESSAGE } from '../model/openstackServerPresentation'

export const OPENSTACK_VIRTUAL_SERVER_PATH = '/openstack/compute/virtual-server'

/** 상세 페이지 — 존재하지 않는 serverId 안내 + 목록 복귀 (specs/028 FR-057, 022 GroupUnavailable 구조). */
export default function OpenstackServerUnavailable() {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p role="status" className="text-[13px] text-gray-600">
        {SERVER_NOT_FOUND_MESSAGE}
      </p>
      <Link to={OPENSTACK_VIRTUAL_SERVER_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}
