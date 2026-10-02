# Data Model: Openstack 컴퓨트 > 가상서버 UI

**Date**: 2026-10-02 | **Spec**: [spec.md](./spec.md) §Key Entities | **Research**: R-05·R-06

타입은 `src/features/openstack-virtual-server/types/openstackServer.ts`에 정의한다. 접두어 `Os`로 CMP `VirtualServer`·`Vm*`와 구분한다(FR-004). 모든 필드는 fixture에서 채워지며 서버 응답 DTO는 이 단계에 없다.

## 1. 열거 타입

| 타입 | 값 | 근거 |
|---|---|---|
| `OsServerStatus` | `'Active' \| 'Shutoff'` | Figma 목록 Badge 원문(FR-012). 다른 Nova 상태는 API 단계에서 추가 |
| `OsPowerState` | `'Running' \| 'Shutdown'` | Figma 전원 상태 Badge 원문 |
| `OsVolumeStatus` | `'In Use' \| 'Available'` | Figma `In Use`. `Available`은 0건 서버와 구분되는 fixture 다양성용 [제안] |
| `OsAlarmLevel` | `'Critical' \| 'Warning' \| 'Info'` | 컬럼 "알람 레벨" [제안] |
| `OsHistoryResult` | `'성공' \| '실패' \| '진행 중'` | 컬럼 "결과" [제안] |
| `OsDetailTabId` | `'detail' \| 'volume' \| 'partition' \| 'log' \| 'actionLog' \| 'alarm' \| 'tag' \| 'history' \| 'console'` | Figma 탭 9개 순서 |
| `OsDetailTabDefinition` | `'defined' \| 'headerOnly' \| 'noticeOnly'` | 인벤토리의 화면 정의 여부 |

## 2. 엔티티

### OsServer (가상서버)

| 필드 | 타입 | 목록 컬럼 | 상세 항목 | 비고 |
|---|---|---|---|---|
| `id` | `string` (UUID 고정 문자열) | – | ID | 선택·라우트·하위 fixture 조회 키 |
| `deploymentZone` | `string` | 배포영역 | 배포영역 | |
| `name` | `string` | 가상서버명 | 가상 서버명 | 검색 대상 |
| `alias` | `string \| null` | 별칭 | 별칭 | null → "-". 검색 대상 |
| `ipAddress` | `string` | IP주소 | IP 주소 | 검색 대상 |
| `status` | `OsServerStatus` | 상태(Badge) | 상태 | |
| `powerState` | `OsPowerState` | 전원 상태(Badge) | 전원 상태 | |
| `locked` | `boolean` | 잠금 | 잠금 | "예"/"아니오" |
| `imageId` | `string` | – | 이미지 ID | |
| `imageName` | `string` | 이미지명 | 이미지명 | |
| `flavorId` | `string` | – | 사양 ID | |
| `flavorName` | `string` | 사양 | 사양 | |
| `availabilityZone` | `string` | 가용 구역 | 가용 구역 | |
| `createdAt` | `string` (`YYYY-MM-DD HH:mm:ss`) | 생성 일시 | 생성 일시 | 정렬은 문자열 비교로 충분(고정 형식) |
| `updatedAt` | `string` | – | 수정 일시 | |
| `openstackProjectId` | `string \| null` | – | 오픈스택 프로젝트 ID | |
| `openstackProjectName` | `string \| null` | – | 오픈스택 프로젝트명 | |
| `physicalServer` | `string` | – | 물리 서버 | |
| `vcore` | `number` | – | vCore | 표시 "16" |
| `memoryGb` | `number` | – | Memory | 표시 "32 GB" |
| `diskGb` | `number` | – | Disk | 표시 "100 GB" |
| `keypairName` | `string \| null` | – | 키페어명 | |
| `securityGroups` | `string[]` | – | 보안그룹 | 쉼표 결합, 빈 배열 → "-" |
| `volumeIds` | `string[]` | – | 연결된 볼륨 | 링크 스타일 텍스트, 클릭 없음. 볼륨 fixture `id`와 일치 |
| `description` | `string \| null` | – | 설명(전체 폭) | |
| `tags` | `string[]` | – | 태그(전체 폭) | 쉼표 결합, 빈 배열 → "-". 태그 탭 fixture 이름과 일치 |

