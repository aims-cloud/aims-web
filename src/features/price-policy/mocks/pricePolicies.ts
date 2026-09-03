import type { CatalogPrice, PricePolicy, ResourcePrice } from '../types/pricePolicy'

/**
 * 초기 가격 정책 fixture (specs/014 — 결정적 값, 난수 금지).
 * - 12건: 기본 페이지 크기 10을 넘겨 클라이언트 페이지네이션을 확인한다(FR-004).
 * - 900원 vs 1,000원 케이스로 숫자 정렬을 검증한다(SC-003).
 * - 적용일은 YYYY-MM-DD(research R-1d), 생성 일시는 YYYY-MM-DD HH:mm:ss.
 * - 일부 정책은 가격 행이 없어 목록·상세에서 "-"로 표시된다(FR-002).
 */

function resourcePrices(vcore: number, memory: number, disk: number): ResourcePrice[] {
  return [
    { resourceType: 'vcore', displayName: 'Vcore', unit: '1 Core', hourlyPrice: vcore },
    { resourceType: 'memory', displayName: '메모리', unit: '1 GB', hourlyPrice: memory },
    { resourceType: 'disk', displayName: '디스크', unit: '1 GB', hourlyPrice: disk },
  ]
}

function catalogPrices(rocky: number, centos: number, redhat: number): CatalogPrice[] {
  return [
    { catalogId: 'rocky-catalog-01', catalogName: 'Rocky catalog 01', hourlyPrice: rocky },
    { catalogId: 'centos-7-9-default', catalogName: 'CentOS_7.9(기본OS)', hourlyPrice: centos },
    { catalogId: 'redhat8-64bit', catalogName: 'RedHat8(64bit)', hourlyPrice: redhat },
  ]
}

export const INITIAL_PRICE_POLICIES: PricePolicy[] = [
  {
    id: 'price-policy-001',
    name: '2025년 표준 가격 정책',
    effectiveDate: '2025-10-20',
    creator: '관리자',
    createdAt: '2025-10-20 16:52:37',
    resourcePrices: resourcePrices(1000, 120, 8),
    catalogPrices: catalogPrices(55, 0, 120),
  },
  {
    id: 'price-policy-002',
    name: 'GPU 프로모션 가격 정책',
    effectiveDate: '2025-09-01',
    creator: '관리자',
    createdAt: '2025-08-28 09:12:05',
    resourcePrices: resourcePrices(900, 110, 7),
    catalogPrices: catalogPrices(50, 0, 110),
  },
  {
    id: 'price-policy-003',
    name: 'gpu 특별 할인 정책',
    effectiveDate: '2025-08-11',
    creator: 'superadmin',
    createdAt: '2025-08-10 18:40:11',
    resourcePrices: resourcePrices(880, 100, 6),
    catalogPrices: catalogPrices(45, 0, 100),
  },
  {
    id: 'price-policy-004',
    name: '개발 환경 가격 정책',
    effectiveDate: '2025-07-01',
    creator: '관리자',
    createdAt: '2025-06-30 10:05:44',
    resourcePrices: resourcePrices(500, 60, 4),
    catalogPrices: catalogPrices(30, 0, 60),
  },
  {
    id: 'price-policy-005',
    name: '스테이징 가격 정책',
    effectiveDate: '2025-06-15',
    creator: 'superadmin',
    createdAt: '2025-06-14 14:22:19',
    resourcePrices: resourcePrices(700, 80, 5),
    catalogPrices: catalogPrices(40, 0, 80),
  },
  {
    // 레거시 정책 — 디스크·카탈로그 일부 가격 행이 없어 "-" 표시를 확인한다(FR-002).
    id: 'price-policy-006',
    name: '레거시 이관 정책',
    effectiveDate: '2025-05-02',
    creator: '관리자',
    createdAt: '2025-05-01 08:00:00',
    resourcePrices: [
      { resourceType: 'vcore', displayName: 'Vcore', unit: '1 Core', hourlyPrice: 1200 },
      { resourceType: 'memory', displayName: '메모리', unit: '1 GB', hourlyPrice: 150 },
    ],
    catalogPrices: [
      { catalogId: 'rocky-catalog-01', catalogName: 'Rocky catalog 01', hourlyPrice: 60 },
    ],
  },
  {
    id: 'price-policy-007',
    name: '2024년 표준 가격 정책',
    effectiveDate: '2024-12-01',
    creator: '관리자',
    createdAt: '2024-11-29 17:30:02',
    resourcePrices: resourcePrices(950, 115, 8),
    catalogPrices: catalogPrices(52, 0, 115),
  },
  {
    id: 'price-policy-008',
    name: 'AI 학습 클러스터 정책',
    effectiveDate: '2025-04-10',
    creator: 'superadmin',
    createdAt: '2025-04-09 11:11:11',
    resourcePrices: resourcePrices(2400, 300, 12),
    catalogPrices: catalogPrices(80, 10, 150),
  },
  {
    id: 'price-policy-009',
    name: '백업 전용 가격 정책',
    effectiveDate: '2025-03-01',
    creator: '관리자',
    createdAt: '2025-02-28 13:45:59',
    resourcePrices: resourcePrices(300, 40, 10),
    catalogPrices: catalogPrices(20, 0, 40),
  },
  {
    id: 'price-policy-010',
    name: '테스트베드 무상 정책',
    effectiveDate: '2025-02-14',
    creator: 'superadmin',
    createdAt: '2025-02-13 09:00:30',
    resourcePrices: resourcePrices(0, 0, 0),
    catalogPrices: catalogPrices(0, 0, 0),
  },
  {
    id: 'price-policy-011',
    name: '재해복구(DR) 가격 정책',
    effectiveDate: '2025-01-20',
    creator: '관리자',
    createdAt: '2025-01-19 20:18:47',
    resourcePrices: resourcePrices(1100, 130, 9),
    catalogPrices: catalogPrices(58, 0, 125),
  },
  {
    id: 'price-policy-012',
    name: '공공기관 표준 정책',
    effectiveDate: '2024-11-01',
    creator: '관리자',
    createdAt: '2024-10-31 15:02:26',
    resourcePrices: resourcePrices(1050, 125, 8),
    catalogPrices: catalogPrices(56, 0, 122),
  },
]
