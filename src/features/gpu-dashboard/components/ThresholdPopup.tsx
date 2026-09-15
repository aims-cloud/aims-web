import { useState } from 'react'
import { Button, IconButton, Slider } from '@innogrid/ui'

/**
 * 요약 지표 임계값 설정 팝업 (Figma 1:22994~1:22996).
 *
 * 컨테이너는 직접 구현한다 — innogrid-ui MCP에 Popover 문서가 없고,
 * 설치본 Popover는 정보 아이콘(iconPath) 트리거 전용이라 카드 앵커 팝업에
 * 부적합하다(research D-3). 내부 조작은 Slider·Button·IconButton을 쓴다.
 *
 * 슬라이더 조정은 내부 draft로만 유지되고 "적용"에서만 커밋된다(FR-008).
 *
 * GPU-DASHBOARD-API-UI-DIFF-008: 세션 로컬 임계값 ↔ 서버 공용 정책(`PUT /thresholds`) →
 *   적용은 서버 저장 요청이며 pending 중 버튼 로딩·취소 차단, 실패 시 팝업·draft 유지(닫기는 호출자가 성공 시에만).
 *   공용 정책임을 알리는 안내 1줄을 규칙 문구 아래에 둔다(Clarify 2026-09-15).
 */
export interface ThresholdField {
  key: string
  label: string
  value: number
}

interface ThresholdPopupProps {
  title: string
  fields: ThresholdField[]
  buildRule: (draft: Record<string, number>) => string
  onApply: (draft: Record<string, number>) => void
  onClose: () => void
  isSubmitting?: boolean
  notice?: string
}

export default function ThresholdPopup({
  title,
  fields,
  buildRule,
  onApply,
  onClose,
  isSubmitting = false,
  notice,
}: ThresholdPopupProps) {
  const [draft, setDraft] = useState<Record<string, number>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, field.value])),
  )

  return (
    <div className="absolute left-0 top-[calc(100%+8px)] z-10 flex w-[380px] flex-col rounded-[4px] border border-gray-100 bg-white drop-shadow-[0px_3px_5px_rgba(0,0,0,0.15)]">
      <div className="flex items-center gap-2.5 pl-4 pr-3 pt-3.5">
        <p className="min-w-0 flex-1 text-[13px] font-semibold text-gray-900">{title}</p>
        <IconButton icon="close_sm" tooltip="닫기" onClick={onClose} disabled={isSubmitting} />
      </div>
      <div className="flex flex-col gap-6 p-6">
        {fields.map((field, index) => (
          <div key={field.key} className="flex flex-col gap-2.5">
            <p className="text-[12px] font-semibold text-gray-900">{field.label}</p>
            {/* Figma 1:22994: 라벨 아래 값 배지 행(h20) 자리 — Slider showTooltip이 이 공간에 뜬다 */}
            <div className="flex flex-col gap-1 pt-6">
              <Slider
                value={[draft[field.key]]}
                min={0}
                max={100}
                step={1}
                showTooltip
                valueFormatter={(value) => `${value}`}
                onValueChange={([value]) =>
                  setDraft((current) => ({ ...current, [field.key]: value }))
                }
              />
              {index === fields.length - 1 && (
                <>
                  <p className="text-[11px] font-medium text-gray-300">{buildRule(draft)}</p>
                  {notice !== undefined && (
                    <p className="text-[11px] font-medium text-gray-300">{notice}</p>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-1.5 px-6 pb-6 pt-4">
        <Button color="secondary" onClick={onClose} disabled={isSubmitting}>
          취소
        </Button>
        <Button color="primary" onClick={() => onApply(draft)} isLoading={isSubmitting} disabled={isSubmitting}>
          적용
        </Button>
      </div>
    </div>
  )
}
