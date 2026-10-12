# Data Model: Openstack 컴퓨트 > 사양 UI

**Spec**: [spec.md](./spec.md) FR-060~063 | **Research**: R-04·R-08·R-09

## 1. 엔티티

### 1.1 OsFlavor (사양)

접두어 `Os`는 028과 같은 규칙(CMP 타입과 구분). 028의 `OsServer.flavorId/flavorName`과 이름이 겹치지만 모듈이 다르고 import 관계가 없다.

| 필드 | 타입 | 제약 | Figma 라벨 | 표시 규칙 |
|---|---|---|---|---|
| `id` | `string` | UUID 형식, 유일 | ID | 원문 |
| `deploymentZone` | `string` | 비어 있지 않음 | 배포영역 | 원문 |
| `name` | `string` | 비어 있지 않음, 검색 대상 | 사양명 | 원문 |
| `vcpus` | `number` | 정수 ≥ 1 | vCores | 숫자 |
| `memoryMb` | `number` | 정수 ≥ 1 | Memory | `formatMemory`: 1024 배수 → `"N GB"`, 아니면 `"N MB"` |
| `rootDiskGb` | `number` | 정수 ≥ 0 | 디스크 총계 | `"N GB"` |
| `ephemeralDiskGb` | `number` | 정수 ≥ 0 | Ephemeral 디스크 | `"N GB"` |
| `swapDiskGb` | `number` | 정수 ≥ 0 | Swap 디스크 | `"N GB"` |
| `rxTxFactor` | `number` | > 0, 소수 허용 | RX/TX 요인 | 숫자 원문(예 `1`, `1.5`) |
| `isPublic` | `boolean` | – | 공용 | `"예"` / `"아니오"` |

정렬 accessor는 원시 값(`memoryMb`·`rootDiskGb` 등 숫자, `isPublic`은 `1/0`)이고 셀만 포맷한다. 목록·하단 상세·별도 상세는 이 하나의 레코드를 `id`로 조회한다(FR-061).

### 1.2 OsFlavorHistory (행위 이력 행 — 타입만)

| 필드 | 타입 | 비고 |
|---|---|---|
| `id` | `string` | |
| `flavorId` | `string` | `OsFlavor.id` 참조 |
| `user` | `string` | 사용자 |
| `clientIp` | `string` | 접속 IP |
| `operation` | `string` | 작업 |
| `content` | `string` | 내용 |
| `result` | `string` | 결과 — 값 집합은 API 연동 시 확정(028은 `'성공'\|'실패'\|'진행 중'`이었으나 여기서는 데이터가 없어 유니온을 만들지 않음) |
| `description` | `string \| null` | 설명 |
| `createdAt` | `string` | 생성 일시 |
| `completedAt` | `string \| null` | 완료 일시 |

**fixture 값 없음.** `listHistories(flavorId)`는 항상 빈 배열(동일 참조 상수)을 반환한다(R-04, FR-041).

### 1.3 OsFlavorDetailTab (하단 영역 탭)

```ts
type OsFlavorDetailTabId = 'detail' | 'history'
interface OsFlavorDetailTab { id: OsFlavorDetailTabId; label: '상세' | '행위 이력'; definition: 'defined' | 'headerOnly'; figmaNode: string }
LIST_PANEL_TABS = [ {detail, '상세', defined, '609:11586'}, {history, '행위 이력', headerOnly, '609:12655'} ]
```

별도 상세 페이지는 상세 정보가 카드로 올라가므로 탭은 `history` 하나만 표시한다(Figma 609:14313).

## 2. 상세 정보 항목 순서 (FR-030, KeyValueTable items)

좌→우, 위→아래 순으로 10개. `KeyValueTable`은 2개씩 한 행에 배치하므로 아래 순서로 넘긴다.

| # | 라벨 | 값 |
|---|---|---|
| 1 | 배포영역 | `deploymentZone` |
| 2 | ID | `id` |
| 3 | 사양명 | `name` |
| 4 | vCores | `vcpus` |
| 5 | Memory | `formatMemory(memoryMb)` |
| 6 | 디스크 총계 | `gb(rootDiskGb)` |
| 7 | Ephemeral 디스크 | `gb(ephemeralDiskGb)` |
| 8 | Swap 디스크 | `gb(swapDiskGb)` |
| 9 | RX/TX 요인 | `rxTxFactor` |
| 10 | 공용 | `yesNo(isPublic)` |

`fullWidthLastRow` 불필요(짝수). 하단 상세 탭과 상세 페이지 카드가 같은 빌더 함수를 사용한다(FR-032).

## 3. Fixture 분포 (FR-062)

