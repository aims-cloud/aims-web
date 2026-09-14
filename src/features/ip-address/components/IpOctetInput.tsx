import { useRef } from 'react'

import type { IpOctets } from '../types/ipAddress'

export type { IpOctets }

interface IpOctetInputProps {
  value: IpOctets
  onChange: (next: IpOctets) => void
  /** IP-ADDRESS-API-UI-DIFF-011: 편집 모달 잠금(서버가 설명만 수정 허용) */
  disabled?: boolean
  /** aria 라벨 접두(범위 모드의 시작/끝 구분) */
  ariaPrefix?: string
  /** 범위 모드 2개 나열 시 고정폭(246px) 대신 컨테이너 폭에 맞춘다(DIFF-010 표준형) */
  fullWidth?: boolean
}

const OCTET_INDEXES = [0, 1, 2, 3] as const

/**
 * 4옥텟 분할 IP 입력 (Figma 3:57486 — 246px 단일 보더 박스 안에 "." 구분 4분할).
 * innogrid-ui에 대응 컴포넌트가 없어 직접 구현한다(research R-05 —
 * MCP search_docs·46종 목록·설치본 export 대조로 부재 확인).
 *
 * 동작은 FR-016에 정의된 것이 전부다: 숫자만, 옥텟당 최대 3자리,
 * 3자리 입력 시 다음 옥텟으로 포커스 이동. 0~255 범위·IP 완전성 검증은 하지 않는다.
 * IP-ADDRESS-API-UI-DIFF-014: IPv4 4옥텟 전용(Figma). IPv6 서버 지원은 미확정 — 형식·중복·범위 검증 코드 금지(서버 판정).
 */
export default function IpOctetInput({
  value,
  onChange,
  disabled = false,
  ariaPrefix = 'IP 주소',
  fullWidth = false,
}: IpOctetInputProps) {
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
    <div
      className={`flex h-8 items-center gap-2.5 rounded border border-gray-75 px-3.5 ${fullWidth ? 'min-w-0 flex-1' : 'w-[246px]'} ${disabled ? 'bg-gray-25' : 'bg-white'}`}
    >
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
            disabled={disabled}
            aria-label={`${ariaPrefix} ${index + 1}번째 옥텟`}
            className="w-full min-w-0 bg-transparent text-center text-[13px] font-medium text-gray-600 outline-none placeholder:text-gray-200 disabled:text-gray-400"
          />
        </span>
      ))}
    </div>
  )
}
