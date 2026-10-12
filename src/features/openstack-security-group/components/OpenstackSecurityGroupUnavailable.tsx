import { Link } from 'react-router-dom'
import { SECURITY_GROUP_NOT_FOUND_MESSAGE } from '../model/openstackSecurityGroupPresentation'

/** 목록 경로 상수의 단일 출처(030 선례) — 페이지의 "상세 보기" 이동과 미존재 안내 링크가 함께 쓴다. */
export const OPENSTACK_SECURITY_GROUP_PATH = '/openstack/network/security-groups'

/** 상세 페이지 — 존재하지 않는 securityGroupId 안내 + 목록 복귀 (specs/031 FR-062, research R-02). */
export default function OpenstackSecurityGroupUnavailable() {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p role="status" className="text-[13px] text-gray-600">
        {SECURITY_GROUP_NOT_FOUND_MESSAGE}
      </p>
      <Link to={OPENSTACK_SECURITY_GROUP_PATH} className="text-[13px] text-status-positive underline">
        목록으로 이동
      </Link>
    </div>
  )
}
