# Data Model: Openstack 컴퓨트 > 이미지 UI

**Spec**: [spec.md](./spec.md) FR-050~053 | **Research**: R-07·R-08·R-09·R-10·R-13·R-14

## 1. 엔티티

### 1.1 OsImage (가상서버 이미지)

접두어 `OsImage`로 028 `OsServer*`·029 `OsFlavor*`·CMP 타입과 구분한다. 028 `OsServer.image`(문자열 필드)와 이름이 겹치지만 모듈이 다르고 import 관계가 없다.

| 필드 | 타입 | 제약 | Figma 라벨 | 표시 규칙 |
|---|---|---|---|---|
| `id` | `string` | `^00000000-0000-4000-8001-\d{12}$`, 유일 | ID | 원문 |
| `deploymentZone` | `string` | 비어 있지 않음 | 배포영역 | 원문 |
| `name` | `string` | 비어 있지 않음, 검색 대상, 1건 이상 60자 초과 | 가상서버 이미지명 | 원문, 잘림 시 `title` 툴팁 |
| `status` | `OsImageStatus` | `'Active' \| 'Queued' \| 'Saving' \| 'Deactivated'` | 상태 | `Badge color={statusBadgeColor(status)}` 원문 라벨 |
| `diskFormat` | `OsImageDiskFormat` | `'qcow2' \| 'raw' \| 'iso' \| 'vmdk'` | 디스크 포맷 | 원문(소문자) |
| `sizeMb` | `number` | 정수 ≥ 1 | 크기 | `formatSize`: 1024 배수 → `"N GB"`, 아니면 `"N MB"` |
| `visibility` | `OsImageVisibility` | `'public' \| 'private'` | 가시성 | `visibilityLabel`: "공용" / "비공용" |
| `isProtected` | `boolean` | – | 보호됨 | `yesNo`: "예" / "아니오" |

정렬 accessor: `sizeMb` 원시 숫자, `isProtected` → `1/0`, 나머지 문자열 원문(상태는 라벨 문자열 순). 목록·하단 상세·별도 상세는 이 하나의 레코드를 `id`로 조회한다(FR-051).

### 1.2 OsImageDetailTab (하단 영역 탭)

```ts
type OsImageDetailTabId = 'detail'
interface OsImageDetailTab { id: OsImageDetailTabId; label: '상세'; figmaNode: '611:19612' }
LIST_PANEL_TABS = [ { id: 'detail', label: '상세', figmaNode: '611:19612' } ]
```

행위 이력 탭은 정의하지 않는다(spec DIFF-005). 별도 상세 페이지는 탭 없이 카드만 둔다.

## 2. 상세 정보 항목 순서 (FR-030, KeyValueTable items)

좌→우, 위→아래 순 8개. `KeyValueTable`이 2개씩 한 행에 배치하므로 아래 순서로 넘긴다. 짝수라 `fullWidthLastRow` 불필요.

| # | 라벨 | 값 | 비고 |
|---|---|---|---|
| 1 | 배포영역 | `deploymentZone` | |
| 2 | ID | `id` | Figma "-"는 자리표시자(DIFF-003) |
| 3 | 가상서버 이미지명 | `name` (span + `title`) | R-10 |
| 4 | 상태 | `<ImageStatusBadge status />` | Figma 라벨 "상세"는 오기(DIFF-001). 목록 셀과 같은 컴포넌트 |
| 5 | 가시성 | `visibilityLabel(visibility)` | |
| 6 | 보호됨 | `yesNo(isProtected)` | Figma "공용"은 오기(DIFF-002) |
| 7 | 디스크 포맷 | `diskFormat` | |
| 8 | 크기 | `formatSize(sizeMb)` | |

하단 상세 탭과 상세 페이지 카드가 같은 빌더 `buildImageDetailItems(image)`를 사용한다(FR-032).

## 3. Fixture 분포 (FR-052)

