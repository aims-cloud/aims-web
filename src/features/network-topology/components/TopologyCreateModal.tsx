import { useState } from 'react'
import { Button, FileInput, Input, Modal, Textarea } from '@innogrid/ui'
import type { TopologyCreateInput } from '../types/topology'

interface TopologyCreateModalProps {
  isOpen: boolean
  onClose: () => void
  /** 필수 검증을 통과한 입력값으로만 호출된다(FR-016·FR-019). */
  onCreate: (input: TopologyCreateInput) => void
}

/** 배경화면 용도이므로 이미지 확장자만 허용한다(spec Assumptions). */
const BACKGROUND_EXTENSIONS = ['jpg', 'jpeg', 'png']

interface FieldLabelProps {
  children: string
  required?: boolean
}

// 입력 필드 라벨 — innogrid-ui Label은 MCP에 문서화되지 않아 사용하지 않는다
// (constitution I). Figma 입력 필드_타이틀(13px SemiBold + red/500 필수 마크) 재현.
function FieldLabel({ children, required = false }: FieldLabelProps) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

/**
 * 토폴로지 생성 모달 (Figma 1:38670).
 * 생성 결과는 세션 내 목록에만 반영되고 서버에 저장되지 않는다(FR-019).
 */
export default function TopologyCreateModal({
  isOpen,
  onClose,
  onCreate,
}: TopologyCreateModalProps) {
  const [name, setName] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [description, setDescription] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)

  const resetForm = () => {
    setName('')
    setFiles([])
    setDescription('')
    setFileError(null)
  }

  // 닫으면 입력값을 폐기한다(FR-018).
  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleCreate = () => {
    const backgroundFile = files[0]
    if (name.trim() === '' || backgroundFile === undefined) return
    onCreate({ name, backgroundFile, description })
    resetForm()
  }

  return (
    <Modal
      isOpen={isOpen}
      title="토폴로지 생성"
      size={{ width: 480 }}
      onRequestClose={handleClose}
      action={handleCreate}
      buttonTitle="생성"
      buttonDisabled={name.trim() === '' || files.length === 0}
      subButton={
        <Button color="secondary" onClick={handleClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>토폴로지 명</FieldLabel>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="토폴로지명을 입력해주세요."
            customSize={{ width: '100%' }}
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>배경화면</FieldLabel>
          <FileInput
            files={files}
            onAddFile={(nextFiles) => {
              setFiles(nextFiles)
              setFileError(null)
            }}
            onDeleteFile={({ fileIndex }) =>
              setFiles((prev) => prev.filter((_, index) => index !== fileIndex))
            }
            extensions={BACKGROUND_EXTENSIONS}
            onError={({ errorMessage }) => setFileError(errorMessage)}
          />
          {fileError !== null && <p className="text-[13px] text-red-500">{fileError}</p>}
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel>설명</FieldLabel>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="설명을 입력해주세요."
            customSize={{ width: '100%', height: 80 }}
          />
        </div>
      </div>
    </Modal>
  )
}
