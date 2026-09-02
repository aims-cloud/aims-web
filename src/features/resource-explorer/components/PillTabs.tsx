/**
 * pill형 탭 (Figma 탭_xsmall 10:44180~44182).
 * Tabs(하단 보더형)·SelectButton(드롭다운)·RadioGroupButton(라디오형) 모두
 * 형태가 달라 직접 구현한다(research R-06-2 — 부재 확인 완료).
 * 활성: bg gray-600 흰 글자 / 비활성: 보더 gray-75.
 */
export interface PillTabOption {
  label: string
  value: string
}

interface PillTabsProps {
  options: PillTabOption[]
  value: string
  onChange: (value: string) => void
}

export default function PillTabs({ options, value, onChange }: PillTabsProps) {
  return (
    <div className="flex items-center gap-1.5">
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={
              isActive
                ? 'flex h-8 items-center justify-center rounded-[20px] bg-gray-600 px-3.5 text-[13px] font-semibold text-white'
                : 'flex h-8 items-center justify-center rounded-[20px] border border-gray-75 px-3.5 text-[13px] font-medium text-gray-600'
            }
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
