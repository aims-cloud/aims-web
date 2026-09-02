import type { LogEntry, LogResult } from '../types/log'

/**
 * 로그 fixture 26건 (FR-020 — 타입 지정 mock, 네트워크 없음).
 * 표본 텍스트는 Figma(10:37545·10:40760) 원문을 재사용한다.
 * 전체 건수·페이지 수는 항상 이 배열 길이에서 계산한다(하드코딩 금지 — Clarifications).
 */

interface LogSeed {
  date: string // 'YYYY-MM-DD'
  time: string // 'HH:mm:ss'
  minutesToComplete: number | null // null = 진행중(완료 일시 없음)
  user: [string, string] // [displayName, id]
  screen: string | null
  action: string
  content: string
  result: LogResult
  description: string | null
}

const SEEDS: LogSeed[] = [
  { date: '2026-03-18', time: '09:12:03', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-03-17', time: '18:44:21', minutesToComplete: 1, user: ['관리자', 'superadmin'], screen: '네트워크 구역', action: '생성', content: '네트워크 구역 생성', result: 'success', description: 'zone-a 생성' },
  { date: '2026-03-16', time: '12:35:40', minutesToComplete: null, user: ['홍길동', 'gildong_hong'], screen: '서브넷', action: '수정', content: '서브넷 수정', result: 'inProgress', description: null },
  { date: '2026-03-15', time: '07:02:55', minutesToComplete: 2, user: ['김철수', 'cheolsu_kim'], screen: 'IP주소', action: '삭제', content: 'IP 주소 삭제', result: 'failure', description: '대상이 이미 삭제됨' },
  { date: '2026-03-14', time: '22:18:34', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그아웃', result: 'success', description: null },
  { date: '2026-03-13', time: '11:30:00', minutesToComplete: 0, user: ['이서연', 'seoyeon_lee'], screen: '알람', action: '생성', content: '알람 정책 생성', result: 'success', description: null },
  { date: '2026-03-12', time: '12:43:40', minutesToComplete: 3, user: ['관리자', 'superadmin'], screen: '토폴로지 관리', action: '업로드', content: 'Topology Import', result: 'success', description: 'topology-v2.json' },
  { date: '2026-03-11', time: '15:21:09', minutesToComplete: null, user: ['박민준', 'minjun_park'], screen: 'GPU 대시보드', action: '조회', content: 'Dashboard Export', result: 'inProgress', description: null },
  { date: '2026-03-10', time: '04:59:47', minutesToComplete: 1, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'failure', description: '비밀번호 5회 오류' },
  { date: '2026-03-09', time: '20:10:12', minutesToComplete: 0, user: ['홍길동', 'gildong_hong'], screen: '자원 탐색기', action: '조회', content: '노드 상세 조회', result: 'success', description: null },
  { date: '2026-03-08', time: '13:33:26', minutesToComplete: 0, user: ['김철수', 'cheolsu_kim'], screen: '알람', action: '삭제', content: '알람 정책 삭제', result: 'success', description: null },
  { date: '2026-03-07', time: '06:47:58', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-03-06', time: '10:05:31', minutesToComplete: 2, user: ['이서연', 'seoyeon_lee'], screen: '서브넷', action: '생성', content: '서브넷 생성', result: 'success', description: 'subnet-dev-01' },
  { date: '2026-03-05', time: '17:52:14', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-03-04', time: '08:26:49', minutesToComplete: 1, user: ['박민준', 'minjun_park'], screen: 'IP주소', action: '생성', content: 'IP 주소 예약', result: 'failure', description: '중복 IP' },
  { date: '2026-03-03', time: '14:11:07', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: '네트워크 구역', action: '수정', content: '구역 설명 수정', result: 'success', description: null },
  { date: '2026-03-02', time: '19:38:55', minutesToComplete: 0, user: ['홍길동', 'gildong_hong'], screen: null, action: '사용자', content: '로그아웃', result: 'success', description: null },
  { date: '2026-03-01', time: '09:00:20', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: '알람', action: '수정', content: '알람 정책 수정', result: 'success', description: null },
  { date: '2026-02-27', time: '16:24:43', minutesToComplete: 0, user: ['김철수', 'cheolsu_kim'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-02-26', time: '21:57:16', minutesToComplete: 4, user: ['이서연', 'seoyeon_lee'], screen: '토폴로지 관리', action: '삭제', content: '토폴로지 삭제', result: 'success', description: null },
  { date: '2026-02-25', time: '11:33:00', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-02-24', time: '05:41:38', minutesToComplete: 0, user: ['박민준', 'minjun_park'], screen: '자원 탐색기', action: '조회', content: 'GPU 상세 조회', result: 'success', description: null },
  { date: '2026-02-23', time: '12:08:52', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-02-22', time: '18:15:27', minutesToComplete: 1, user: ['홍길동', 'gildong_hong'], screen: '서브넷', action: '삭제', content: '서브넷 삭제', result: 'success', description: 'subnet-tmp 정리' },
  { date: '2026-02-21', time: '07:59:04', minutesToComplete: 0, user: ['관리자', 'superadmin'], screen: null, action: '사용자', content: '로그인', result: 'success', description: null },
  { date: '2026-02-20', time: '13:46:19', minutesToComplete: 0, user: ['김철수', 'cheolsu_kim'], screen: 'GPU 대시보드', action: '조회', content: '임계값 설정 조회', result: 'success', description: null },
]

/** '2026-03-18' + '09:12:03' → '2026. 03. 18 09:12:03' (프로젝트 표기 규칙) */
function toDisplayDateTime(date: string, time: string): string {
  const [year, month, day] = date.split('-')
  return `${year}. ${month}. ${day} ${time}`
}

/** minutesToComplete만큼 뒤 시각의 표시 문자열 (fixture 단순화 — 분 단위 가산, 시 경계 무시 없음) */
function toCompletedText(seed: LogSeed): string | null {
  if (seed.minutesToComplete === null) return null
  const [hh, mm, ss] = seed.time.split(':').map(Number)
  const total = hh * 60 + mm + seed.minutesToComplete
  const nextHh = String(Math.floor(total / 60) % 24).padStart(2, '0')
  const nextMm = String(total % 60).padStart(2, '0')
  return toDisplayDateTime(seed.date, `${nextHh}:${nextMm}:${String(ss).padStart(2, '0')}`)
}

export const LOG_FIXTURES: LogEntry[] = SEEDS.map((seed, index) => ({
  id: `log-${String(index + 1).padStart(2, '0')}`,
  createdAtText: toDisplayDateTime(seed.date, seed.time),
  createdDate: seed.date,
  completedAtText: toCompletedText(seed),
  userId: seed.user[1],
  userDisplayName: seed.user[0],
  screen: seed.screen,
  accessIp: '192.168.130.251',
  action: seed.action,
  content: seed.content,
  result: seed.result,
  description: seed.description,
}))
