# Data Model: 물리 자산 UI (020-physical-assets)

**Date**: 2026-09-04 | **Source**: spec.md Key Entities + research.md

## 1. 하위 구조 타입

```ts
export interface PhysicalAssetClassification {
  major: string      // 대분류 — Select(최소 fixture 옵션: 서버·네트워크 등)
  middle: string     // 중분류
  minor: string      // 소분류
  detail: string     // 세분류
}

export interface PhysicalAssetLocation {
  dataCenter: string   // 데이터센터
  rackLocation: string // 랙위치 (placeholder 예시 DCOJ-2F-Z1-01-02)
  mountPoint: string   // 마운트 포인트 (예시 F-36U)
  unitSize: number     // 단위 크기 — min 0, unit 'U'
}

export interface PhysicalAssetBusinessInfo {
  system: string
  businessName: string  // 업무명
  hostName: string
  serverName: string
}

export interface PhysicalAssetEquipmentInfo {
  dependency: string    // 의존성
  manufacturer: string  // 제조사
  modelName: string
  equipmentType: string // 유형
  serialNumber: string  // 시리얼넘버
  power: number         // 전력량 — min 0
  installedAt: string | null // 설치일 'YYYY-MM-DD' — 유효 날짜만 저장(FR-016)
}

export interface PhysicalAssetResourceInfo {
  modelName: string
  clockGhz: string      // 클럭(GHz) — Select(스펙 명시 — R-1c 충돌 기록)
  sockets: number       // min 0
  cores: number         // min 0
  totalCores: number    // min 0 — 자동 계산 금지(Clarifications 17)
  memoryGb: string      // 메모리(GB) — Select
}

export interface PhysicalAssetOsInfo {
  osVersion: string
  installedAt: string | null
}

export interface PhysicalAssetIp {
  ipType: string     // IP 유형 — Input(Figma placeholder '입력해주세요')
  ipAddress: string  // 쌍 완전성 검증 대상(FR-015)
}

export interface PhysicalAssetRemark {
  item: string  // 항목
  value: string // 값 — 완전 빈 행은 저장 제외(FR-015)
}

export interface PhysicalAssetStatusInfo {
  status: string
  remaining: string        // 잔존
  operationStartedAt: string | null // 가동일
}
```

## 2. PhysicalAsset

```ts
export interface PhysicalAsset {
  id: string                 // 'asset-1' … 결정적 카운터
  name: string               // 자산명(명칭)
  parentId: string | null    // 상위자산 — null이면 top-level(테이블 최상위 행)
  systemType: string         // 목록 '시스템 유형' 컬럼(예: 정보계시스템)
  classification: PhysicalAssetClassification
  location: PhysicalAssetLocation
  business: PhysicalAssetBusinessInfo
  equipment: PhysicalAssetEquipmentInfo
  resource: PhysicalAssetResourceInfo
  os: PhysicalAssetOsInfo
  ips: PhysicalAssetIp[]
  status: PhysicalAssetStatusInfo
  remarks: PhysicalAssetRemark[]
}
```

- 목록 11컬럼 매핑: 자산명 name · 시리얼 넘버 equipment.serialNumber · 대/중/소/세 classification.* · 장비위치 location.dataCenter · 랙 위치 location.rackLocation · 마운트 포인트 location.mountPoint · 단위 크기 `${location.unitSize}U` · 시스템 유형 systemType.
- top-level 목록과 children 관계 분리: `topLevelAssets = assets.filter(a => a.parentId === null)`, `childrenById: Map<string, PhysicalAsset[]>` — 파생 selector(physicalAssetFilters).

## 3. PhysicalAssetDraft (모달 폼 상태 — 단일 useState)

```ts
export interface IpDraftRow extends PhysicalAssetIp { clientId: string }   // 'ip-1' … 카운터
export interface RemarkDraftRow extends PhysicalAssetRemark { clientId: string }

export interface PhysicalAssetDraft {
  name: string
  parentId: string | null
  classification: PhysicalAssetClassification
  location: PhysicalAssetLocation
  business: PhysicalAssetBusinessInfo
  equipment: PhysicalAssetEquipmentInfo
  resource: PhysicalAssetResourceInfo
  os: PhysicalAssetOsInfo
  ips: IpDraftRow[]        // 기본 1행(빈 행)
  status: PhysicalAssetStatusInfo
  remarks: RemarkDraftRow[] // 기본 1행
}
```

- 날짜는 DateField DateValue(Date | null) ↔ 'YYYY-MM-DD' 문자열 변환을 mapper가 담당.
- systemType은 목록 표시용 파생(fixture 유지) — 폼에는 없음(Figma 폼에 해당 필드 없음, 편집 시 기존 값 유지).

## 4. 검증 (physicalAssetValidation.ts — 순수 함수, FR-016)

- `isIpRowInvalid(row)`: 한쪽만 입력(trim) 시 true — 해당 행 variant 'err'.
- `hasFormatErrors(draft)`: IP 쌍 위반 존재 여부만 — 저장 버튼 비활성 조건(숫자는 NumberField min 0 보정, 날짜는 DateField가 유효값만 반환하므로 형식 오류는 IP 쌍뿐). required 검증 없음(FR-013).
- `descendantIds(assets, id): Set<string>`: BFS로 하위 전체 — 상위자산 후보 제외(자기+하위, FR-014)·순환 방지.
- `hasChildren(assets, id)`: 삭제 차단 판단(FR-010).

## 5. Mapper (physicalAssetFormMapper.ts)

- `emptyDraft(): PhysicalAssetDraft` — 빈 폼(IP·비고 각 1행, 숫자 0, 날짜 null).
- `draftFromAsset(asset)`: 편집 초기값(IP·비고에 clientId 부여 — 카운터).
- `assetFromDraft(draft, base?)`: 저장 변환 — **완전 빈 IP·비고 행 제거**(FR-015), 편집 시 base의 id·systemType 유지, 생성 시 systemType 기본값(fixture 규칙).

## 6. Repository (contracts/physical-asset-repository.md 상세)

```ts
export interface PhysicalAssetRepository {
  list(): PhysicalAsset[]
  create(draft: PhysicalAssetDraft): PhysicalAsset
  update(id: string, draft: PhysicalAssetDraft): PhysicalAsset | undefined
  remove(id: string): void
  subscribe(listener: () => void): () => void
}
```

## 7. Fixture 데이터 규칙

- top-level 6~8건 + 하위 자산: 최소 2개 top이 하위 2~3건 보유(확장 검증), 하위 없는 top 다수(화살표 미표시 검증).
- 값은 행별 상이(Figma 동일 값 더미 대체): 자산명 Alpha/Bravo/Delta/… 시리얼 GGC-xxx 변형, 분류·위치 조합 다양화. 하위 전용 자산명(예: Bravo-node-2) 1건 — 하위 검색 → 부모 포함 검증용.
- 대분류·클럭(GHz)·메모리(GB) Select 옵션 최소 fixture(대분류: 서버·네트워크·스토리지 / 클럭: '2.0'·'2.4'·'3.0' / 메모리: '32'·'64'·'128').
- id·clientId는 모듈 카운터(Math.random·현재 시각 금지). 편집·삭제 검증용으로 자식 있는 자산과 없는 자산 모두 포함.
