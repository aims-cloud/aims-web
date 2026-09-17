import { Button, Loading, Modal } from '@innogrid/ui'
import { formatHistoryDateTime } from '../../../shared/api/historyMapper'
import { rackLayoutErrorMessage } from '../api/rackLayoutQueries'
import { useUnitHardwareQuery } from '../hooks/useRackLayoutQueries'
import type { SelectedRackUnit } from '../types/rackLayout'
import RackKeyValueTable, { type RackKeyValuePair } from './RackKeyValueTable'

/** 값 없음은 0·빈칸이 아니라 '-' — 미수집과 0 을 구분한다(RACK-LAYOUT-API-UI-DIFF-016). */
function text(value: string | null): string {
  return value === null || value === '' ? '-' : value
}

function count(value: number | null): string {
  return value === null ? '-' : String(value)
}

/**
 * 실장 장비 하드웨어 상세 Modal (specs/019 US8).
 *
 * RACK-LAYOUT-API-UI-DIFF-013
 * - 화면 요구: Figma 13:128593 에 장비 상세 화면이 없다(FR-015 원안은 클릭·상세 금지).
 * - API 계약: `GET /api/v1/racks/{rackId}/units/{unitId}/hardware` 가 BMC 연동 장비의
 *   모델·시리얼·CPU·메모리·전원 상태를 제공한다.
 * - 결정: FR-015 를 개정해 점유 슬롯 클릭 진입점을 만들고, 기존 읽기 전용 상세 디자인
 *   (alarm MessageDetailModal: innogrid Modal 720px + Key-Value 표)을 참고해 구성한다.
 * - 쓰기 동작 없음(전원 제어·수정 API 부재).
 */
export default function RackUnitHardwareModal({
  selected,
  onClose,
}: {
  selected: SelectedRackUnit
  onClose: () => void
}) {
  const query = useUnitHardwareQuery(selected.rackId, selected.unitId)
  const result = query.data
  const detail = result?.detail ?? null

  // 유형은 layout 의 assetType 원문을 표시한다(색만으로 의미를 전달하지 않기 위함 — DIFF-011).
  const kvRows: RackKeyValuePair[][] =
    detail === null
      ? []
      : [
          [
            { label: '장비명', value: text(selected.assetName) },
            { label: '유형', value: text(selected.assetType) },
          ],
          [
            { label: 'BMC 엔드포인트', value: text(detail.hardware.endpointId) },
            { label: '전원 상태', value: text(detail.hardware.powerState) },
          ],
          [
            { label: '제조사', value: text(detail.hardware.manufacturer) },
            { label: '모델', value: text(detail.hardware.model) },
          ],
          [
            { label: '시리얼', value: text(detail.hardware.serialNumber) },
            { label: '호스트명', value: text(detail.hardware.hostName) },
          ],
          [
            { label: '상태', value: text(detail.hardware.health) },
            { label: '메모리(GiB)', value: count(detail.hardware.memoryGiB) },
          ],
          [{ label: 'CPU 모델', value: text(detail.hardware.cpuModel) }],
          [
            { label: 'CPU 소켓 수', value: count(detail.hardware.cpuCount) },
            { label: '코어 수', value: count(detail.hardware.coreCount) },
          ],
          [
            { label: '스레드 수', value: count(detail.hardware.threadCount) },
          ],
        ]

  return (
    <Modal isOpen title="장비 하드웨어 상세" size={{ width: 720 }} onRequestClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-[13px] font-medium text-gray-600">
          {selected.rackName} · U{selected.unit} · {text(selected.assetName)}
        </p>

        {query.isPending && (
          <div className="flex items-center gap-2 py-6">
            <Loading size="small" />
            <p className="text-[13px] font-medium text-gray-600">하드웨어 정보를 불러오는 중입니다.</p>
          </div>
        )}

        {query.isError && (
          <div className="flex flex-col items-start gap-3 py-6">
            <p role="alert" className="text-[13px] font-medium text-red-500">
              {rackLayoutErrorMessage(query.error)}
            </p>
            <Button color="secondary" size="small" onClick={() => void query.refetch()}>
              다시 시도
            </Button>
          </div>
        )}

        {/* DIFF-014: 200 + data 없음 = BMC 미연동. 오류가 아니므로 빈 표를 그리지 않고 안내만 한다. */}
        {result?.status === 'not-connected' && (
          <p className="py-6 text-[13px] font-medium text-gray-600">
            BMC 미연동 장비로 하드웨어 정보를 제공하지 않습니다.
          </p>
        )}

        {detail !== null && (
          <>
            {/* DIFF-015: live=false 는 마지막 저장 스냅샷 — 실시간 정보로 표현하지 않는다. */}
            {result?.status === 'snapshot' && (
              <p className="text-[13px] font-medium text-gray-300">
                {detail.collectedAt === null
                  ? 'BMC 에 도달하지 못해 마지막 수집 정보를 표시합니다. (수집 시각 미상)'
                  : `BMC 에 도달하지 못해 마지막 수집 정보를 표시합니다. (마지막 수집: ${formatHistoryDateTime(detail.collectedAt)})`}
              </p>
            )}
            <RackKeyValueTable rows={kvRows} />
          </>
        )}
      </div>
    </Modal>
  )
}