목록 12번째 컬럼 "모니터링 상세보기"는 데이터 필드가 없고 셀에 비활성 버튼만 렌더한다.

### OsServerVolume (볼륨 탭)

| 필드 | 타입 | 컬럼 |
|---|---|---|
| `id` | `string` | – (서버 `volumeIds` 참조 대상) |
| `serverId` | `string` | – |
| `projectName` | `string` | 프로젝트명 |
| `name` | `string` | 볼륨명 (검색 대상) |
| `description` | `string \| null` | 설명 |
| `sizeGb` | `number` | 크기 ("100 GB") |
| `status` | `OsVolumeStatus` | 상태(Badge) |
| `availabilityZone` | `string` | 가용 구역 |
| `bootable` | `boolean` | 부팅 가능 ("예"/"아니오") |

### OsServerPartition (파티션 탭)

| 필드 | 타입 | 컬럼 |
|---|---|---|
| `id` | `string` | – |
| `serverId` | `string` | – |
| `mountPoint` | `string` | 마운트 포인트 (검색 대상) |
| `device` | `string` | 디바이스 |
| `fileSystem` | `string` | 파일시스템 |
| `totalGb` | `number` | 전체 |
| `usedGb` | `number` | 사용량 |
| `availableGb` | `number` | 사용가능 |
| `usagePercent` | `number` | 사용률 ("63%") — fixture에서 `used/total` 반올림과 일치해야 함(무결성 검사) |

### OsServerActionLog (액션 로그 탭)

| 필드 | 타입 | 컬럼 |
|---|---|---|
| `id` | `string` | – |
| `serverId` | `string` | – |
| `requestId` | `string` | 요청 ID (검색 대상) |
| `action` | `string` | 액션 |
| `startedAt` | `string` | 시작 일시 |

### OsServerAlarmPolicy (알람 탭)

| 필드 | 타입 | 컬럼 |
|---|---|---|
| `id` | `string` | – (체크박스 row id) |
| `serverId` | `string` | – |
| `policyName` | `string` | 정책명 (검색 대상) |
| `role` | `string` | 역할 |
| `deploymentZone` | `string` | 배포영역 |
| `targetResourceType` | `string` | 대상 자원 유형 |
| `criterion` | `string` | 기준 |
| `level` | `OsAlarmLevel` | 알람 레벨 |
| `notify` | `boolean` | 알림 발송 ("예"/"아니오") |
| `createdBy` | `string` | 생성자 |
| `createdAt` | `string` | 생성 일시 |

### OsServerTag (가상서버 태그 탭)

| 필드 | 타입 | 컬럼 |
|---|---|---|
| `id` | `string` | – |
| `serverId` | `string` | – |
| `name` | `string` | 태그 이름 (검색 대상) |
| `description` | `string \| null` | 설명 |

### OsServerHistory (행위 이력 탭)

| 필드 | 타입 | 컬럼 |
|---|---|---|
| `id` | `string` | – |
| `serverId` | `string` | – |
| `user` | `string` | 사용자 (검색 대상) |
| `clientIp` | `string` | 접속 IP |
| `operation` | `string` | 작업 |
| `content` | `string` | 내용 |
| `result` | `OsHistoryResult` | 결과 |
| `description` | `string \| null` | 설명 |
| `createdAt` | `string` | 생성 일시 |
| `completedAt` | `string \| null` | 완료 일시 |

마지막 컬럼 "상세보기"는 데이터 필드 없음, 비활성 버튼.

## 3. 탭 정의 모델 (`model/detailTabs.ts`)

```text
OsDetailTab = { id: OsDetailTabId; label: string; definition: OsDetailTabDefinition; figmaNode: string | null }
```

| 순서 | id | label | definition | Figma |
|---|---|---|---|---|
| 0 | detail | 상세 | defined | 608:181339 |
| 1 | volume | 볼륨 | defined | 608:182667 |
| 2 | partition | 파티션 | headerOnly | 608:185518 |
| 3 | log | 로그 | noticeOnly | – |
| 4 | actionLog | 액션 로그 | headerOnly | 608:186793 |
| 5 | alarm | 알람 | headerOnly | 608:189601 |
| 6 | tag | 가상서버 태그 | headerOnly | 608:190850 |
| 7 | history | 행위 이력 | headerOnly | 608:192088 |
| 8 | console | 콘솔 | defined | 608:194566 |

