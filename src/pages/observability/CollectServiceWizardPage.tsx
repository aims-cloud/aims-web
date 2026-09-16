import { useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, Stepper, Textarea } from '@innogrid/ui'
import { CollectServiceStepSelect, CollectServiceStepSettings, CollectServiceStepSummary } from '../../features/resource-explorer/components/CollectServiceSteps'
import { useCreateCollectService, useUpdateCollectService, useValidateCollectService } from '../../features/resource-explorer/hooks/useCollectServiceMutations'
import { useDiscoveredServicesQuery, useNodeServiceDetailsQuery } from '../../features/resource-explorer/hooks/useResourceExplorerQueries'
import {
  EMPTY_COLLECT_DRAFT,
  draftFromDetail,
  draftFromDiscovered,
  mapServerIssues,
  toCollectServiceRequest,
  validateStep,
  type CollectDraftError,
  type CollectServiceDraft,
} from '../../features/resource-explorer/model/collectServiceDraft'
import { explorerErrorMessage } from '../../features/resource-explorer/api/resourceExplorerQueries'
import { useWidgetQuery } from '../../shared/hooks/useWidgetQuery'
import { toUserErrorMessage } from '../../shared/notification/mutationToast'

const STEPS = [{ title: '서비스 선택' }, { title: '수집 설정' }, { title: '요약' }]

interface CollectServiceWizardPageProps {
  mode: 'create' | 'edit'
}

/**
 * 수집 서비스 추가·편집 위저드 (Figma 10:51885~52243 · RESOURCE-EXPLORER-UI-DESIGN-013, 010 AlarmPolicyWizardPage 선례).
 * 라우트 `observability/resource-explorer/node/:nodeId/services/create|:serviceId/edit`. draft는 지역 상태 — 이탈 시 폐기.
 *
 * - 1단계: `GET services/discovered` 옵션(0건 → 안내·다음 비활성). 편집은 서비스 변경 불가(읽기 전용)로 2단계에서 시작(Figma 편집 화면 미정의).
 * - 2단계 "다음": 클라이언트 규칙(계약 설명) 통과 후 `POST validate` → `valid=false`면 `issues.field`를 입력 옆에 매핑(실패 항목은 상단 목록). 검증 성공 = 3단계 진입만.
 * - 3단계 "생성/저장": `POST`/`PUT` 1회. 성공 → 노드 로그/트레이스 탭으로 복귀(공통 토스트 1회, 목록 invalidate). 실패 → 단계·입력 유지 + 서버 message.
 * RESOURCE-EXPLORER-API-UI-DIFF-034: 저장 성공을 수집 시작·수집기 반영으로 표시하지 않는다. FR-051 중복 제출 차단(`isPending`).
 */
