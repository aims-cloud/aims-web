import { Link } from 'react-router-dom'
import { IMAGE_NOT_FOUND_MESSAGE } from '../model/openstackImagePresentation'

export const OPENSTACK_IMAGE_PATH = '/openstack/compute/image'

/** 상세 페이지 — 존재하지 않는 imageId 안내 + 목록 복귀 (specs/030 FR-042, research R-02). */
export default function OpenstackImageUnavailable() {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p role="status" className="text-[13px] text-gray-600">
        {IMAGE_NOT_FOUND_MESSAGE}
      </p>
      <Link to={OPENSTACK_IMAGE_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}
