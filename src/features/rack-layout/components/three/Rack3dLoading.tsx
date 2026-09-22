import { Loading } from '@innogrid/ui'
import { useProgress } from '@react-three/drei'

interface Rack3dLoadingProps {
  /** 청크 로딩 단계(자산 진행률 없음) */
  chunk?: boolean
}

/** 3D 로딩 표시 (US9-12). 청크 단계는 innogrid Loading 만, 자산 단계는 drei useProgress 퍼센트 병기. */
export default function Rack3dLoading({ chunk = false }: Rack3dLoadingProps) {
  return (
    <div className="flex h-full min-h-[320px] items-center justify-center rounded-md border border-gray-75 bg-gray-10" aria-busy>
      {chunk ? <Loading size="large" label="3D 보기를 준비하는 중입니다." /> : <AssetProgress />}
    </div>
  )
}

function AssetProgress() {
  const { progress } = useProgress()
  return <Loading size="large" label={`3D 자산을 불러오는 중입니다. ${Math.round(progress)}%`} />
}
