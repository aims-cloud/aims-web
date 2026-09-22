import { useState } from 'react'
import WebGL from 'three/addons/capabilities/WebGL.js'
import type { RenderSupport } from '../types/rack3d'

/**
 * WebGL2 지원 여부 (specs/019 FR-036·SC-018, 3d-view-contract §3).
 * three 공식 유틸 `WebGL.isWebGL2Available()` 로 최초 렌더 시 1회 검사한다(지연 초기화 — 동기 검사라
 * 이펙트가 필요 없다). 미지원이면 3D 패널은 캔버스 대신 안내 + 2D 복귀 수단을 표시한다.
 */
export function useWebGLSupport(): RenderSupport {
  const [support] = useState<RenderSupport>(() => (WebGL.isWebGL2Available() ? 'ok' : 'unsupported'))
  return support
}
