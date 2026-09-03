import type { CatalogItem, ResourcePriceItem } from '../types/pricePolicy'

/**
 * 자원·카탈로그 항목 배열 (FR-024 — Figma 10:106006 표기 그대로).
 * 이번 단계에서는 이 고정 목록만 사용하며 추가·삭제 UI가 없다.
 * 향후 API 연동 시 이 파일만 API 응답으로 교체한다.
 */

export const RESOURCE_PRICE_ITEMS: ResourcePriceItem[] = [
  { resourceType: 'vcore', displayName: 'Vcore', unit: '1 Core' },
  { resourceType: 'memory', displayName: '메모리', unit: '1 GB' },
  { resourceType: 'disk', displayName: '디스크', unit: '1 GB' },
]

export const CATALOG_ITEMS: CatalogItem[] = [
  { catalogId: 'rocky-catalog-01', catalogName: 'Rocky catalog 01' },
  { catalogId: 'centos-7-9-default', catalogName: 'CentOS_7.9(기본OS)' },
  { catalogId: 'redhat8-64bit', catalogName: 'RedHat8(64bit)' },
]
