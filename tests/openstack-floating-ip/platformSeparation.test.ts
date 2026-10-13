/**
 * 032-openstack-floating-ip — CMP·Openstack 경로 분리, feature 간 import 금지, 가짜 할당 성공 금지 (tasks T020·T047, FR-004, C-6, D-16, SC-005).
 * menuTree 모듈은 svg를 import해 node 러너에서 로드할 수 없으므로 소스 텍스트에서 추출한다(028~031 선례).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePlatformId } from '../../src/features/navigation/model/platform.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = (file: string) => readFileSync(join(root, file), 'utf8')

function extractPaths(file: string): string[] {
  const withoutComments = read(file).replace(/^\s*\/\/.*$/gm, '')
  return [...withoutComments.matchAll(/path:\s*'([^']+)'/g)].map((m) => m[1])
}

function walk(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p))
    else out.push(p)
  }
  return out
}

function featureFiles(): string[] {
  const pagesDir = join(root, 'src/pages/openstack')
  return [
    ...walk(join(root, 'src/features/openstack-floating-ip')),
    ...(existsSync(pagesDir) ? walk(pagesDir).filter((f) => /OpenstackFloatingIp.*\.tsx$/.test(f)) : []),
  ]
}

test('Openstack 메뉴 트리에 유동 IP 리프가 있고 CMP 트리에는 /openstack 경로가 없다', () => {
  const openstackPaths = extractPaths('src/features/navigation/model/openstackMenuTree.ts')
  const cmpPaths = extractPaths('src/features/navigation/model/menuTree.ts')
  assert.ok(openstackPaths.includes('/openstack/network/floating-ips'))
  assert.ok(openstackPaths.includes('/openstack/network/security-groups'), '031 리프 보존')
  assert.ok(openstackPaths.includes('/openstack/compute/image'), '030 리프 보존')
  assert.ok(openstackPaths.includes('/openstack/compute/flavor'), '029 리프 보존')
  assert.ok(openstackPaths.includes('/openstack/compute/virtual-server'), '028 리프 보존')
  for (const p of cmpPaths) assert.ok(!p.startsWith('/openstack'), p)
})

test('플랫폼 판정: 유동 IP 목록·상세 경로는 openstack', () => {
  assert.equal(resolvePlatformId('/openstack/network/floating-ips'), 'openstack')
  assert.equal(resolvePlatformId('/openstack/network/floating-ips/00000000-0000-4000-8003-000000000001'), 'openstack')
  assert.equal(resolvePlatformId('/network/zone'), 'cmp')
})

test('유동 IP feature·페이지는 028~031·CMP 모듈·shared HistoryTable을 import하지 않는다', () => {
  const files = featureFiles()
  assert.ok(files.length >= 10)
  const forbidden = [
    'openstack-virtual-server',
    'openstack-flavor',
    'openstack-image',
    'openstack-security-group',
    'virtual-server-group',
    'virtual-assets',
    'resource-explorer',
    'shared/components/HistoryTable',
  ]
  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    for (const token of forbidden) assert.ok(!src.includes(`${token}/`) && !src.includes(`${token}'`), `${file} imports ${token}`)
  }
})

test('(d) 가짜 IP 할당·해제 성공 없음: 모달·드롭다운·토스트·mutation·요청·성공 문구 0건', () => {
  const forbidden = [
    'Toast',
    'AlertDialog',
    'Modal',
    'DropdownMenu',
    'useMutation',
    'fetch(',
    'axios',
    '할당되었습니다',
    '해제되었습니다',
    '연결되었습니다',
    '성공적으로',
    '적용되었습니다',
  ]
  for (const file of featureFiles()) {
    if (/mocks[\\/]/.test(file)) continue // fixture의 이력 result 값('성공')은 데이터이며 문구가 아니다
    const src = readFileSync(file, 'utf8')
    for (const token of forbidden) assert.ok(!src.includes(token), `${file} contains ${token}`)
  }
})

test('라우터: 유동 IP 경로는 Openstack 전용 맵에만 있고 상세 라우트는 폴백 앞이며 028~031 라우트가 보존된다', () => {
  const router = read('src/app/router.tsx')
  const osStart = router.indexOf('const openstackPageElements')
  const osEnd = router.indexOf('const openstackPageHandles')
  const cmpStart = router.indexOf('const pageElements')
  assert.ok(osStart > 0 && osEnd > osStart && cmpStart >= 0)
  assert.ok(router.slice(osStart, osEnd).includes("'/openstack/network/floating-ips'"))
  assert.ok(!router.slice(cmpStart, osStart).includes("'/openstack/network/floating-ips'"))
  const detail = router.indexOf("path: 'openstack/network/floating-ips/:floatingIpId'")
  const fallback = router.indexOf("path: 'openstack/*'")
  assert.ok(detail > 0 && fallback > detail, '상세 라우트가 openstack/* 앞에 있어야 한다')
  assert.ok(router.includes("path: 'openstack/compute/virtual-server/:serverId'"), '028 상세 라우트 보존')
  assert.ok(router.includes("path: 'openstack/compute/flavor/:flavorId'"), '029 상세 라우트 보존')
  assert.ok(router.includes("path: 'openstack/compute/image/:imageId'"), '030 상세 라우트 보존')
  assert.ok(router.includes("path: 'openstack/network/security-groups/:securityGroupId'"), '031 상세 라우트 보존')
})
