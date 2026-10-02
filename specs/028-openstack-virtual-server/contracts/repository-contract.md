# Contract: OpenstackServerRepository (읽기 전용 데이터 경계)

**Spec**: FR-060~063 | **Plan**: D-7 | **Data model**: [data-model.md](../data-model.md)

파일: `src/features/openstack-virtual-server/repository/openstackServerRepository.ts`(인터페이스), `fixtureOpenstackServerRepository.ts`(구현), 시드는 `mocks/openstackServerFixtures.ts`.

## 인터페이스

```text
interface OpenstackServerRepository {
  listServers(): readonly OsServer[]
  getServer(serverId: string): OsServer | undefined
  listVolumes(serverId: string): readonly OsServerVolume[]
  listPartitions(serverId: string): readonly OsServerPartition[]
  listActionLogs(serverId: string): readonly OsServerActionLog[]
  listAlarmPolicies(serverId: string): readonly OsServerAlarmPolicy[]
  listTags(serverId: string): readonly OsServerTag[]
  listHistories(serverId: string): readonly OsServerHistory[]
}
```

## 규칙

| # | 규칙 | 근거 |
|---|---|---|
| C-1 | 동기 함수. Promise·지연·로딩 연출 없음 | FR-017·060. 015 FR-037 선례 |
| C-2 | 쓰기 메서드(create/update/remove/power/console) 없음. `subscribe` 없음(데이터가 변하지 않음) | FR-063, 018·013 읽기 전용 선례 |
| C-3 | 같은 인자에 같은 **참조**를 반환한다(모듈 상수 배열 또는 `serverId`별 사전 그룹핑 캐시) | Table `data` 참조가 바뀌면 pageIndex가 리셋됨(013 선례). 하위 목록은 모듈 로드 시 `Map<serverId, T[]>`로 1회 그룹핑 |
| C-4 | 존재하지 않는 `serverId`에는 빈 배열(`EMPTY` 상수)·`undefined`를 반환하고 throw하지 않는다 | 상세 페이지 "찾을 수 없음" 분기(FR-057) |
| C-5 | fixture 값은 코드 상수. `Math.random`·`Date.now` 금지. ID는 고정 UUID 문자열 | FR-060 |
| C-6 | 구현 모듈 로드 시 무결성 검사를 수행하지 않는다(런타임 비용·throw 금지). 무결성은 `tests/openstack-virtual-server/fixtureIntegrity.test.ts`가 보증 | 헌장 IV(오류를 숨기지 않되 fixture 오류는 테스트에서 드러남) |
| C-7 | 페이지의 주입 지점은 한 줄: `const repository: OpenstackServerRepository = fixtureOpenstackServerRepository`. 컴포넌트는 repository를 import하지 않고 props로 데이터를 받는다 | API 연동 시 페이지의 데이터 공급부만 TanStack Query 훅으로 교체(020·022 Phase 2 선례) |

## API 연동 시 교체 지침(이번 범위 밖, 기록용)

- `listServers()` → `useOsServersQuery()`, `list*(serverId)` → `useOs*Query(serverId, enabled)`. 컴포넌트 props(`servers`, `volumes`, `isLoading`, `isError`, `errorMessage`)는 유지하고 페이지만 수정한다.
- 상태·전원 상태 열거는 Swagger enum으로 재정의하며 Badge 매핑은 `openstackServerPresentation.ts`에서만 바꾼다.
- 비활성 버튼(FR-018·042·051)은 결과 화면 Figma 확정 전까지 그대로 둔다.
