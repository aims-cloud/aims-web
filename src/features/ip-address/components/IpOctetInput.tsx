import { useRef } from 'react'

export type IpOctets = [string, string, string, string]

interface IpOctetInputProps {
  value: IpOctets
  onChange: (next: IpOctets) => void
}

const OCTET_INDEXES = [0, 1, 2, 3] as const

/**
 * 4옥텟 분할 IP 입력 (Figma 3:57486 — 246px 단일 보더 박스 안에 "." 구분 4분할).
 * innogrid-ui에 대응 컴포넌트가 없어 직접 구현한다(research R-05 —
 * MCP search_docs·46종 목록·설치본 export 대조로 부재 확인).
 *
 * 동작은 FR-016에 정의된 것이 전부다: 숫자만, 옥텟당 최대 3자리,
 * 3자리 입력 시 다음 옥텟으로 포커스 이동. 0~255 범위·IP 완전성 검증은 하지 않는다.
 */
export default function IpOctetInput({ value, onChange }: IpOctetInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const handleChangeOctet = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 3)
    const next: IpOctets = [...value]
    next[index] = digits
    onChange(next)
    if (digits.length === 3 && index < 3) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  return (
    <div className="flex h-8 w-[246px] items-center gap-2.5 rounded border border-gray-75 bg-white px-3.5">
      {OCTET_INDEXES.map((index) => (
        <span key={index} className="flex min-w-0 flex-1 items-center gap-2.5">
          {index > 0 && <span className="shrink-0 text-[13px] text-gray-600">.</span>}
          <input
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            value={value[index]}
            onChange={(e) => handleChangeOctet(index, e.target.value)}
            inputMode="numeric"
            maxLength={3}
            aria-label={`IP 주소 ${index + 1}번째 옥텟`}
            className="w-full min-w-0 bg-transparent text-center text-[13px] font-medium text-gray-600 outline-none placeholder:text-gray-200"
          />
        </span>
      ))}
    </div>
  )
}