| 요건 | 설계 |
|---|---|
| 3페이지 이상 | 사양 **26건**(10/10/6) |
| 배포영역 2종 이상 | `Openstack-A팜` 14건, `Openstack-B팜` 12건 |
| 사양명 검색 | 접두어 패턴 `m1.`(tiny·small·medium·large·xlarge), `c2.`, `r2.`, `g1.`, `custom-` 등 — `"m1"` 검색 시 5건, `"large"` 검색 시 4건 이상(서로 다른 접두어에 걸리게) |
| vCores 정렬 | 1·2·4·8·16·32·64 분포, 동률 포함 |
| Memory GB/MB 혼재 | 512 MB·1024(1 GB)·2048·4096·8192·16384·32768·65536, 그리고 1536(1.5 GB가 아닌 **"1536 MB"**로 표시되는 값) 1건 |
| 디스크 0 GB | ephemeral 0인 사양 다수, swap 0인 사양 다수, rootDisk 0인 사양 1건(볼륨 부팅 전용 flavor 관행) |
| RX/TX 요인 | 대부분 1, 일부 1.5·2 |
| 공용 "아니오" | `isPublic: false` 5건 |
| ID | `00000000-0000-4000-8000-0000000000NN` 형식 결정적 UUID(028 패턴) |
| 정의 순서 | 초기 표시 순서가 곧 fixture 배열 순서. 정렬 검증을 위해 vCores 오름차순이 아닌 섞인 순서 |

Figma 예시 수치(4/12 GB/40 GB, 2/4 MB/10 GB, 326, 58)는 넣지 않는다. 우연히 같은 값(예 vCores 4)은 허용하되 "Figma 행 복사"가 아니어야 한다.

## 4. 무결성 규칙 (테스트 대상)

- `id` 유일, 26건 이상.
- 모든 숫자 필드 정수(rxTxFactor 제외)·음수 없음.
- `memoryMb % 1024 !== 0`인 레코드 ≥ 1, `=== 0`인 레코드 ≥ 1.
- `ephemeralDiskGb === 0`·`swapDiskGb === 0`·`isPublic === false` 각각 ≥ 1.
- 배포영역 distinct ≥ 2.
- `listHistories(anyId).length === 0`이며 호출마다 같은 참조.
- `getFlavor(id)`는 `listFlavors()`의 같은 객체 참조를 반환(Table pageIndex 리셋 방지 선례).

## 5. 화면 상태 모델 (목록 페이지)

| 상태 | 소유 | 초기값 | 변경 트리거 |
|---|---|---|---|
| `searchKeyword` | 페이지 | `''` | 검색 Enter / 새로고침(`''`) |
| `rowSelection` | 페이지(`useTableSelection`) | `{}` | 행 클릭 / 검색·새로고침(`{}`) / 선택 행이 필터 결과에서 사라짐(`{}`) |
| `sorting`·`pagination` | Table 컴포넌트 로컬 | 없음 / `{pageIndex:0,pageSize:10}` | 헤더 클릭 / 페이지 조작 / `pageResetKey`(pageIndex 0) / `refreshKey`(재마운트) |
| 활성 탭 | 비제어 `Tabs` 내부 | 상세 | 탭 클릭. 선택 변경 시 유지, 패널 언마운트 시 소멸 |
| 행위 이력 탭 로컬(검색어·정렬·페이지) | 탭 컴포넌트(`key={flavorId}`) | 초기 | 탭 검색/새로고침, 선택 변경 시 재마운트로 초기화 |

상세 페이지는 상태 없음 — `useParams().flavorId`가 유일한 입력.

## 6. 화면 모델 (R-14)

```ts
interface OsFlavorScreenModel {
  flavor: OsFlavor                      // 목록 행과 동일 참조
  detailItems: KeyValueItem[]           // §2 순서 10개 — 하단 상세 탭·상세 카드 공용
  histories: readonly OsFlavorHistory[] // 이 단계 항상 []
}
selectFlavorScreenModel(repository, flavorId): OsFlavorScreenModel | null   // 미존재 → null
```

| 소비자 | 입력 | 사용 필드 |
|---|---|---|
| 목록 표 | `repository.listFlavors()` + 포맷 함수 | `OsFlavor` 전 필드 |
| 하단 패널 | `selectFlavorScreenModel(repo, selectedId)` | 전부 |
| 상세 페이지 | `selectFlavorScreenModel(repo, params.flavorId)` | 전부 |

포맷 함수(`formatMemory`·`gb`·`yesNo`)는 `openstackFlavorPresentation.ts` 한 곳에 있고 목록 셀과 `detailItems`가 같은 함수를 호출한다. 이것이 FR-031(값·표기 동일)의 구현 근거다.

## 7. 상세 경로 ID 계약 (R-13)

| 항목 | 값 |
|---|---|
| 경로 파라미터 | `:flavorId` |
| 형식 | fixture `OsFlavor.id` 원문(결정적 UUID). 변환·인코딩 없음 |
| 조회 | `repository.getFlavor(flavorId)` → 동일 참조 또는 `undefined` |
| 미존재 | `null` 모델 → `OpenstackFlavorUnavailable` |
| 직접 진입·새로고침 | 목록 상태 불필요. 같은 ID면 항상 같은 화면 |
