import type { OpenToastProps } from '@innogrid/ui'

/**
 * React 트리 밖(QueryClient MutationCache 콜백)에서 innogrid-ui 토스트를 열기 위한 연결점
 * (specs/025-common-mutation-toast contracts/mutation-toast-contract.md §2).
 *
 * `ToastBridge` 컴포넌트가 ToastProvider 안에서 `useToast().open`을 등록한다.
 * 등록 전(앱 초기화 중)에 도착한 알림은 표시할 곳이 없으므로 버린다 — 조용히 실패하지 않고 개발 모드에서만 경고한다.
 */
type ToastOpener = (props: OpenToastProps) => void

let opener: ToastOpener | null = null

export function registerToastOpener(next: ToastOpener | null): void {
  opener = next
}

export function showToast(props: OpenToastProps): void {
  if (opener === null) {
    if (import.meta.env.DEV) console.warn('[toast] ToastBridge가 마운트되기 전에 알림이 요청되어 표시하지 않았습니다.')
    return
  }
  opener(props)
}
