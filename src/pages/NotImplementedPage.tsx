/**
 * Openstack 플랫폼의 미구현 화면 자리표시 (specs/002-layout-redesign FR-032,
 * contracts/platform-switch.md §6).
 *
 * 기존 `PlaceholderPage`(빈 div)와 분리한다 — 사용자가 "비었다"가 아니라
 * "아직 준비되지 않았다"를 알 수 있어야 하고, CMP 폴백 동작은 바꾸지 않기
 * 위해서다. 구현된 CMP 페이지를 Openstack 라우트에 연결하지 않는다.
 *
 * 문구는 Figma 정의가 없어 clarify 2026-09-30에서 확정한 1줄이다.
 * breadcrumb·title(라우트 handle)은 화면 Figma 확인 전까지 두지 않는다(FR-033).
 */
export default function NotImplementedPage() {
  return (
    <div className="flex h-full items-center justify-center">
      <p role="status" className="text-[14px] font-medium leading-[1.4] text-gray-500">
        준비 중인 화면입니다.
      </p>
    </div>
  )
}
