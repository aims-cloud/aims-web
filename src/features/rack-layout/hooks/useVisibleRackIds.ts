import { useCallback, useEffect, useRef, useState } from 'react'
import { RACK_GAP, RACK_WIDTH } from '../model/rackLayoutGeometry'

/**
 * 가로 뷰포트에 걸친 랙 id 집합 (specs/019 plan F-2, RACK-LAYOUT-API-UI-DIFF-025).
 *
 * 랙 1개당 layout 요청 1건이라(일괄 endpoint 부재 — DIFF-020) 랙 수만큼 동시 요청이
 * 나가지 않도록, 보이는 랙 + 좌우 여유 2개만 조회 대상으로 삼는다.
 * `IntersectionObserver` 는 브라우저 표준 API 로 신규 패키지가 아니다(FR-022 유지).
 */

/** 좌우 여유 2개 랙 만큼 미리 조회한다 — 스크롤 직후 빈 프레임이 보이지 않게. */
const LOOKAHEAD_PX = 2 * (RACK_WIDTH + RACK_GAP)

export function useVisibleRackIds(root: HTMLElement | null) {
  const [visibleRackIds, setVisibleRackIds] = useState<number[]>([])
  const observerRef = useRef<IntersectionObserver | null>(null)
  const elementRackIds = useRef(new Map<Element, number>())
  const visibleRef = useRef(new Set<number>())

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let changed = false
        for (const entry of entries) {
          const rackId = elementRackIds.current.get(entry.target)
          if (rackId === undefined) continue
          if (entry.isIntersecting) {
            if (!visibleRef.current.has(rackId)) {
              visibleRef.current.add(rackId)
              changed = true
            }
          } else if (visibleRef.current.delete(rackId)) {
            changed = true
          }
        }
        if (changed) setVisibleRackIds([...visibleRef.current])
      },
      { root, rootMargin: `0px ${LOOKAHEAD_PX}px` },
    )
    observerRef.current = observer
    // root 가 바뀌면 이미 등록된 요소를 새 observer 에 다시 넣는다.
    for (const element of elementRackIds.current.keys()) observer.observe(element)

    return () => {
      observer.disconnect()
      observerRef.current = null
    }
  }, [root])

  /**
   * 랙 프레임 ref 콜백 — `ref={registerRack(rack.id)}` 형태로 사용한다.
   * React 19 의 ref cleanup 으로 언마운트 시 관찰을 해제한다.
   */
  const registerRack = useCallback(
    (rackId: number) => (element: HTMLElement | null) => {
      // React 18 타입 호환 — null 해제는 cleanup 으로 처리한다.
      if (element === null) return undefined
      elementRackIds.current.set(element, rackId)
      observerRef.current?.observe(element)
      return () => {
        observerRef.current?.unobserve(element)
        elementRackIds.current.delete(element)
        if (visibleRef.current.delete(rackId)) setVisibleRackIds([...visibleRef.current])
      }
    },
    [],
  )

  return { visibleRackIds, registerRack }
}
