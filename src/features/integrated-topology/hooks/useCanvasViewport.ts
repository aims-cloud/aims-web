import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { CANVAS_PADDING, ZOOM_STEP } from '../model/layoutConstants'
import { clampScale, fitTransform } from '../model/topologyGeometry'
import type { NodeSize, Viewport } from '../types/topology'

/**
 * 줌·팬·화면 맞춤 — 로컬 UI 상태만 변경하며 데이터 요청·노드 드래그는 없다(FR-024·FR-027).
 * 콘텐츠 크기가 바뀌면(데이터 변경·레이어 토글) fit을 1회 수행한다.
 */
const DRAG_THRESHOLD = 4

interface DragState {
  startX: number
  startY: number
  originTx: number
  originTy: number
  moved: boolean
}

export function useCanvasViewport(contentSize: NodeSize) {
  const [viewport, setViewport] = useState<Viewport>({ scale: 1, tx: CANVAS_PADDING, ty: CANVAS_PADDING })
  // 캔버스 div는 로딩이 끝난 뒤 마운트되므로 useRef 대신 콜백 ref로 마운트 시점을 상태로 받는다.
  // (useRef만 쓰면 wheel·ResizeObserver 등록 effect가 ref가 null인 시점에 한 번 돌고 끝나 리스너가 붙지 않는다.)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const attachContainer = useCallback((el: HTMLDivElement | null) => {
    containerRef.current = el
    setContainer(el)
  }, [])
  const dragRef = useRef<DragState | null>(null)
  const [dragging, setDragging] = useState(false)

  const viewportSize = useCallback((): NodeSize => {
    const el = containerRef.current
    return el === null ? { width: 0, height: 0 } : { width: el.clientWidth, height: el.clientHeight }
  }, [containerRef])

  const fit = useCallback(() => {
    setViewport(fitTransform(contentSize, viewportSize(), CANVAS_PADDING))
  }, [contentSize, viewportSize])

  // 컨테이너 크기(외부 시스템)를 구독해 콘텐츠·뷰포트 크기가 바뀔 때 fit — observe 시점에 1회 콜백된다
  useEffect(() => {
    if (container === null) return
    const observer = new ResizeObserver(() => fit())
    observer.observe(container)
    return () => observer.disconnect()
  }, [container, fit])

  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    setViewport((prev) => {
      const scale = clampScale(prev.scale * factor)
      const ratio = scale / prev.scale
      return { scale, tx: cx - (cx - prev.tx) * ratio, ty: cy - (cy - prev.ty) * ratio }
    })
  }, [])

  const zoomCenter = useCallback(
    (factor: number) => {
      const size = viewportSize()
      zoomAt(factor, size.width / 2, size.height / 2)
    },
    [viewportSize, zoomAt],
  )

  const zoomIn = useCallback(() => zoomCenter(ZOOM_STEP), [zoomCenter])
  const zoomOut = useCallback(() => zoomCenter(1 / ZOOM_STEP), [zoomCenter])

  /** 콘텐츠 좌표(cx, cy)를 뷰포트 중앙에 둔다(미니맵 이동). */
  const centerOn = useCallback(
    (cx: number, cy: number) => {
      const size = viewportSize()
      setViewport((prev) => ({ ...prev, tx: size.width / 2 - cx * prev.scale, ty: size.height / 2 - cy * prev.scale }))
    },
    [viewportSize],
  )

  // 휠 = 커서 기준 줌. passive:false 로 등록해야 preventDefault 가 유효하다(마운트된 container에 바인딩)
  useEffect(() => {
    const el = container
    if (el === null) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = el.getBoundingClientRect()
      const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP
      zoomAt(factor, event.clientX - rect.left, event.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [container, zoomAt])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      // 노드·컨트롤 위에서 시작한 포인터는 팬으로 취급하지 않는다
      if ((event.target as HTMLElement).closest('[data-canvas-interactive]') !== null) return
      // 빈 영역 드래그(팬)가 노드 텍스트 선택으로 번지지 않게 기본 동작을 막는다
      event.preventDefault()
      dragRef.current = { startX: event.clientX, startY: event.clientY, originTx: viewport.tx, originTy: viewport.ty, moved: false }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [viewport.tx, viewport.ty],
  )

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (drag === null) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return
    drag.moved = true
    setDragging(true)
    setViewport((prev) => ({ ...prev, tx: drag.originTx + dx, ty: drag.originTy + dy }))
  }, [])

  /** 반환값: 드래그로 끝났으면 true(클릭으로 처리하지 않도록). */
  const onPointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>): boolean => {
    const drag = dragRef.current
    dragRef.current = null
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    return drag?.moved ?? false
  }, [])

  return { viewport, dragging, zoomIn, zoomOut, fit, centerOn, onPointerDown, onPointerMove, onPointerUp, viewportSize, attachContainer }
}
