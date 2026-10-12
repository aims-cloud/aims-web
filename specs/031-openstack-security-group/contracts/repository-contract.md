# Contract: Repository (읽기 전용 데이터 경계)

**Spec**: FR-070~075 | **Research**: R-07·R-12·R-13·R-14 | **선례**: 029 `OpenstackFlavorRepository`, 030 `OpenstackImageRepository`

```ts
export interface OpenstackSecurityGroupRepository {
  /** 전체 보안 그룹. 매 호출 같은 참조(Table pageIndex 리셋 방지). */
  listSecurityGroups(): readonly OsSecurityGroup[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listSecurityGroups()의 요소와 동일 참조. */
  getSecurityGroup(securityGroupId: string): OsSecurityGroup | undefined
  /** securityGroupId를 참조하는 규칙만(저장 형식). 없으면 공유 빈 배열. 같은 인자 → 같은 참조. */
  listRules(securityGroupId: string): readonly OsSecurityGroupRule[]
  /** targetId === securityGroupId인 이력만. 없으면 공유 빈 배열. 같은 인자 → 같은 참조. */
  listHistories(securityGroupId: string): readonly OsSecurityGroupHistory[]
}
```

| 규칙 | 내용 |
|---|---|
| C-1 | 동기·결정적. Promise·지연·난수·현재 시각 없음 |
| C-2 | 쓰기 메서드(보안 그룹 생성·삭제, 규칙 생성·삭제, 내보내기) 없음. 추가 시 spec 변경 필요 |
| C-3 | 같은 인자 → 같은 참조. `listRules`·`listHistories`는 모듈 로드 시 `Map<string, readonly T[]>`로 그룹화해 1회 만든다. 미존재·0건 ID는 공유 `EMPTY_*` 배열 |
| C-4 | fixture 구현 `fixtureOpenstackSecurityGroupRepository`는 `mocks/openstackSecurityGroupFixtures.ts`의 상수 배열 3개(보안 그룹·규칙·이력)를 그대로 사용한다 |
| C-5 | 페이지 컴포넌트는 `const repository: OpenstackSecurityGroupRepository = fixtureOpenstackSecurityGroupRepository` 한 줄로 주입. API 연동 시 이 줄과 호출부만 TanStack Query 훅으로 교체하며, 화면 모델 셀렉터·`toRuleView`·포맷·컴포넌트는 변경하지 않는다 |
| C-6 | 028·029·030·CMP 모듈을 import하지 않는다(플랫폼 분리 테스트 대상) |
| C-7 | 규칙은 저장 형식(`OsSecurityGroupRule`)으로 반환하고 표시 변환(`toRuleView`)은 화면 모델 셀렉터가 한다. API 연동 시 Neutron 응답(`protocol`, `port_range_min/max`, `remote_ip_prefix`, `remote_group_id`)을 저장 형식으로 매핑하는 책임은 repository 구현(또는 API mapper)에 둔다. `remote_group_id` → 보안 그룹명 변환도 여기 책임 |
| C-8 | 행위 이력은 `targetId` 필터 결과를 그대로 돌려준다. 029의 "항상 빈 배열" 자리표시가 아니다(SG-DIFF-008). API 연동 시 대상 ID 기준 조회 엔드포인트로 교체 |
