import { useEffect, useRef, useState } from 'react'
import { Input, NumberField } from '@innogrid/ui'
import { COLOR_PALETTE, hexToRgb, isHexColor, normalizeHex, rgbToHex } from '../model/colorUtils'

interface ColorSwatchPickerProps {
  /** '#RRGGBB' */
  value: string
  onChange: (hex: string) => void
  error?: string
  /** VSG-API-UI-DIFF-009: 선 스타일 API 미지원 시 비활성(팔레트 열리지 않음) */
  disabled?: boolean
}

/**
 * 선 색상 선택 (Figma 15:183364 — swatch 버튼 → 팔레트 그리드 + 현재색 + HEX + R/G/B).
 * innogrid-ui에 ColorPicker·범용 Popover가 없어 직접 구현한다(research R-2, plan Complexity Tracking).
 * 입력 컨트롤(Input·NumberField)은 innogrid-ui를 사용한다.
 */
export default function ColorSwatchPicker({ value, onChange, error, disabled = false }: ColorSwatchPickerProps) {
  const [open, setOpen] = useState(false)
  const [hexInput, setHexInput] = useState(value.replace('#', ''))
  const [syncedValue, setSyncedValue] = useState(value)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  // 외부 value(팔레트·RGB 변경)가 바뀌면 hex 입력을 동기화한다 — 렌더 중 상태 조정 패턴(React 문서).
  if (value !== syncedValue) {
    setSyncedValue(value)
    setHexInput(value.replace('#', ''))
  }

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current !== null && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [open])

  const rgb = hexToRgb(value) ?? { r: 0, g: 0, b: 0 }
  const swatchColor = isHexColor(value) ? value : '#FFFFFF'

  const handleHexChange = (raw: string) => {
    const cleaned = raw.replace('#', '').slice(0, 6)
    setHexInput(cleaned)
    if (isHexColor(`#${cleaned}`)) onChange(normalizeHex(cleaned))
    else onChange(`#${cleaned}`) // 불완전한 값은 상위 검증에서 오류로 표시된다
  }

  const handleRgbChange = (channel: 'r' | 'g' | 'b', next: number) => {
    const merged = { ...rgb, [channel]: next }
    onChange(rgbToHex(merged.r, merged.g, merged.b))
  }

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1">
      <button
        ref={triggerRef}
        type="button"
        aria-label="선 색상 선택"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`h-8 w-20 rounded-[4px] border ${error ? 'border-red-500' : 'border-gray-75'}`}
        style={{ backgroundColor: swatchColor }}
        disabled={disabled}
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev)
        }}
      />
      {error !== undefined && <span className="text-xs text-red-500">{error}</span>}
      {open && (
        <div
          role="dialog"
          aria-label="색상 팔레트"
          className="absolute left-[88px] top-0 z-10 flex flex-col gap-3 rounded-[4px] border border-gray-100 bg-white p-3 shadow-[0px_3px_5px_rgba(0,0,0,0.15)]"
        >
          <div className="grid grid-cols-8 gap-1">
            {COLOR_PALETTE.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={color}
                aria-pressed={color === value}
                className={`size-4 rounded-[2px] border ${
                  color === value ? 'border-gray-900 ring-1 ring-gray-900' : 'border-gray-75'
                }`}
                style={{ backgroundColor: color }}
                onClick={() => onChange(color)}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="size-4 shrink-0 rounded-[2px] border border-gray-75" style={{ backgroundColor: swatchColor }} />
            <div className="flex items-center gap-1">
              <span className="text-[13px] text-gray-600">#</span>
              <Input
                value={hexInput}
                onChange={(e) => handleHexChange(e.target.value)}
                variant={isHexColor(`#${hexInput}`) ? 'default' : 'err'}
                customSize={{ width: 80 }}
                aria-label="HEX 색상"
              />
            </div>
            {(['r', 'g', 'b'] as const).map((channel) => (
              <div key={channel} className="flex items-center gap-1">
                <span className="text-[13px] uppercase text-gray-600">{channel}</span>
                <NumberField
                  id={`edge-color-${channel}`}
                  value={rgb[channel]}
                  min={0}
                  max={255}
                  onChange={(_, next) => handleRgbChange(channel, next)}
                  customSize={{ width: 72 }}
                  aria-label={channel.toUpperCase()}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