| 요건 | 설계 |
|---|---|
| 3페이지 이상 | 이미지 **27건**(10/10/7) |
| 배포영역 2종 이상 | `Openstack-A팜` 15건, `Openstack-B팜` 12건 |
| 이미지명 검색 | 접두어 패턴 `OP-Rocky-`·`OP-Ubuntu-`·`OP-CentOS-`·`OP-Windows-`·`custom-`·`cirros-` 등. `"rocky"` 검색 시 ≥ 4건, `"ubuntu"` ≥ 4건, `"minimal"` ≥ 3건(서로 다른 접두어에 걸리게) |
| 긴 이름 | 60자 이상 1건 (예: `OP-Ubuntu-24.04-LTS-Server-Cloud-Minimal-With-Cloud-Init-And-Qemu-Guest-Agent-amd64`), 공백 포함 이름 1건 |
| 상태 4종 | Active 18 · Queued 3 · Saving 3 · Deactivated 3 (각 ≥ 1) |
| 디스크 포맷 | qcow2 18 · raw 4 · iso 3 · vmdk 2 |
| 크기 GB/MB 혼재 | 1024 배수(2048·4096·10240·20480·40960·81920) 다수, 비배수(12·512·700·1536·3500) ≥ 3건 |
| 가시성 2종 | public 20 · private 7 |
| 보호됨 | `isProtected: true` 6건 |
| ID | `00000000-0000-4000-8001-0000000000NN`(01~27) 결정적 UUID |
| 정의 순서 | 초기 표시 순서 = 배열 순서. 정렬 검증을 위해 상태·크기가 섞인 순서 |

Figma 예시 조합(`Openstack-A팜 / OP-Rocky-9.6-Minimal-10G / Active / qcow2 / 40 GB / 공용 / 아니오`, 326, 58)은 **그대로 넣지 않는다**. 접두어 `OP-Rocky-`는 명명 관행으로 사용하되 전 필드가 Figma 행과 같은 레코드는 두지 않는다.

## 4. 무결성 규칙 (테스트 대상)

- `id` 유일, 27건 이상, 형식 `^00000000-0000-4000-8001-\d{12}$`.
- `sizeMb` 정수 ≥ 1. `name`·`deploymentZone` 비어 있지 않음.
- `status` 4종 각 ≥ 1, `visibility` 2종 각 ≥ 1, `isProtected === true` ≥ 1, `diskFormat` distinct ≥ 3.
- `sizeMb % 1024 !== 0` ≥ 1건, `=== 0` ≥ 1건.
- `name.length > 60` ≥ 1건.
- 배포영역 distinct ≥ 2.
- Figma 행 전 필드 일치 레코드 0건.
- `getImage(id)`는 `listImages()`의 같은 객체 참조를 반환(C-3).

## 5. 화면 상태 모델 (목록 페이지)

| 상태 | 소유 | 초기값 | 변경 트리거 |
|---|---|---|---|
| `searchKeyword` | 페이지 | `''` | 검색 Enter / 새로고침(`''`) |
| `rowSelection` | 페이지(`useTableSelection`) | `{}` | 행 클릭 / 검색·새로고침(`{}`) / 선택 행이 필터 결과에서 사라짐(`{}`) |
| `sorting`·`pagination` | Table 컴포넌트 로컬 | 없음 / `{pageIndex:0,pageSize:10}` | 헤더 클릭 / 페이지 조작 / `pageResetKey`(pageIndex 0) / `refreshKey`(재마운트) |
| 활성 탭 | 비제어 `Tabs` 내부 | 상세(유일) | 없음 |

상세 페이지는 상태 없음 — `useParams().imageId`가 유일한 입력.

## 6. 화면 모델 (R-14)

```ts
interface OsImageScreenModel {
  image: OsImage                 // 목록 행과 동일 참조
  detailItems: KeyValueItem[]    // §2 순서 8개 — 하단 상세 탭·상세 카드 공용
}
selectImageScreenModel(repository, imageId): OsImageScreenModel | null   // 미존재 → null
```

| 소비자 | 입력 | 사용 필드 |
|---|---|---|
| 목록 표 | `repository.listImages()` + 포맷 함수 + `ImageStatusBadge` | `OsImage` 전 필드 |
| 하단 패널 | `selectImageScreenModel(repo, selectedId)` | 전부 |
| 상세 페이지 | `selectImageScreenModel(repo, params.imageId)` | 전부 |

포맷 함수(`formatSize`·`visibilityLabel`·`yesNo`·`statusBadgeColor`)는 `openstackImagePresentation.ts` 한 곳에 있고 `ImageStatusBadge`는 `components/ImageStatusBadge.tsx` 한 곳에 있다. 목록 셀과 `detailItems`가 같은 것을 호출한다 — FR-031(값·표기·Badge 동일)의 구현 근거.

## 7. 상세 경로 ID 계약 (R-13)

| 항목 | 값 |
|---|---|
| 경로 파라미터 | `:imageId` |
| 형식 | fixture `OsImage.id` 원문. 변환·인코딩 없음 |
| 조회 | `repository.getImage(imageId)` → 동일 참조 또는 `undefined` |
| 미존재 | `null` 모델 → `OpenstackImageUnavailable` |
| 직접 진입·새로고침 | 목록 상태 불필요. 같은 ID면 항상 같은 화면 |
