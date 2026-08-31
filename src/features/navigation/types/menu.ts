/**
 * Navigation 메뉴 트리의 단위.
 *
 * 설계 근거: specs/002-layout-redesign/data-model.md 1
 */

/**
 * Figma LNB(14:179909)의 계층은 최대 2단계다.
 * 이전 모델에 있던 depth 3은 새 디자인에 존재하지 않는다(research R-002).
 */
export type MenuDepth = 1 | 2

export type MenuItem = {
  /**
   * 절대 경로. 트리 전체에서 고유하며 React key로 사용한다.
   * `children`이 있는 그룹에서는 라우트로 등록되지 않고
   * 자식 경로의 접두어 역할만 한다.
   */
  path: string
  /** Figma에 정의된 표시 텍스트. */
  label: string
  /** 렌더링 규격(높이·패딩)을 결정한다. 1 = 44px 행, 2 = 40px 행. */
  depth: MenuDepth
  /**
   * 1depth에만 존재하는 24px 메뉴 아이콘.
   * Figma에서 내보낸 SVG를 정적 import한 자산 URL이다.
   */
  icon?: string
  /** 하위 항목. 존재하면 그룹, 없으면 리프. */
  children?: MenuItem[]
}
