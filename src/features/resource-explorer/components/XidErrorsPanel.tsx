import { Accordion } from '@innogrid/ui'
import type { PanelScope, XidErrorEntryViewModel, XidSummaryViewModel } from '../types/explorer'
import PanelSection from './PanelSection'
import SidePanel from './SidePanel'

/** 요약 표(총 발생 건수·최근 발생 — Figma 10:82936 상단) */
function SummaryRow({ totalCount, lastOccurredText }: { totalCount: number; lastOccurredText: string }) {
  return (
    <div className="flex w-full border-y border-gray-100">
      <div className="flex h-[42px] w-[120px] shrink-0 items-center bg-gray-10 px-3.5 text-[13px] font-semibold text-gray-900">
        총 발생 건수
      </div>
      <div className="flex h-[42px] min-w-0 flex-1 items-center px-3.5 text-[13px] font-medium text-gray-600">
        {totalCount}
      </div>
      <div className="flex h-[42px] w-[120px] shrink-0 items-center border-l border-gray-50 bg-gray-10 px-3.5 text-[13px] font-semibold text-gray-900">
        최근 발생
      </div>
      <div className="flex h-[42px] min-w-0 flex-1 items-center px-3.5 text-[13px] font-medium text-gray-600">
        {lastOccurredText}
      </div>
    </div>
  )
}

/** Accordion 펼침 본문 — 발생 컨텍스트 + 오류 내용(해석 2변형) + 링크 (FR-017) */
function EntryBody({ entry }: { entry: XidErrorEntryViewModel }) {
  const { interpretation } = entry
  return (
    <div className="flex flex-col gap-5 px-4 pb-5 pt-1">
      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-semibold text-gray-900">발생 컨텍스트</span>
        <div className="flex gap-3">
          <div className="flex min-w-0 flex-1 flex-col justify-between rounded-md border border-gray-75 p-3.5">
            <span className="text-[13px] font-medium text-gray-600">재발 빈도 (24시간)</span>
            <span className="pt-4 text-right text-[20px] font-bold text-gray-900">{entry.recurrence24hText}</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between rounded-md border border-gray-75 p-3.5">
            <span className="text-[13px] font-medium text-gray-600">워크로드</span>
            <div className="flex items-center justify-end gap-3 pt-4">
              <span className="text-[13px] font-medium text-gray-300">
                Util <span className="text-[16px] font-bold text-gray-900">{entry.workloadUtilPercent}%</span>
              </span>
              <span className="h-4 w-px bg-gray-50" />
              <span className="text-[13px] font-medium text-gray-300">
                VRAM <span className="text-[16px] font-bold text-gray-900">{entry.workloadVramPercent}%</span>
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-semibold text-gray-900">오류 내용</span>
        {interpretation.kind === 'candidates' ? (
          <>
            <div className="rounded bg-gray-25 px-3.5 py-2.5 text-[13px] font-medium text-gray-600">
              {interpretation.noticeText}
            </div>
            <div className="flex flex-col gap-3">
              {interpretation.candidates.map((candidate) => (
                <div key={candidate.title} className="flex flex-col gap-2.5 rounded-md border border-gray-75 p-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold text-gray-900">{candidate.title}</span>
                    <span className="text-[12px] font-medium text-gray-300">{candidate.subtitle}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.causeTags.map((tag) => (
                      <span
                        key={tag}
                        className="flex h-[22px] items-center rounded-[20px] bg-red-500/10 px-2.5 text-[12px] font-medium text-red-500"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-4 rounded-md border border-gray-75 p-4">
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-gray-300">발생 이유</span>
                <p className="text-[13px] font-medium text-gray-900">{interpretation.reason}</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-gray-300">즉시 조치</span>
                <p className="text-[13px] font-medium text-gray-900">{interpretation.immediateAction}</p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-gray-300">원인 조사</span>
                <p className="text-[13px] font-medium text-gray-900">{interpretation.investigation}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-gray-900">정밀 진단 안내</span>
              <div className="rounded bg-gray-25 px-3.5 py-2.5 text-[13px] font-medium text-gray-600">
                {interpretation.precisionGuide}
              </div>
            </div>
          </>
        )}
      </div>
      {/* 목적지 Figma 미정의 — 링크 시각만, 이동 없음(FR-017) */}
      <span className="text-[13px] font-medium text-status-positive">XID Errors 자세히 보기</span>
    </div>
  )
}

interface XidErrorsPanelProps {
  scope: PanelScope
  summary: XidSummaryViewModel
  onClose: () => void
}

/**
 * XID Errors 사이드패널 (Figma 10:82936 후보 다중·10:83559 단일 해석).
 * 목록은 innogrid-ui Accordion(single) — label에 XID 코드·GPU·상대 시각 노드(research R-04).
 * instance 스코프면 해당 GPU 이력만(spec Clarifications).
 */
export default function XidErrorsPanel({ scope, summary, onClose }: XidErrorsPanelProps) {
  const entries =
    scope.type === 'instance' ? summary.entries.filter((entry) => entry.gpuId === scope.gpuId) : summary.entries

  return (
    <SidePanel title="XID Errors" onClose={onClose}>
      <SummaryRow totalCount={summary.totalCount} lastOccurredText={summary.lastOccurredText} />
      <PanelSection title="XID Error 상세">
        {entries.length === 0 ? (
          <p className="text-[13px] font-medium text-gray-300">발생한 XID Error가 없습니다.</p>
        ) : (
          <Accordion
            components={entries.map((entry) => ({
              label: (
                <span className="flex w-full items-center gap-2.5 pr-2">
                  <span className="text-[13px] font-semibold text-gray-900">{entry.xidCode}</span>
                  <span className="h-3 w-px bg-gray-50" />
                  <span className="text-[13px] font-medium text-gray-600">{entry.gpuLabel}</span>
                  <span className="ml-auto text-[13px] font-medium text-gray-300">{entry.occurredText}</span>
                </span>
              ),
              component: <EntryBody entry={entry} />,
            }))}
          />
        )}
      </PanelSection>
    </SidePanel>
  )
}
