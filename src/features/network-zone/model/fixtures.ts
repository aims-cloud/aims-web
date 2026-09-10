import type { NetworkZoneViewModel } from '../types/networkZone'

/**
 * NETWORK-ZONE-API-UI-DIFF-012: 005 Phase 2부터 네트워크 구역 페이지는 이 fixture를 참조하지 않는다(실서버 조회).
 * 006 Phase 1(pages/network/SubnetPage.tsx·SubnetDetailPage.tsx)이 구역 필터 옵션으로 소비 중이라 유지하며 006 Phase 2에서 제거한다.
 * API 오류 시 fallback 용도로 import하지 않는다.
 *
 * 화면 표시용 mock fixture (specs/005-network-zone/data-model.md).
 * 런타임에 변경되지 않는다 — 생성·편집·삭제 확정은 UI 흐름까지만 구현한다(FR-018).
 * 가짜 네트워크 지연이나 요청을 만들지 않는다(FR-026).
 * 서브넷 fixture는 features/subnet/model/fixtures.ts가 소유한다(006 이관).
 *
 * 12건: 페이지 크기 10 초과(페이징 검증), 설명 null 2건("-" 표시 검증),
 * "격리"는 설명에만·"edge"는 이름에만 존재(컬럼 한정 검색 검증).
 */
export const NETWORK_ZONE_FIXTURES: NetworkZoneViewModel[] = [
  {
    id: 'zone-01',
    name: 'prod-service',
    description: '운영 서비스 구역',
    creator: 'admin',
    updater: 'admin',
    createdAt: '2025-10-20 16:52:37',
    updatedAt: '2026-01-12 09:14:02',
  },
  {
    id: 'zone-02',
    name: 'prod-db',
    description: '운영 DB 격리 구역',
    creator: 'admin',
    updater: 'yhoh',
    createdAt: '2025-10-21 10:03:11',
    updatedAt: '2025-12-02 18:40:55',
  },
  {
    id: 'zone-03',
    name: 'stage-service',
    description: null,
    creator: 'yhoh',
    updater: 'yhoh',
    createdAt: '2025-11-01 09:00:00',
    updatedAt: '2025-11-01 09:00:00',
  },
  {
    id: 'zone-04',
    name: 'stage-db',
    description: '스테이징 DB 격리 구역',
    creator: 'yhoh',
    updater: 'admin',
    createdAt: '2025-11-03 14:22:48',
    updatedAt: '2026-02-19 11:05:31',
  },
  {
    id: 'zone-05',
    name: 'dev-common',
    description: '개발 공용 구역',
    creator: 'jhkim',
    updater: 'jhkim',
    createdAt: '2025-11-10 08:45:19',
    updatedAt: '2025-11-28 16:31:07',
  },
  {
    id: 'zone-06',
    name: 'dev-gpu',
    description: 'GPU 개발 검증 구역',
    creator: 'jhkim',
    updater: 'admin',
    createdAt: '2025-11-18 13:37:26',
    updatedAt: '2026-03-04 10:12:44',
  },
  {
    id: 'zone-07',
    name: 'edge-gateway',
    description: '외부 연동 게이트웨이 구역',
    creator: 'admin',
    updater: 'sjpark',
    createdAt: '2025-12-01 11:11:11',
    updatedAt: '2026-01-30 15:26:03',
  },
  {
    id: 'zone-08',
    name: 'edge-cdn',
    description: null,
    creator: 'sjpark',
    updater: 'sjpark',
    createdAt: '2025-12-05 17:58:33',
    updatedAt: '2025-12-05 17:58:33',
  },
  {
    id: 'zone-09',
    name: 'mgmt-monitoring',
    description: '관제·모니터링 전용 구역',
    creator: 'admin',
    updater: 'admin',
    createdAt: '2026-01-07 09:30:02',
    updatedAt: '2026-04-01 08:59:47',
  },
  {
    id: 'zone-10',
    name: 'mgmt-backup',
    description: '백업 트래픽 격리 구역',
    creator: 'sjpark',
    updater: 'jhkim',
    createdAt: '2026-01-15 20:05:56',
    updatedAt: '2026-02-11 12:47:20',
  },
  {
    id: 'zone-11',
    name: 'sandbox-poc',
    description: 'PoC 임시 검증 구역',
    creator: 'yhoh',
    updater: 'yhoh',
    createdAt: '2026-02-02 10:40:15',
    updatedAt: '2026-02-03 09:21:38',
  },
  {
    id: 'zone-12',
    name: 'sandbox-training',
    description: '교육용 실습 구역',
    creator: 'jhkim',
    updater: 'sjpark',
    createdAt: '2026-02-20 15:15:15',
    updatedAt: '2026-05-08 14:02:09',
  },
]
