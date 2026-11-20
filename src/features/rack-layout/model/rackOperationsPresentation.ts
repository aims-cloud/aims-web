import type { BadgeProps } from '@innogrid/ui'
import type { HealthLevel, UnavailableReason } from '../types/rackOperations'

/**
 * 장비 상태 표시 규칙 단일 관리 (specs/019 FR-055·065, data-model §23).
 *
 * RACK-LAYOUT-API-UI-DIFF-037
 * - 화면 요구: 정상/경고/장애/미수집 4단계.
 * - API 계약: Redfish `health` 는 자유 문자열(실측 "OK" 1건). 표준 enum 은 OK|Warning|Critical 이나
 *   이 서버가 표준값을 그대로 전달하는지 미확인.
 * - 결정: 표준 3값만 매핑하고 그 외·null 은 `unknown`(미수집) + 원문 병기. 대소문자 정규화·부분 일치 없음.
 *   정상으로 간주하지 않는다. `powerState` 는 판정에 쓰지 않는다.
 */
export const HEALTH_BY_REDFISH: Readonly<Record<string, HealthLevel>> = {
  OK: 'normal',
  Warning: 'warning',
  Critical: 'critical',
}

export function healthFromRedfish(raw: string | null): HealthLevel {
  if (raw === null) return 'unknown'
  return HEALTH_BY_REDFISH[raw] ?? 'unknown'
}

/** 텍스트 라벨 — 색만으로 상태를 전달하지 않는다(FR-065). */
export const HEALTH_LABELS: Record<HealthLevel, string> = {
  normal: '정상',
  warning: '경고',
  critical: '장애',
  unknown: '미수집',
}

/** 설치 Badge color 7종 중 사용 — normal 은 파랑(innogrid 검증 제약). */
export const HEALTH_BADGE_COLORS: Record<HealthLevel, BadgeProps['color']> = {
  normal: 'normal',
  warning: 'warning',
  critical: 'error',
  unknown: 'neutral',
}

/** 값 없음 사유 문구 (contract §2.4, ui-contract §12.4). */
export const UNAVAILABLE_REASON_LABELS: Record<UnavailableReason, string> = {
  'bmc-not-linked': 'BMC 미연동 장비',
  'fetch-failed': '조회 실패',
  'contract-error': '응답 형식 오류',
  'not-linked': '대상 연결 정보 미제공(서버 미지원)',
  'not-provided': '서버 미제공',
}

export const HEALTH_ORDER: readonly HealthLevel[] = ['critical', 'warning', 'normal', 'unknown']
