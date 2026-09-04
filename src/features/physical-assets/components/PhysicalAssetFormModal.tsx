import { useState } from 'react'
import { Button, DateField, Input, Modal, NumberField, Select, type DateValue } from '@innogrid/ui'
import {
  CLASSIFICATION_MAJOR_OPTIONS,
  CLOCK_GHZ_OPTIONS,
  MEMORY_GB_OPTIONS,
  toDateText,
  toDateValue,
} from '../model/physicalAssetFormMapper'
import { hasFormatErrors } from '../model/physicalAssetValidation'
import type { PhysicalAsset, PhysicalAssetDraft } from '../types/physicalAsset'
import IpAddressFields from './IpAddressFields'
import ParentAssetSelect from './ParentAssetSelect'
import PhysicalAssetFormSection, { FieldLabel } from './PhysicalAssetFormSection'
import RemarkFields from './RemarkFields'

interface OptionItem {
  label: string
  value: string
}

function toOptions(values: readonly string[]): OptionItem[] {
  return values.map((value) => ({ label: value, value }))
}

const MAJOR_OPTIONS = toOptions(CLASSIFICATION_MAJOR_OPTIONS)
const CLOCK_OPTIONS = toOptions(CLOCK_GHZ_OPTIONS)
const MEMORY_OPTIONS = toOptions(MEMORY_GB_OPTIONS)

interface PhysicalAssetFormModalProps {
  mode: 'create' | 'edit'
  initialDraft: PhysicalAssetDraft
  /** 상위자산 후보 — 편집 시 자기+하위 제외는 ParentAssetSelect가 처리(FR-014) */
  assets: PhysicalAsset[]
  editingAssetId: string | null
  onSubmit: (draft: PhysicalAssetDraft) => void
  onClose: () => void
}

/**
 * 물리자산 추가/편집 모달 (Figma 13:168088 — specs/020 US4, ui-contract §7).
 * 생성·편집이 동일 폼을 mode로 공유한다(FR-012). 본문 스크롤은 Modal 내장
 * (헤더·푸터 고정, viewport 초과 없음). Figma에 필수 표시가 없어 required
 * 마커·업무 필수값 검증을 추가하지 않는다(FR-013) — 저장 차단은 형식 오류
 * (IP 쌍 완전성)뿐이다(FR-016). 클럭(GHz)·메모리(GB)는 스펙 명시대로 Select
 * (Figma 스테퍼 시각과의 차이는 research R-1c 기록).
 */
