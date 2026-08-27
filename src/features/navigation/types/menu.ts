/**
 * Navigation 메뉴 트리의 단위.
 *
 * 설계 근거: specs/001-common-layout/data-model.md
 */
export type MenuDepth = 1 | 2 | 3

export type MenuItem = {
  /**
   * 절대 경로. 트리 전체에서 고유하며 React key로 사용한다.
   * `children`이 있는 그룹에서는 라우트로 등록되지 않고
   * 자식 경로의 접두어 역할만 한다.
   */
  path: string
  /** Figma에 정의된 표시 텍스트. 트리 전체에서는 중복될 수 있다. */
  label: string
  /** 렌더링 규격(높이·패딩·인디케이터)을 결정한다. */
  depth: MenuDepth
  /**
   * 1depth에만 존재하는 24px 메뉴 아이콘.
   *
   * Figma에서 내보낸 SVG를 정적 import한 자산 URL이다. Header와 동일한
   * 렌더링 방식을 쓰기 위해 raw SVG 문자열 주입에서 전환했다(research.md R-012).
   */
  icon?: string
  /** 하위 항목. 존재하면 그룹, 없으면 리프. */
  children?: MenuItem[]
}
