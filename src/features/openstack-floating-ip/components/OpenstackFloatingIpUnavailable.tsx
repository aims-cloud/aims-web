import { Link } from 'react-router-dom'
import { FLOATING_IP_NOT_FOUND_MESSAGE } from '../model/openstackFloatingIpPresentation'

/** 목록 경로 상수의 단일 출처(030·031 선례) — 페이지의 "상세 보기" 이동과 미존재 안내 링크가 함께 쓴다. */
export const OPENSTACK_FLOATING_IP_PATH = '/openstack/network/floating-ips'

/** 상세 페이지 — 존재하지 않는 floatingIpId 안내 + 목록 복귀 (specs/032 FR-052, research R-02). 빈 카드·빈 탭을 그리지 않는다. */
export default function OpenstackFloatingIpUnavailable() {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p role="status" className="text-[13px] text-gray-600">
        {FLOATING_IP_NOT_FOUND_MESSAGE}
      </p>
      <Link to={OPENSTACK_FLOATING_IP_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}
