/**
 * 028-openstack-virtual-server — CMP·Openstack 경로 분리 회귀 (tasks T016·T048, FR-004, 002 SC-012).
 * menuTree 모듈은 svg를 import해 node 러너에서 로드할 수 없으므로 소스 텍스트에서 path 리터럴을 추출한다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolvePlatformId } from '../../src/features/navigation/model/platform.ts'

function extractPaths(file: string): string[] {
  const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
  const withoutComments = source.replace(/^\s*\/\/.*$/gm, '')
  return [...withoutComments.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1])
}

const cmpPaths = extractPaths('src/features/navigation/model/menuTree.ts')
const openstackPaths = extractPaths('src/features/navigation/model/openstackMenuTree.ts')

test('CMP 메뉴 트리에는 /openstack 경로가 없다', () => {
  assert.ok(cmpPaths.length > 0)
  for (const p of cmpPaths) assert.ok(!p.startsWith('/openstack'), p)
  assert.ok(cmpPaths.includes('/topology/virtual-server-group'), 'CMP 가상서버 그룹 경로 보존')
})

test('Openstack 메뉴 트리의 모든 경로는 /openstack 접두어를 가지며 가상서버 리프를 포함한다', () => {
  assert.ok(openstackPaths.length > 0)
  for (const p of openstackPaths) assert.ok(p === '/openstack' || p.startsWith('/openstack/'), p)
  assert.ok(openstackPaths.includes('/openstack/compute/virtual-server'))
})

test('플랫폼 판정: Openstack 가상서버·상세 경로는 openstack, CMP 가상서버 그룹은 cmp', () => {
  assert.equal(resolvePlatformId('/openstack/compute/virtual-server'), 'openstack')
  assert.equal(resolvePlatformId('/openstack/compute/virtual-server/3f1c2a40-7b1e-4d2a-9c01-000000000001'), 'openstack')
  assert.equal(resolvePlatformId('/topology/virtual-server-group'), 'cmp')
  assert.equal(resolvePlatformId('/topology/virtual-server-group/1'), 'cmp')
})

test('라우터는 Openstack 리프에 CMP pageElements를 연결하지 않는다(소스 텍스트 검사)', () => {
  const router = readFileSync(new URL('../../src/app/router.tsx', import.meta.url), 'utf8')
  const start = router.indexOf('const openstackLeafRoutes')
  assert.ok(start >= 0)
  const block = router.slice(start, router.indexOf('export const router'))
  assert.ok(!/[^k]pageElements\[/.test(block), 'openstackLeafRoutes가 CMP pageElements를 조회함')
})
