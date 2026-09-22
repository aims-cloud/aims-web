import { useCallback, useState } from 'react'
import type { QualityTier } from '../../types/rack3d'

export interface QualityTierState {
  tier: QualityTier
  /** 자동 판정 결과(수동 선택 전) */
  detected: QualityTier
  manual: QualityTier | null
  setManual: (tier: QualityTier | null) => void
  /** PerformanceMonitor onFallback — 자동 하향(자동 상향 없음) */
  fallback: () => void
}

/**
 * 품질 2단계 (specs/019 FR-037·SC-024, 3d-view-contract §3).
 *
 * 초기값은 **로컬 휴리스틱**으로 정한다 — drei `useDetectGPU`(detect-gpu)는 벤치마크 JSON 을 외부 CDN(unpkg)에서
 * 내려받아 FR-038(외부 CDN 의존 금지)에 어긋나므로 쓰지 않는다(research R-17 정정). WebGL 렌더러 문자열이
 * 내장/소프트웨어 GPU(Intel UHD/Iris/HD Graphics, SwiftShader, llvmpipe, Mali/Adreno/Apple GPU 모바일)이거나
 * 모바일 UA 면 Standard, 그 외 High. 이후 `PerformanceMonitor` 폴백이 하향하고, 수동 선택이 최우선이다.
 * Canvas 재마운트 없이 props 로만 반영한다.
 */
function detectTier(): QualityTier {
  if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) return 'standard'
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (gl === null) return 'standard'
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext === null ? '' : String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    if (/SwiftShader|llvmpipe|Software|Intel\(R\) (UHD|Iris|HD Graphics)|Mali|Adreno|PowerVR/i.test(renderer)) return 'standard'
    return 'high'
  } catch {
    return 'standard'
  }
}

export function useQualityTier(): QualityTierState {
  const [detected] = useState<QualityTier>(detectTier)
  const [manual, setManual] = useState<QualityTier | null>(null)
  const [fellBack, setFellBack] = useState(false)
  const fallback = useCallback(() => setFellBack(true), [])
  const tier: QualityTier = manual ?? (fellBack ? 'standard' : detected)
  return { tier, detected, manual, setManual, fallback }
}
