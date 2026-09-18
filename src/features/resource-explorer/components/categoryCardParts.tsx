import type { ReactNode } from 'react'
import { Skeleton } from '@innogrid/ui'

/**
 * 카테고리 카드 표현 헬퍼 (RESOURCE-EXPLORER-UI-DESIGN-020~025).
 *
 * **공통 로딩 규칙**(ui-design-decisions Phase 6): 카드 틀·제목·아이콘은 즉시 렌더하고 값 자리만 `Skeleton`으로 둔다.
 *   `CpuOverview`·`FileSystemDetail`의 `value(text, pending)`와 같은 규격(width 80 / height 39)이라 화면 간 로딩 표현이 어긋나지 않는다.
 *   화면 전체를 하나의 로딩으로 덮지 않는다 — 위젯마다 독립적으로 로딩·성공·실패한다(plan R3).
 *
 * **로딩 ≠ 미수집**: `Skeleton`(로딩 중) · `-`(미수집 `null`) · `0`(값 0)은 서로 다른 표기다(FR-066·SC-011).
 *   로딩이 끝나기 전에 `-`를 먼저 보여주지 않는다.
 *
 * 컴포넌트와 같은 파일에 두지 않는 이유는 react-refresh 규칙(파일당 export 종류 일치) 때문이다.
 */
export const cardValue = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text)

export const cardIcon = (src: string) => <img src={src} alt="" className="size-5" />
