import { Modal } from '@innogrid/ui'
import { RACK_3D_HELP_SECTIONS, RACK_3D_HELP_TITLE } from '../../model/rack3dHelpContent'

interface Rack3dHelpModalProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * 3D 안내 모달 (specs/019 FR-034 개정 — 도움말 이동). 프로젝트 도움말 패턴(CronHelpModal)과 같이
 * innogrid Modal + 읽기 전용 콘텐츠 상수. Escape 닫기·focus trap·닫기 버튼은 Modal 내장.
 */
export default function Rack3dHelpModal({ isOpen, onClose }: Rack3dHelpModalProps) {
  if (!isOpen) return null
  return (
    <Modal isOpen title={RACK_3D_HELP_TITLE} onRequestClose={onClose} size={{ width: 640 }}>
      <div className="flex flex-col gap-5 pb-2">
        {RACK_3D_HELP_SECTIONS.map((section) => (
          <section key={section.title} className="flex flex-col gap-2">
            <h3 className="text-[13px] font-semibold text-gray-900">{section.title}</h3>
            <ul className="flex list-disc flex-col gap-1 pl-4">
              {section.items.map((item) => (
                <li key={item} className="text-[13px] font-medium leading-[1.5] text-gray-700">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  )
}
