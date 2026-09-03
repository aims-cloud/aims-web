import { NumberField } from '@innogrid/ui'
import { isValidPrice } from '../model/pricePolicyValidation'

interface PriceInputProps {
  /** NumberField 필드 식별자(NUM-SYS-IDENTIFIER) — 한 화면 내 유일해야 한다. */
  id: string
  /** 접근성 라벨용 행 이름(FR-021) — 예: 'Vcore', 'Rocky catalog 01' */
  label: string
  value: number
  onChange: (value: number) => void
}

/**
 * 1시간당 가격 입력 (Figma 140×28 "값+원" 박스 — 10:108668).
 * innogrid NumberField(unit '원' — 증감 버튼 자동 숨김, NUM-LAYOUT-UNIT)를 그대로 쓰는
 * 얇은 래퍼다. HTML input을 새로 만들지 않는다(specs/014 research R-2).
 * 빈 입력은 NumberField가 0으로 보고하고 '-' 단독 입력 등은 NaN으로 올라온다 —
 * 유효성 판단은 isValidPrice(호출부 책임, NUM-INTERACTION-ENTRY)가 담당하며
 * 유효하지 않으면 오류 테두리와 함께 제출 버튼이 비활성된다(FR-012 — 색상 단독 표시 금지).
 */
export default function PriceInput({ id, label, value, onChange }: PriceInputProps) {
  const valid = isValidPrice(value)
  return (
    <NumberField
      id={id}
      value={value}
      onChange={(_, next) => onChange(next)}
      min={0}
      size="small"
      customSize={{ width: 140 }}
      unit="원"
      variant={valid ? 'default' : 'err'}
      aria-label={`${label} 1시간당 가격(원)`}
      aria-invalid={!valid}
    />
  )
}
