import { useToast } from '@innogrid/ui'
import { useEffect } from 'react'
import { registerToastOpener } from './toastOpener'

/**
 * innogrid-ui `ToastProvider` 안에 1개만 두는 무표시 컴포넌트.
 * 모달·라우터보다 상위(app Providers)에 있어 모달 닫힘·페이지 이동 뒤에도 토스트가 유지된다.
 */
export default function ToastBridge() {
  const { open } = useToast()
  useEffect(() => {
    registerToastOpener(open)
    return () => registerToastOpener(null)
  }, [open])
  return null
}
