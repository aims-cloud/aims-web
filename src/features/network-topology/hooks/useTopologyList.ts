import { useState } from 'react'
import { TOPOLOGY_FIXTURES } from '../model/fixtures'
import type { TopologyCreateInput, TopologyView } from '../types/topology'

/** 'YYYY-MM-DD HH:mm:ss' — fixture·Figma 표기와 동일한 형식. */
function formatCreatedAt(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const timePart = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  return `${datePart} ${timePart}`
}

/**
 * 토폴로지 목록의 세션 한정 상태 (specs/004-network-topology/research.md D-3.2).
 * 서버가 없으므로 useState로만 관리한다 — 생성 결과는 현재 세션에만 반영되고
 * 브라우저 새로고침 시 fixture 초기값으로 복원된다(FR-019).
 */
export function useTopologyList() {
  const [topologies, setTopologies] = useState<TopologyView[]>(TOPOLOGY_FIXTURES)

  const addTopology = (input: TopologyCreateInput) => {
    const next: TopologyView = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      backgroundFileName: input.backgroundFile.name,
      description: input.description.trim() === '' ? null : input.description.trim(),
      createdAt: formatCreatedAt(new Date()),
      // 신규 토폴로지는 요소 구성이 빈 상태다(FR-019).
      nodes: [],
      links: [],
    }
    setTopologies((prev) => [...prev, next])
  }

  // 재조회할 서버가 없으므로 현재 세션 목록을 재적용한다(FR-009).
  // 세션 중 생성한 행은 유지된다 — 초기화는 브라우저 리로드로만 발생한다.
  const refresh = () => {
    setTopologies((prev) => [...prev])
  }

  return { topologies, addTopology, refresh }
}
