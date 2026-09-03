import { Modal } from '@innogrid/ui'
import {
  CRON_EXAMPLE_ROWS,
  CRON_FIELD_ROWS,
  CRON_FORMAT_GUIDE,
  CRON_HELP_TITLE,
  CRON_SPECIAL_CHARACTER_ROWS,
} from '../model/cronHelpContent'

interface CronHelpModalProps {
  isOpen: boolean
  onClose: () => void
}

/** 문서 표 공통 헤더 셀 — innogrid에 정보 문서용 표 컴포넌트가 없어 semantic table 직접 구현. */
function HeaderCell({ children }: { children: string }) {
  return (
    <th className="border-b border-gray-100 px-3.5 py-3 text-left text-[13px] font-semibold text-gray-900">
      {children}
    </th>
  )
}

function BodyCell({ children }: { children: string }) {
  return (
    <td className="border-b border-gray-25 px-3.5 py-3 text-left align-top text-[13px] font-medium whitespace-pre-wrap text-gray-600">
      {children}
    </td>
  )
}

/**
 * 실행주기 설명 (Cron Expression) 모달 (Figma 10:117975, FR-017~019).
 * 콘텐츠는 cronHelpContent 읽기 전용 상수를 map 렌더한다 — 정보 문서이므로
 * cron 해석·실행 엔진 없음. 긴 콘텐츠 스크롤·Escape 닫기·focus trap은 Modal 내장.
 */
export default function CronHelpModal({ isOpen, onClose }: CronHelpModalProps) {
  if (!isOpen) return null
  return (
    <Modal isOpen title={CRON_HELP_TITLE} onRequestClose={onClose} size={{ width: 740 }}>
      <div className="flex flex-col gap-6 pb-2">
        {/* 입력 형식 안내 박스 */}
        <div className="flex flex-col gap-3 rounded bg-gray-25 p-4">
          <span className="text-[13px] font-semibold text-gray-400">{CRON_FORMAT_GUIDE.title}</span>
          <p className="text-[13px] font-medium text-gray-900">
            {CRON_FORMAT_GUIDE.description}
            <br />
            {CRON_FORMAT_GUIDE.fieldOrder}
          </p>
          <span className="text-[13px] font-semibold text-gray-400">
            {CRON_FORMAT_GUIDE.cautionTitle}
          </span>
          <ul className="flex list-disc flex-col gap-1 pl-4">
            {CRON_FORMAT_GUIDE.cautions.map((caution) => (
              <li key={caution} className="text-[13px] font-medium text-gray-900">
                {caution}
              </li>
            ))}
          </ul>
        </div>

        {/* 필드 설명 표 */}
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[26%]" />
            <col className="w-[22%]" />
            <col className="w-[26%]" />
            <col className="w-[26%]" />
          </colgroup>
          <thead>
            <tr>
              <HeaderCell>필드명</HeaderCell>
              <HeaderCell>필수 여부</HeaderCell>
              <HeaderCell>입력값</HeaderCell>
              <HeaderCell>특수문자</HeaderCell>
            </tr>
          </thead>
          <tbody>
            {CRON_FIELD_ROWS.map((row) => (
              <tr key={row.name}>
                <BodyCell>{row.name}</BodyCell>
                <BodyCell>{row.required}</BodyCell>
                <BodyCell>{row.values}</BodyCell>
                <BodyCell>{row.specialCharacters}</BodyCell>
              </tr>
            ))}
          </tbody>
        </table>

        {/* 특수문자 설명 */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-gray-900">• 특수문자 설명</span>
          <table className="w-full table-fixed border-collapse">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[82%]" />
            </colgroup>
            <tbody>
              {CRON_SPECIAL_CHARACTER_ROWS.map((row) => (
                <tr key={row.symbol}>
                  <BodyCell>{row.symbol}</BodyCell>
                  <BodyCell>{row.description}</BodyCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 사용예제 */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-gray-900">• 사용예제</span>
          <table className="w-full table-fixed border-collapse">
            <colgroup>
              <col className="w-[32%]" />
              <col className="w-[68%]" />
            </colgroup>
            <thead>
              <tr>
                <HeaderCell>실행주기</HeaderCell>
                <HeaderCell>설명</HeaderCell>
              </tr>
            </thead>
            <tbody>
              {CRON_EXAMPLE_ROWS.map((row) => (
                <tr key={`${row.expression}-${row.description}`}>
                  <BodyCell>{row.expression}</BodyCell>
                  <BodyCell>{row.description}</BodyCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  )
}