export default function CollectServiceWizardPage({ mode }: CollectServiceWizardPageProps) {
  const navigate = useNavigate()
  const { nodeId = '', serviceId } = useParams()
  const { search } = useLocation()
  // 복귀 대상 트리 노드 id(URL `?node=`) — 없으면 탐색기 루트
  const returnNode = new URLSearchParams(search).get('node')
  const returnPath = `/observability/resource-explorer${returnNode === null ? '' : `?node=${encodeURIComponent(returnNode)}&tab=logs`}`

  const discovered = useWidgetQuery(useDiscoveredServicesQuery(nodeId, true), explorerErrorMessage)
  // 편집 프리필 — 목록 첫 페이지에서 serviceId를 찾는다(상세 단건 API 없음, 계약 F). 못 찾으면 안내.
  const services = useWidgetQuery(useNodeServiceDetailsQuery(nodeId, { pageIndex: 0, pageSize: 100, sort: null }, mode === 'edit'), explorerErrorMessage)
  const editTarget = mode === 'edit' ? (services.data?.items.find((item) => item.serviceId === serviceId) ?? null) : null

  const validate = useValidateCollectService(nodeId)
  const create = useCreateCollectService(nodeId)
  const update = useUpdateCollectService(nodeId)
  const isSaving = create.isPending || update.isPending
  // FR-051: 같은 tick 중복 클릭 차단(isPending 반영 전) — 저장·검증 공용
  const inFlight = useRef(false)

  const [draft, setDraft] = useState<CollectServiceDraft | null>(mode === 'create' ? EMPTY_COLLECT_DRAFT : null)
  const [step, setStep] = useState(mode === 'create' ? 0 : 1)
  const [showErrors, setShowErrors] = useState(false)
  const [serverErrors, setServerErrors] = useState<CollectDraftError[]>([])
  const [unmapped, setUnmapped] = useState<string[]>([])
  const [submitError, setSubmitError] = useState<string | null>(null)

  // 편집 프리필(파생 — 렌더 중 1회 설정, 010 선례의 useEffect 대신 조건부 setState)
  if (mode === 'edit' && draft === null && editTarget !== null) {
    setDraft(draftFromDetail(editTarget))
  }

  const selected = useMemo(() => discovered.data?.find((service) => service.serviceName === draft?.serviceName) ?? null, [discovered.data, draft?.serviceName])
  const portOptions = useMemo(() => {
    const ports = new Set<number>(draft?.tracePorts ?? [])
    if (selected?.port !== null && selected?.port !== undefined) ports.add(selected.port)
    return Array.from(ports).sort((a, b) => a - b)
  }, [draft?.tracePorts, selected])

  const clientErrors = draft === null ? [] : validateStep(step, draft)
  const errors = showErrors ? [...clientErrors, ...serverErrors] : serverErrors

  const patchDraft = (patch: Partial<CollectServiceDraft>) => {
    setDraft((prev) => (prev === null ? prev : { ...prev, ...patch }))
    setServerErrors([])
    setUnmapped([])
  }

  const exit = () => navigate(returnPath)

  const handleSubmit = () => {
    if (draft === null || isSaving || inFlight.current) return
    const body = toCollectServiceRequest(draft)
    if (body === null) {
      setStep(0)
      setShowErrors(true)
      return
    }
    setSubmitError(null)
    inFlight.current = true
    const settle = () => {
      inFlight.current = false
    }
    // 저장 실패는 공통 Mutation 토스트가 알리고 단계·입력값은 유지된다(specs/025). 성공 후 재조회 실패는 저장 실패로 표시하지 않는다.
    if (mode === 'edit' && serviceId !== undefined) {
      update.mutate({ serviceId, body }, { onSuccess: exit, onError: (error) => setSubmitError(toUserErrorMessage(error, '수집 서비스 편집에 실패했습니다.')), onSettled: settle })
    } else {
      create.mutate(body, { onSuccess: exit, onError: (error) => setSubmitError(toUserErrorMessage(error, '수집 서비스 추가에 실패했습니다.')), onSettled: settle })
    }
  }

  const handleNext = () => {
    if (draft === null) return
    if (clientErrors.length > 0) {
      setShowErrors(true)
      return
    }
    if (step === 1) {
      const body = toCollectServiceRequest(draft)
      if (body === null || inFlight.current) return
      inFlight.current = true
      // 위저드 2단계 '다음' = 서버 검증(토스트 없음). valid=false → issues 매핑, 성공 → 3단계(저장 아님)
      validate.mutate(body, {
        onSettled: () => {
          inFlight.current = false
        },
        onSuccess: (result) => {
          if (result.valid) {
            setShowErrors(false)
            setServerErrors([])
            setUnmapped([])
            setStep(2)
            return
          }
          const mapped = mapServerIssues(result.issues)
          setServerErrors(mapped.fieldErrors)
          setUnmapped(mapped.unmapped.length === 0 && mapped.fieldErrors.length === 0 ? ['서버 검증에 실패했습니다.'] : mapped.unmapped)
        },
        onError: (error) => setUnmapped([toUserErrorMessage(error, '수집 설정 검증에 실패했습니다.')]),
      })
      return
    }
    if (step === STEPS.length - 1) {
      handleSubmit()
      return
    }
    setShowErrors(false)
    setStep((current) => current + 1)
  }

  const handlePrev = () => {
    setShowErrors(false)
    // 편집은 1단계(서비스 변경)로 돌아가지 않는다
    setStep((current) => Math.max(mode === 'edit' ? 1 : 0, current - 1))
  }

  if (nodeId === '') return <Message text="노드 정보가 없습니다. 자원 탐색기에서 다시 진입해주세요." alert />
  if (mode === 'edit' && draft === null) {
    if (services.status.isError) return <Message text={services.status.errorMessage ?? '수집 서비스를 불러오지 못했습니다.'} alert />
    if (services.data !== undefined && editTarget === null) return <Message text="편집할 수집 서비스를 찾을 수 없습니다. 목록에서 다시 선택해주세요." alert />
    return <Message text="수집 서비스를 불러오는 중입니다." />
  }
  if (draft === null) return null

  const nextDisabled =
    isSaving || validate.isPending || (step === 0 && mode === 'create' && (discovered.data === undefined || discovered.data.length === 0))
  const submitLabel = mode === 'edit' ? '저장' : '생성'

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 gap-6 overflow-y-auto px-6">
        <div className="w-[224px] shrink-0 border-r border-gray-50 pt-1">
          <Stepper step={step} steps={STEPS} />
        </div>
        <div className="min-w-0 flex-1 pb-10">
          {step === 0 && (
            <div className="flex flex-col gap-4">
              <CollectServiceStepSelect
                draft={draft}
                discovered={discovered.data}
                status={discovered.status}
                readOnly={mode === 'edit'}
                onSelect={(service) => setDraft((prev) => (prev === null ? prev : draftFromDiscovered(prev, service)))}
                errors={errors}
              />
              <div className="flex w-[360px] flex-col gap-2.5">
                <span className="text-[13px] font-semibold text-gray-900">설명</span>
                <Textarea
                  value={draft.description}
                  onChange={(e) => patchDraft({ description: e.target.value })}
                  placeholder="설명을 입력해주세요."
                  customSize={{ width: '100%', height: 80 }}
                />
              </div>
            </div>
          )}
          {step === 1 && <CollectServiceStepSettings draft={draft} onPatch={patchDraft} portOptions={portOptions} errors={errors} unmapped={unmapped} />}
          {step === 2 && <CollectServiceStepSummary draft={draft} selected={selected} />}
        </div>
      </div>
      {submitError !== null && (
        <p role="alert" className="px-6 pb-2 text-xs font-medium text-red-500">
          {submitError}
        </p>
      )}
      <div className="flex items-center justify-between border-t border-gray-50 p-6">
        <Button color="secondary" size="large" onClick={exit} disabled={isSaving}>
          취소
        </Button>
        <div className="flex items-center gap-1.5">
          <Button color="tertiary" size="large" disabled={step === (mode === 'edit' ? 1 : 0) || isSaving} onClick={handlePrev}>
            이전
          </Button>
          <Button
            color="primary"
            size="large"
            onClick={handleNext}
            disabled={nextDisabled}
            isLoading={validate.isPending || (isSaving && step === STEPS.length - 1)}
          >
            {step === STEPS.length - 1 ? submitLabel : '다음'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Message({ text, alert = false }: { text: string; alert?: boolean }) {
  return (
    <div role={alert ? 'alert' : undefined} className="px-6 pb-6 text-[13px] font-medium text-gray-600">
      {text}
    </div>
  )
}
