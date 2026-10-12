# Contract: Repository (읽기 전용 데이터 경계)

**Spec**: FR-060~063 | **Research**: R-04·R-11 | **선례**: 028 `OpenstackServerRepository`

```ts
export interface OpenstackFlavorRepository {
  /** 전체 사양. 매 호출 같은 참조(Table pageIndex 리셋 방지). */
  listFlavors(): readonly OsFlavor[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listFlavors()의 요소와 동일 참조. */
  getFlavor(flavorId: string): OsFlavor | undefined
  /** 이 단계에서는 항상 빈 배열(동일 참조 상수). API 연동 시 실제 이력으로 교체되는 유일한 지점. */
  listHistories(flavorId: string): readonly OsFlavorHistory[]
}
```

| 규칙 | 내용 |
|---|---|
| C-1 | 동기·결정적. Promise·지연·난수·현재 시각 없음 |
| C-2 | 쓰기 메서드(생성·삭제·액션·내보내기) 없음. 추가 시 spec 변경 필요 |
| C-3 | 같은 인자 → 같은 참조 |
| C-4 | fixture 구현 `fixtureOpenstackFlavorRepository`는 `mocks/openstackFlavorFixtures.ts`의 상수 배열을 그대로 반환 |
| C-5 | 페이지 컴포넌트는 `const repository: OpenstackFlavorRepository = fixtureOpenstackFlavorRepository` 한 줄로 주입. API 연동 시 이 줄과 호출부만 TanStack Query 훅으로 교체 |
| C-6 | 028·CMP 모듈을 import하지 않는다(플랫폼 분리 테스트 대상) |
| C-7 | `listHistories`가 빈 배열을 반환하는 것은 "이력이 없다"가 아니라 "이 단계에서 데이터를 제공하지 않는다"는 뜻이다. UI 문구("행위 이력이 없습니다.")는 API 연동 시 재검토한다 |
