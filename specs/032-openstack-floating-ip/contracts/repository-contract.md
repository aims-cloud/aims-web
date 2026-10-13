# Contract: Repository (읽기 전용 데이터 경계)

**Spec**: FR-060~065 | **Research**: R-07·R-13·R-14·R-15 | **선례**: 031 `OpenstackSecurityGroupRepository`, 030 `OpenstackImageRepository`

```ts
export interface OpenstackFloatingIpRepository {
  /** 전체 유동 IP. 매 호출 같은 참조(Table pageIndex 리셋 방지). */
  listFloatingIps(): readonly OsFloatingIp[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listFloatingIps()의 요소와 동일 참조. */
  getFloatingIp(floatingIpId: string): OsFloatingIp | undefined
  /** targetId === floatingIpId인 이력만. 없으면 공유 빈 배열. 같은 인자 → 같은 참조. */
  listHistories(floatingIpId: string): readonly OsFloatingIpHistory[]
}
```

| 규칙 | 내용 |
|---|---|
| C-1 | 동기·결정적. Promise·지연·난수·현재 시각 없음 |
| C-2 | 쓰기 메서드(프로젝트에 IP 할당·반납, 연결·연결 해제, 설명 변경, 내보내기) 없음. 추가 시 spec 변경 필요. fixture만으로 할당·해제가 완료된 것처럼 보이는 어떤 경로도 두지 않는다 [사용자 요구] |
| C-3 | 같은 인자 → 같은 참조. `listHistories`는 모듈 로드 시 `Map<string, readonly OsFloatingIpHistory[]>`로 그룹화해 1회 만든다. 미존재·0건 ID는 공유 `EMPTY_HISTORIES` |
| C-4 | fixture 구현 `fixtureOpenstackFloatingIpRepository`는 `mocks/openstackFloatingIpFixtures.ts`의 상수 배열 2개(유동 IP·이력)를 그대로 사용한다 |
| C-5 | 페이지 컴포넌트는 `const repository: OpenstackFloatingIpRepository = fixtureOpenstackFloatingIpRepository` 한 줄로 주입. API 연동 시 이 줄과 호출부만 TanStack Query 훅으로 교체하며, 화면 모델 셀렉터·포맷·Badge·컴포넌트는 변경하지 않는다 |
| C-6 | 028·029·030·031·CMP 모듈을 import하지 않는다(플랫폼 분리 테스트 대상) |
| C-7 | API 연동 시 Neutron 응답(`floating_ip_address`, `fixed_ip_address`, `floating_network_id`, `status` `ACTIVE/DOWN/ERROR`, `description`)을 `OsFloatingIp`로 매핑하는 책임은 repository 구현(또는 API mapper)에 둔다. `floating_network_id` → Pool 이름 변환, `status` 대문자 → 첫 글자 대문자 표기 변환도 여기 책임. Swagger 확인 전까지 필드명·enum은 가정이다 |
| C-8 | 행위 이력은 `targetId` 필터 결과를 그대로 돌려준다. API 연동 시 대상 ID 기준 조회 엔드포인트로 교체 |
