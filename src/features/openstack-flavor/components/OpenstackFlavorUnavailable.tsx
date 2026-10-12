import { Link } from 'react-router-dom'
import { FLAVOR_NOT_FOUND_MESSAGE } from '../model/openstackFlavorPresentation'

export const OPENSTACK_FLAVOR_PATH = '/openstack/compute/flavor'

/** 상세 페이지 — 존재하지 않는 flavorId 안내 + 목록 복귀 (specs/029 FR-052, research R-03). */
export default function OpenstackFlavorUnavailable() {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p role="status" className="text-[13px] text-gray-600">
        {FLAVOR_NOT_FOUND_MESSAGE}
      </p>
      <Link to={OPENSTACK_FLAVOR_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}