export default function PhysicalAssetFormModal({
  mode,
  initialDraft,
  assets,
  editingAssetId,
  onSubmit,
  onClose,
}: PhysicalAssetFormModalProps) {
  const [draft, setDraft] = useState<PhysicalAssetDraft>(initialDraft)

  const patch = (partial: Partial<PhysicalAssetDraft>) =>
    setDraft((prev) => ({ ...prev, ...partial }))

  return (
    <Modal
      isOpen
      title={mode === 'create' ? '물리자산 추가' : '물리자산 편집'}
      onRequestClose={onClose}
      size={{ width: 720 }}
      action={() => onSubmit(draft)}
      buttonTitle="저장"
      buttonDisabled={hasFormatErrors(draft)}
      subButton={
        <Button color="secondary" onClick={onClose}>
          취소
        </Button>
      }
    >
      <div className="flex flex-col gap-6 pb-2">
        <PhysicalAssetFormSection title="자산 정보" columns={1}>
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-name">명칭</FieldLabel>
            <Input
              id="asset-name"
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>상위자산</FieldLabel>
            <ParentAssetSelect
              assets={assets}
              editingAssetId={editingAssetId}
              value={draft.parentId}
              onChange={(parentId) => patch({ parentId })}
            />
          </div>
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="분류 정보">
          <div className="flex flex-col gap-2.5">
            <FieldLabel>대분류</FieldLabel>
            <Select
              options={MAJOR_OPTIONS}
              value={MAJOR_OPTIONS.find((o) => o.value === draft.classification.major) ?? null}
              onChange={(next) =>
                patch({ classification: { ...draft.classification, major: next?.value ?? '' } })
              }
              placeholder="선택해주세요."
              customSize={{ width: '100%' }}
            />
          </div>
          {(
            [
              ['중분류', 'middle'],
              ['소분류', 'minor'],
              ['세분류', 'detail'],
            ] as const
          ).map(([label, key]) => (
            <div key={key} className="flex flex-col gap-2.5">
              <FieldLabel htmlFor={`asset-classification-${key}`}>{label}</FieldLabel>
              <Input
                id={`asset-classification-${key}`}
                value={draft.classification[key]}
                onChange={(e) =>
                  patch({ classification: { ...draft.classification, [key]: e.target.value } })
                }
                placeholder="입력해주세요"
                customSize={{ width: '100%' }}
              />
            </div>
          ))}
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="장비위치">
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-data-center">데이터센터</FieldLabel>
            <Input
              id="asset-data-center"
              value={draft.location.dataCenter}
              onChange={(e) => patch({ location: { ...draft.location, dataCenter: e.target.value } })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-rack-location">랙위치</FieldLabel>
            <Input
              id="asset-rack-location"
              value={draft.location.rackLocation}
              onChange={(e) =>
                patch({ location: { ...draft.location, rackLocation: e.target.value } })
              }
              placeholder="DCOJ-2F-Z1-01-02"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-mount-point">마운트 포인트</FieldLabel>
            <Input
              id="asset-mount-point"
              value={draft.location.mountPoint}
              onChange={(e) => patch({ location: { ...draft.location, mountPoint: e.target.value } })}
              placeholder="F-36U"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-unit-size">단위 크기</FieldLabel>
            <NumberField
              id="asset-unit-size"
              value={draft.location.unitSize}
              onChange={(_, value) => patch({ location: { ...draft.location, unitSize: value } })}
              min={0}
              unit="U"
              customSize={{ width: '100%' }}
            />
          </div>
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="업무 구분">
          {(
            [
              ['시스템', 'system'],
              ['업무명', 'businessName'],
              ['호스트명', 'hostName'],
              ['서버명', 'serverName'],
            ] as const
          ).map(([label, key]) => (
            <div key={key} className="flex flex-col gap-2.5">
              <FieldLabel htmlFor={`asset-business-${key}`}>{label}</FieldLabel>
              <Input
                id={`asset-business-${key}`}
                value={draft.business[key]}
                onChange={(e) => patch({ business: { ...draft.business, [key]: e.target.value } })}
                placeholder="입력해주세요"
                customSize={{ width: '100%' }}
              />
            </div>
          ))}
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="장비 정보">
          {(
            [
              ['의존성', 'dependency'],
              ['제조사', 'manufacturer'],
              ['모델명', 'modelName'],
              ['유형', 'equipmentType'],
              ['시리얼넘버', 'serialNumber'],
            ] as const
          ).map(([label, key]) => (
            <div key={key} className="flex flex-col gap-2.5">
              <FieldLabel htmlFor={`asset-equipment-${key}`}>{label}</FieldLabel>
              <Input
                id={`asset-equipment-${key}`}
                value={draft.equipment[key]}
                onChange={(e) => patch({ equipment: { ...draft.equipment, [key]: e.target.value } })}
                placeholder="입력해주세요"
                customSize={{ width: '100%' }}
              />
            </div>
          ))}
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-equipment-power">전력량</FieldLabel>
            <NumberField
              id="asset-equipment-power"
              value={draft.equipment.power}
              onChange={(_, value) => patch({ equipment: { ...draft.equipment, power: value } })}
              min={0}
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>설치일</FieldLabel>
            <DateField
              type="date"
              placeholder="YYYY-MM-DD"
              startDate={toDateValue(draft.equipment.installedAt) as DateValue}
              onChange={(date: DateValue) =>
                patch({ equipment: { ...draft.equipment, installedAt: toDateText(date) } })
              }
            />
          </div>
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="자원 정보">
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-resource-model">모델명</FieldLabel>
            <Input
              id="asset-resource-model"
              value={draft.resource.modelName}
              onChange={(e) => patch({ resource: { ...draft.resource, modelName: e.target.value } })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>클럭(GHz)</FieldLabel>
            <Select
              options={CLOCK_OPTIONS}
              value={CLOCK_OPTIONS.find((o) => o.value === draft.resource.clockGhz) ?? null}
              onChange={(next) =>
                patch({ resource: { ...draft.resource, clockGhz: next?.value ?? '' } })
              }
              placeholder="선택해주세요."
              customSize={{ width: '100%' }}
            />
          </div>
          {(
            [
              ['소켓', 'sockets'],
              ['코어', 'cores'],
              ['총 코어', 'totalCores'],
            ] as const
          ).map(([label, key]) => (
            <div key={key} className="flex flex-col gap-2.5">
              <FieldLabel htmlFor={`asset-resource-${key}`}>{label}</FieldLabel>
              {/* 총 코어는 소켓×코어로 자동 계산하지 않는다 — 입력값 유지(Clarifications 17) */}
              <NumberField
                id={`asset-resource-${key}`}
                value={draft.resource[key]}
                onChange={(_, value) => patch({ resource: { ...draft.resource, [key]: value } })}
                min={0}
                customSize={{ width: '100%' }}
              />
            </div>
          ))}
          <div className="flex flex-col gap-2.5">
            <FieldLabel>메모리(GB)</FieldLabel>
            <Select
              options={MEMORY_OPTIONS}
              value={MEMORY_OPTIONS.find((o) => o.value === draft.resource.memoryGb) ?? null}
              onChange={(next) =>
                patch({ resource: { ...draft.resource, memoryGb: next?.value ?? '' } })
              }
              placeholder="선택해주세요."
              customSize={{ width: '100%' }}
            />
          </div>
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="OS 정보">
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-os-version">OS 버전</FieldLabel>
            <Input
              id="asset-os-version"
              value={draft.os.osVersion}
              onChange={(e) => patch({ os: { ...draft.os, osVersion: e.target.value } })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>설치일</FieldLabel>
            <DateField
              type="date"
              placeholder="YYYY-MM-DD"
              startDate={toDateValue(draft.os.installedAt) as DateValue}
              onChange={(date: DateValue) =>
                patch({ os: { ...draft.os, installedAt: toDateText(date) } })
              }
            />
          </div>
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="IP" columns={1}>
          <IpAddressFields rows={draft.ips} onChange={(ips) => patch({ ips })} />
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="현황 정보">
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-status">상태</FieldLabel>
            <Input
              id="asset-status"
              value={draft.status.status}
              onChange={(e) => patch({ status: { ...draft.status, status: e.target.value } })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel htmlFor="asset-remaining">잔존</FieldLabel>
            <Input
              id="asset-remaining"
              value={draft.status.remaining}
              onChange={(e) => patch({ status: { ...draft.status, remaining: e.target.value } })}
              placeholder="입력해주세요"
              customSize={{ width: '100%' }}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>가동일</FieldLabel>
            <DateField
              type="date"
              placeholder="YYYY-MM-DD"
              startDate={toDateValue(draft.status.operationStartedAt) as DateValue}
              onChange={(date: DateValue) =>
                patch({ status: { ...draft.status, operationStartedAt: toDateText(date) } })
              }
            />
          </div>
        </PhysicalAssetFormSection>

        <PhysicalAssetFormSection title="비고" columns={1}>
          <RemarkFields rows={draft.remarks} onChange={(remarks) => patch({ remarks })} />
        </PhysicalAssetFormSection>
      </div>
    </Modal>
  )
}
