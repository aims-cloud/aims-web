import type { OptionItem } from '../types/alarm'

/**
 * Figma 라벨 상수만 둔다. 대상·메트릭·수신자·역할·배포영역 같은 값 목록은 API에서 조회한다
 * (specs/010-alarm-management research R-21 — 실 경로에 하드코딩 데이터 없음).
 */

export const LEVEL_FILTER_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'critical', label: '심각' },
  { value: 'warning', label: '주의' },
  { value: 'info', label: '정보' },
]

/**
 * ALARM-API-UI-DIFF-003 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 기간 Select(160px) + 날짜 범위 캘린더 — Figma에 프리셋 옵션 목록 미정의(Phase 1은 월 prefix fixture)
 * Swagger: getHistories from/to 한 쌍, 미지정 시 오늘 00시~현재
 * 처리: 프리셋을 오늘/최근 7일/최근 30일/직접 선택으로 정의하고 선택 시 캘린더 값을 채워 from/to 한 쌍만 전송
 * 제한: from/to 포맷·종료일 포함은 실측 전(alarmMapper.serializeRange)
 */
export type PeriodPreset = 'today' | 'last7' | 'last30' | 'custom'
export const PERIOD_PRESET_OPTIONS: { value: PeriodPreset; label: string }[] = [
  { value: 'today', label: '오늘' },
  { value: 'last7', label: '최근 7일' },
  { value: 'last30', label: '최근 30일' },
  { value: 'custom', label: '직접 선택' },
]

/** 검색대상 Select — API 미지원으로 '전체' 고정·비활성(DIFF-004, AlarmHistoryPanel·AlarmPolicyToolbar 참조) */
export const HISTORY_SEARCH_COLUMN_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'resourceName', label: '대상 자원' },
  { value: 'policyName', label: '정책명' },
]
export const POLICY_SEARCH_COLUMN_OPTIONS: OptionItem[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '정책명' },
  { value: 'creator', label: '생성자' },
]

/** 대상 자원 유형 라벨 (Figma 24:74640). API 전송 값은 DIFF-019 확인 전 — 라벨을 값으로 쓰지 않는다. */
export const RESOURCE_TYPE_OPTIONS: OptionItem[] = [
  { value: 'node', label: '노드' },
  { value: 'vm', label: '가상머신' },
  { value: 'gpu', label: 'GPU' },
]

/** 임계값 옵션 (Figma 24:74178) — 자유 입력은 추가하지 않는다 */
export const THRESHOLD_OPTIONS: OptionItem[] = ['60', '70', '80', '90'].map((v) => ({ value: v, label: v }))

/** 연산자 4종 (Figma) — API enum GT/GTE/LT/LTE 로 매핑(EQ 는 Figma 에 없어 노출하지 않음, DIFF-021) */
export const OPERATOR_OPTIONS: OptionItem[] = [
  { value: '초과', label: '초과' },
  { value: '이상', label: '이상' },
  { value: '미만', label: '미만' },
  { value: '이하', label: '이하' },
]

/** 미리보기 기간 — trend API interval enum 중 Figma 2옵션에 대응(DIFF-022, WizardStepCondition 참조) */
export const PREVIEW_INTERVAL_OPTIONS: OptionItem[] = [
  { value: 'LAST_10M', label: '최근 10분' },
  { value: 'LAST_1H', label: '최근 1시간' },
]