`LIST_PANEL_TABS` = 9개 전체, `DETAIL_PAGE_TABS` = `detail` 제외 8개(기본 활성 `volume`). 두 배열은 같은 원본에서 파생한다(테스트 `detailTabs.test.ts`).

## 4. 관계

```text
OsServer 1 ─── * OsServerVolume      (volume.serverId; server.volumeIds ⊆ volumes.id, 양방향 일치)
OsServer 1 ─── * OsServerPartition
OsServer 1 ─── * OsServerActionLog
OsServer 1 ─── * OsServerAlarmPolicy
OsServer 1 ─── * OsServerTag          (server.tags = 해당 서버 태그 name 목록)
OsServer 1 ─── * OsServerHistory
```

무결성 규칙(FR-061, `fixtureIntegrity.test.ts`): 모든 하위 `serverId`는 서버 목록에 존재. `volumeIds`↔볼륨 양방향 일치. `tags`↔태그 탭 이름 일치. 파티션 `usagePercent = round(used/total×100)`.

## 5. 화면 상태 모델 (목록 페이지)

| 상태 | 소유 | 초기값 | 변경 트리거 | 영향 |
|---|---|---|---|---|
| `searchKeyword` | 페이지 | `''` | 검색 Enter, 새로고침(→`''`) | `filtered` 재계산, 선택 해제, 페이지 1 |
| `rowSelection` | 페이지(`useTableSelection`) | `{}` | 행 클릭(단일), 검색/새로고침(→`{}`), 필터 결과에 선택 ID 부재(→`{}`) | 하단 패널 표시 여부·`selectedServerId` |
| `sorting` | Table 컴포넌트(`useTableSort`) | `[]`(정렬 없음) | 헤더 클릭, 새로고침(재마운트→`[]`) | 필터 결과 전체 정렬 |
| `pagination` | Table 컴포넌트(`useTablePagination`) | `{pageIndex:0,pageSize:10}` | 페이징 UI, `pageResetKey`(→index 0), 새로고침(재마운트) | |
| `pageResetKey` | 페이지 | `0` | 검색, 새로고침 | Table `useEffect`로 pageIndex 0 |
| `refreshKey` | 페이지 | `0` | 새로고침 | 툴바·Table 재마운트(검색창 입력값·정렬·페이지 초기화) |
| 활성 탭 | Tabs 내부(비제어) | 0(상세) | 탭 클릭 | 선택 변경 시 유지(패널 미재마운트), 패널 언마운트 시 소실 |
| 탭 표 검색어·정렬·페이지 | 각 탭 컴포넌트 | `''`·`[]`·`{0,10}` | 탭 내 조작, 탭 새로고침(탭 로컬 `refreshKey`), `key={serverId}` 재마운트 | 목록 선택에 영향 없음 |

**모순 방지 규칙**(FR-014·023, plan D-4): `filtered`는 `useMemo([servers, searchKeyword])`로 참조 고정. `selectedServer = filtered.find(id)`가 `undefined`이고 `selectedServerId !== null`이면 `useEffect`에서 `setRowSelection({})`. 같은 행 재클릭으로 생기는 빈 선택은 `setRowSelectionKeepingCurrent`가 무시한다(022 동일).

## 6. 상세 페이지 상태

| 상태 | 소유 | 비고 |
|---|---|---|
| `serverId` | URL `useParams` | `repository.getServer(serverId)` → `undefined`면 `OpenstackServerUnavailable` |
| 활성 탭 | Tabs 비제어 | 기본 `volume`(0번) |
| 탭 표 상태 | 각 탭 컴포넌트 | 목록 페이지와 동일 컴포넌트 재사용 |

## 7. 표시 포맷 (`model/openstackServerPresentation.ts`)

| 함수 | 입력 → 출력 |
|---|---|
| `textOrDash(v: string \| null)` | `null`/`''` → `'-'` |
| `yesNo(v: boolean)` | `'예'`/`'아니오'` |
| `gb(n: number)` | `'100 GB'` |
| `percent(n: number)` | `'63%'` |
| `joinOrDash(xs: string[])` | `'all, all'` / `'-'` |
| `serverStatusBadgeColor` / `powerStateBadgeColor` / `volumeStatusBadgeColor` | R-06 매핑, 반환 타입 `BadgeProps['color']` |
