import type { RenderImageStatus } from '../model/imageDetailItems'
import ImageStatusBadge from './ImageStatusBadge'

/**
 * 화면 모델 셀렉터에 주입하는 상태 렌더러 (specs/030 plan D-9).
 * model 계층이 .tsx·@innogrid/ui를 import하면 node 테스트 러너가 로드할 수 없으므로 여기서 경계를 만든다.
 * 목록 셀(OpenstackImageTable)과 같은 ImageStatusBadge를 쓴다. 컴포넌트 파일과 분리한 이유는 react-refresh 규칙.
 */
export const renderImageStatus: RenderImageStatus = (status) => <ImageStatusBadge status={status} />
