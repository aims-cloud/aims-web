import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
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

export function useCanvasViewport(contentSize: NodeSize, containerRef: RefObject<HTMLDivElement | null>) {
  const [viewport, setViewport] = useState<Viewport>({ scale: 1, tx: CANVAS_PADDING, ty: CANVAS_PADDING })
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
    const el = containerRef.current
    if (el === null) return
    const observer = new ResizeObserver(() => fit())
    observer.observe(el)
    return () => observer.disconnect()
  }, [containerRef, fit])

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

  // 휠 줌 — passive:false 로 등록해야 preventDefault 가 유효하다
  useEffect(() => {
    const el = containerRef.current
    if (el === null) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = el.getBoundingClientRect()
      const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP
      zoomAt(factor, event.clientX - rect.left, event.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [containerRef, zoomAt])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      // 노드·컨트롤 위에서 시작한 포인터는 팬으로 취급하지 않는다
      if ((event.target as HTMLElement).closest('[data-canvas-interactive]') !== null) return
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

  return { viewport, dragging, zoomIn, zoomOut, fit, centerOn, onPointerDown, onPointerMove, onPointerUp, viewportSize }
}
