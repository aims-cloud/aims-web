import { useState } from 'react'
import { DateField, DropdownMenu, IconButton, Select, Switch, type DateValue } from '@innogrid/ui'
import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import type { MetricSeriesViewModel } from '../types/explorer'

interface MonitoringChartCardProps {
  series: MetricSeriesViewModel
}

/**
 * 모니터링 차트 카드 — 우상단 ⋮ 메뉴(DropdownMenu)로
 * "이 메트릭으로 알람 정책 생성"·"차트 확대 보기"를 연다(FR-022).
 * 항목 클릭은 메뉴 닫기 외 동작이 없다(FR-025 — 결과 화면 Figma 미정의).
 */
function MonitoringChartCard({ series }: MonitoringChartCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-gray-75 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-gray-900">{series.name}</p>
        <DropdownMenu
          menus={[{ label: '이 메트릭으로 알람 정책 생성' }, { label: '차트 확대 보기' }]}
        >
          <button
            type="button"
            aria-label={`${series.name} 메뉴`}
            className="cursor-pointer px-1 text-[16px] font-bold leading-none text-gray-500"
          >
            ⋮
          </button>
        </DropdownMenu>
      </div>
      <div className="h-[220px]">
        <LineChart<{ time: string; value: number }>
          data={series.points}
          categoryKey="time"
          valueKeys={['value']}
          valueConfig={{
            value: { name: series.name, color: CHART_COLORS.light[0], showSymbol: false },
          }}
          valueDomain={series.unit === '%' ? [0, 100] : undefined}
        />
      </div>
    </div>
  )
}

interface MonitoringTabProps {
  series: MetricSeriesViewModel[]
}

/**
 * 모니터링 탭 (Figma 10:45975) — 기간 필터는 표시만(연동 조건 미정의),
 * 자동 갱신 Switch는 조작 가능하되 갱신 동작 없음(FR-021 — 실시간 갱신 제외 범위).
 */
export default function MonitoringTab({ series }: MonitoringTabProps) {
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [rangeStart, setRangeStart] = useState<DateValue>(null)
  const [rangeEnd, setRangeEnd] = useState<DateValue>(null)

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Select
            label="기간"
            options={[]}
            value={null}
            onChange={() => {}}
            placeholder="선택해주세요."
            customSize={{ width: 180 }}
          />
          <DateField
            isRange
            type="datetime"
            startDate={rangeStart}
            endDate={rangeEnd}
            onChange={([nextStart, nextEnd]) => {
              setRangeStart(nextStart)
              setRangeEnd(nextEnd)
            }}
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium text-gray-600">자동 갱신</span>
            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
          </div>
          <IconButton icon="refresh" tooltip="새로고침" onClick={() => {}} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {series.map((entry) => (
          <MonitoringChartCard key={entry.name} series={entry} />
        ))}
      </div>
    </div>
  )
}
