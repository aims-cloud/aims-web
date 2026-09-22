import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { Color, DoubleSide, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import type { MaterialId } from './geometry/parts'

/**
 * PBR 재질 5종 (specs/019 FR-045). 모든 맵은 public/3d/textures (ambientCG CC0, manifest.json).
 * - painted: 분체도장 금속(랙 프레임·섀시) — metalness 낮음, roughness 중간
 * - brushed: 브러시드 금속(레일·이어·손잡이) — metalness 높음
 * - perforated: 타공판(통풍구·팬 그릴) — alphaMap 으로 실제 구멍
 * - plastic: 베젤·베이 캐리어 — metalness 0
 * - dark: 리세스·홀·포트 자리 — 도장 맵을 어둡게 틴트(텍스처 없는 단색 재질을 두지 않는다)
 */

const TEX = '/3d/textures'

const PATHS = {
  paintedColor: `${TEX}/painted-metal/color.jpg`,
  paintedNormal: `${TEX}/painted-metal/normal.jpg`,
  paintedRough: `${TEX}/painted-metal/roughness.jpg`,
  paintedMetal: `${TEX}/painted-metal/metalness.jpg`,
  brushedColor: `${TEX}/brushed-metal/color.jpg`,
  brushedNormal: `${TEX}/brushed-metal/normal.jpg`,
  brushedRough: `${TEX}/brushed-metal/roughness.jpg`,
  brushedMetal: `${TEX}/brushed-metal/metalness.jpg`,
  perfColor: `${TEX}/perforated/color.jpg`,
  perfNormal: `${TEX}/perforated/normal.jpg`,
  perfRough: `${TEX}/perforated/roughness.jpg`,
  perfMetal: `${TEX}/perforated/metalness.jpg`,
  perfOpacity: `${TEX}/perforated/opacity.jpg`,
  plasticColor: `${TEX}/plastic/color.jpg`,
  plasticNormal: `${TEX}/plastic/normal.jpg`,
  plasticRough: `${TEX}/plastic/roughness.jpg`,
} as const

export const TEXTURE_PATHS: readonly string[] = Object.values(PATHS)

function prep(t: Texture, repeat: number, srgb: boolean): Texture {
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 8
  if (srgb) t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
}

export type RackMaterials = Record<MaterialId, MeshStandardMaterial>

export function useRackMaterials(): RackMaterials {
  const t = useTexture(PATHS)
  return useMemo(() => {
    const painted = new MeshStandardMaterial({
      map: prep(t.paintedColor, 2, true),
      normalMap: prep(t.paintedNormal, 2, false),
      roughnessMap: prep(t.paintedRough, 2, false),
      metalnessMap: prep(t.paintedMetal, 2, false),
      color: new Color('#4c515a'), // 그라파이트 도장 틴트 — 차콜 배경에서 실루엣이 분리되도록 한 단계 밝게(2차)
      metalness: 0.35,
      roughness: 0.75,
    })
    const brushed = new MeshStandardMaterial({
      map: prep(t.brushedColor, 3, true),
      normalMap: prep(t.brushedNormal, 3, false),
      roughnessMap: prep(t.brushedRough, 3, false),
      metalnessMap: prep(t.brushedMetal, 3, false),
      color: new Color('#b7bcc2'),
      metalness: 0.85,
      roughness: 0.45,
    })
    const perforated = new MeshStandardMaterial({
      map: prep(t.perfColor, 6, true),
      normalMap: prep(t.perfNormal, 6, false),
      roughnessMap: prep(t.perfRough, 6, false),
      metalnessMap: prep(t.perfMetal, 6, false),
      alphaMap: prep(t.perfOpacity, 6, false),
      color: new Color('#8a8f96'),
      metalness: 0.6,
      roughness: 0.5,
      transparent: true,
      alphaTest: 0.45,
      side: DoubleSide,
    })
    const plastic = new MeshStandardMaterial({
      map: prep(t.plasticColor, 2, true),
      normalMap: prep(t.plasticNormal, 2, false),
      roughnessMap: prep(t.plasticRough, 2, false),
      color: new Color('#33383f'),
      metalness: 0,
      roughness: 0.5,
    })
    const dark = new MeshStandardMaterial({
      map: prep(t.paintedColor.clone(), 4, true),
      normalMap: prep(t.paintedNormal.clone(), 4, false),
      roughnessMap: prep(t.paintedRough.clone(), 4, false),
      color: new Color('#15171a'),
      metalness: 0.2,
      roughness: 0.85,
    })
    return { painted, brushed, perforated, plastic, dark }
  }, [t])
}
