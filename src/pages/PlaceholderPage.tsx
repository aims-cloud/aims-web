/**
 * 페이지별 콘텐츠는 이번 기능 범위가 아니다(FR-013).
 * 모든 리프 라우트가 이 빈 컴포넌트를 공유하며,
 * 후속 기능이 라우트별 실제 페이지로 교체한다.
 */
export default function PlaceholderPage() {
  return <div className="h-full" />
}
