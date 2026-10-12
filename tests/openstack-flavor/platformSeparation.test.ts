/**
 * 029-openstack-flavor — CMP·Openstack 경로 분리 및 feature 간 import 금지 회귀 (tasks T019·T043, FR-004, 002 SC-012).
 * menuTree 모듈은 svg를 import해 node 러너에서 로드할 수 없으므로 소스 텍스트에서 추출한다(028 선례).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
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

test('Openstack 메뉴 트리에 사양 리프가 있고 CMP 트리에는 /openstack 경로가 없다', () => {
  const openstackPaths = extractPaths('src/features/navigation/model/openstackMenuTree.ts')
  const cmpPaths = extractPaths('src/features/navigation/model/menuTree.ts')
  assert.ok(openstackPaths.includes('/openstack/compute/flavor'))
  assert.ok(openstackPaths.includes('/openstack/compute/virtual-server'), '028 리프 보존')
  for (const p of cmpPaths) assert.ok(!p.startsWith('/openstack'), p)
})

test('플랫폼 판정: 사양 목록·상세 경로는 openstack', () => {
  assert.equal(resolvePlatformId('/openstack/compute/flavor'), 'openstack')
  assert.equal(resolvePlatformId('/openstack/compute/flavor/00000000-0000-4000-8000-000000000001'), 'openstack')
  assert.equal(resolvePlatformId('/topology/virtual-server-group'), 'cmp')
})

test('사양 feature·페이지는 028·CMP 모듈을 import하지 않는다', () => {
  const files = [
    ...walk(join(root, 'src/features/openstack-flavor')),
    ...walk(join(root, 'src/pages/openstack')).filter((f) => /OpenstackFlavor.*\.tsx$/.test(f)),
  ]
  assert.ok(files.length >= 10)
  const forbidden = ['openstack-virtual-server', 'virtual-server-group', 'virtual-assets', 'resource-explorer']
  for (const file of files) {
    const src = readFileSync(file, 'utf8')
    for (const token of forbidden) assert.ok(!src.includes(`/${token}/`), `${file} imports ${token}`)
  }
})

test('라우터: 사양 경로는 Openstack 전용 맵에만 있고 상세 라우트는 폴백 앞에 선언되며 028 라우트가 보존된다', () => {
  const router = read('src/app/router.tsx')
  const osStart = router.indexOf('const openstackPageElements')
  const osEnd = router.indexOf('const openstackPageHandles')
  const cmpStart = router.indexOf('const pageElements')
  assert.ok(osStart > 0 && osEnd > osStart && cmpStart >= 0)
  assert.ok(router.slice(osStart, osEnd).includes("'/openstack/compute/flavor'"))
  assert.ok(!router.slice(cmpStart, osStart).includes("'/openstack/compute/flavor'"))
  const detail = router.indexOf("path: 'openstack/compute/flavor/:flavorId'")
  const fallback = router.indexOf("path: 'openstack/*'")
  assert.ok(detail > 0 && fallback > detail, '상세 라우트가 openstack/* 앞에 있어야 한다')
  assert.ok(router.includes("path: 'openstack/compute/virtual-server/:serverId'"), '028 상세 라우트 보존')
})
