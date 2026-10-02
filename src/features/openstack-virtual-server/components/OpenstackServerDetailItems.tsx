import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import { gb, joinOrDash, textOrDash, yesNo } from '../model/openstackServerPresentation'
import type { OsServer } from '../types/openstackServer'

/**
 * 상세 탭·상세 정보 카드 공용 항목 빌더 (Figma 608:181339 / 608:195830,
 * specs/028 data-model.md §2 "상세 항목", ui-contract §3 상세 행).
 * 좌·우 교대 순서로 24항목(12행) + 전체 폭 설명·태그 2행.
 * 상태·전원 상태·IP는 목록 행과 같은 값이다(Figma 자리표시 값은 오류 추정으로 보정, FR-031).
 */
export function buildDetailItems(server: OsServer): { pairs: KeyValueItem[]; fullRows: KeyValueItem[] } {
  const pairs: KeyValueItem[] = [
    { label: '배포영역', value: server.deploymentZone },
    { label: '가상 서버명', value: server.name },
    { label: 'ID', value: server.id },
    { label: '별칭', value: textOrDash(server.alias) },
    { label: '오픈스택 프로젝트 ID', value: textOrDash(server.openstackProjectId) },
    { label: 'IP 주소', value: server.ipAddress },
    { label: '오픈스택 프로젝트명', value: textOrDash(server.openstackProjectName) },
    { label: '물리 서버', value: server.physicalServer },
    { label: 'vCore', value: String(server.vcore) },
    { label: 'Memory', value: gb(server.memoryGb) },
    { label: 'Disk', value: gb(server.diskGb) },
    { label: '잠금', value: yesNo(server.locked) },
    { label: '이미지 ID', value: server.imageId },
    { label: '이미지명', value: server.imageName },
    { label: '사양 ID', value: server.flavorId },
    { label: '사양', value: server.flavorName },
    { label: '가용 구역', value: server.availabilityZone },
    { label: '키페어명', value: textOrDash(server.keypairName) },
    { label: '상태', value: server.status },
    { label: '전원 상태', value: server.powerState },
    { label: '생성 일시', value: server.createdAt },
    { label: '수정 일시', value: server.updatedAt },
    { label: '보안그룹', value: joinOrDash(server.securityGroups) },
    {
      label: '연결된 볼륨',
      // Figma는 링크 스타일이지만 이동 대상 화면이 없어 클릭 동작은 두지 않는다(US3-5)
      value:
        server.volumeIds.length === 0 ? (
          '-'
        ) : (
          <span className="text-status-positive underline">{server.volumeIds.join(', ')}</span>
        ),
    },
  ]
  const fullRows: KeyValueItem[] = [
    { label: '설명', value: textOrDash(server.description) },
    { label: '태그', value: joinOrDash(server.tags) },
  ]
  return { pairs, fullRows }
}
