import type { ReportTargetNode } from '../types/report'

/**
 * 대상 자원 트리 fixture — Figma 10:97196 표본(Openstack-GPU/Openstack-B팜(cm-nfs·cm-web)/
 * Openstack_LB/vcenter-43/vcenter-90)에 leaf를 보강했다(specs/012 T003).
 */
export const REPORT_TARGETS: ReportTargetNode[] = [
  {
    id: 'openstack-gpu',
    name: 'Openstack-GPU',
    children: [
      { id: 'gpu-node-01', name: 'gpu-node-01' },
      { id: 'gpu-node-02', name: 'gpu-node-02' },
    ],
  },
  {
    id: 'openstack-b-farm',
    name: 'Openstack-B팜',
    children: [
      { id: 'cm-nfs', name: 'cm-nfs' },
      { id: 'cm-web', name: 'cm-web' },
    ],
  },
  {
    id: 'openstack-lb',
    name: 'Openstack_LB',
    children: [
      { id: 'lb-master', name: 'lb-master' },
      { id: 'lb-worker', name: 'lb-worker' },
    ],
  },
  {
    id: 'vcenter-43',
    name: 'vcenter-43',
    children: [
      { id: 'esxi-43-01', name: '192.168.180.81' },
      { id: 'esxi-43-02', name: '192.168.180.82' },
    ],
  },
  {
    id: 'vcenter-90',
    name: 'vcenter-90',
    children: [{ id: 'esxi-90-01', name: '192.168.190.11' }],
  },
]

/** leaf id 집합 — 대상 선택은 leaf만 저장한다(Tree onChangeChecked 결과 필터링용) */
export function collectLeafIds(nodes: ReportTargetNode[] = REPORT_TARGETS): Set<string> {
  const ids = new Set<string>()
  const walk = (list: ReportTargetNode[]) => {
    for (const node of list) {
      if (node.children && node.children.length > 0) {
        walk(node.children)
      } else {
        ids.add(node.id)
      }
    }
  }
  walk(nodes)
  return ids
}

/** leaf id → 표시 이름 (미등록 id는 id 그대로 — 방어) */
export function targetNameById(id: string): string {
  let found: string | null = null
  const walk = (list: ReportTargetNode[]) => {
    for (const node of list) {
      if (node.id === id) {
        found = node.name
        return
      }
      if (node.children) walk(node.children)
      if (found !== null) return
    }
  }
  walk(REPORT_TARGETS)
  return found ?? id
}
