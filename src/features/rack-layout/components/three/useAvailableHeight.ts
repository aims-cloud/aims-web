import { useEffect, useState, type RefObject } from 'react'

/**
 * 뷰포트 하단까지 남은 세로 공간(px) (specs/019 FR-049, 2026-09-22 2차 — 3D 씬 높이 확대).
 *
 * 상위 컨테이너(MainContent, overflow-y:auto)가 정해진 높이를 주지 않아 `flex-1` 이 늘어나지 않았다(실측 418px).
 * 고정 큰 높이로 페이지를 밀어내는 대신, 호스트 요소의 화면상 top 부터 뷰포트 바닥까지의 거리를 계산해
 * 런타임 높이로 준다. 기본 여백 48px = 카드 패딩 + MainContent 하단 패딩(24px 로는 21px 중첩 스크롤이 남았다 — 실측). 창·레이아웃 변화(ResizeObserver + window resize)에 따라 갱신되며, 최소 높이 이하로는
 * 줄이지 않는다(작은 화면에서는 페이지 스크롤로 도달).
 */
export function useAvailableHeight(ref: RefObject<HTMLElement | null>, bottomGapPx = 48, minPx = 360): number | null {
  const [height, setHeight] = useState<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (el === null) return
    let frame = 0
    const measure = () => {
      frame = 0
      const top = el.getBoundingClientRect().top
      const available = Math.floor(window.innerHeight - top - bottomGapPx)
      setHeight(Math.max(minPx, available))
    }
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(measure)
    }
    measure()
    const ro = new ResizeObserver(schedule)
    ro.observe(el)
    if (el.parentElement) ro.observe(el.parentElement)
    window.addEventListener('resize', schedule)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', schedule)
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [ref, bottomGapPx, minPx])

  return height
}
