# Contract: Repository (읽기 전용 데이터 경계)

**Spec**: FR-050~053 | **Research**: R-12·R-13·R-14 | **선례**: 029 `OpenstackFlavorRepository`

```ts
export interface OpenstackImageRepository {
  /** 전체 이미지. 매 호출 같은 참조(Table pageIndex 리셋 방지). */
  listImages(): readonly OsImage[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listImages()의 요소와 동일 참조. */
  getImage(imageId: string): OsImage | undefined
}
```

| 규칙 | 내용 |
|---|---|
| C-1 | 동기·결정적. Promise·지연·난수·현재 시각 없음 |
| C-2 | 쓰기 메서드(생성·편집·삭제·액션·내보내기) 없음. 추가 시 spec 변경 필요 |
| C-3 | 같은 인자 → 같은 참조 |
| C-4 | fixture 구현 `fixtureOpenstackImageRepository`는 `mocks/openstackImageFixtures.ts`의 상수 배열을 그대로 반환하고 모듈 로드 시 `Map<string, OsImage>`를 1회 만든다 |
| C-5 | 페이지 컴포넌트는 `const repository: OpenstackImageRepository = fixtureOpenstackImageRepository` 한 줄로 주입. API 연동 시 이 줄과 호출부만 TanStack Query 훅으로 교체하며, 화면 모델 셀렉터·포맷·컴포넌트는 변경하지 않는다 |
| C-6 | 028·029·CMP 모듈을 import하지 않는다(플랫폼 분리 테스트 대상). 028 가상서버 fixture의 `image` 문자열과 연결하지 않는다 |
| C-7 | 행위 이력 메서드는 두지 않는다. Figma에 없으므로 "빈 배열 반환" 형태의 자리표시도 만들지 않는다(029와 차이) |
| C-8 | API 연동 시 `sizeMb`는 Glance `size`(바이트)에서 변환하며 변환 책임은 repository 구현(또는 API mapper)에 둔다. 화면·포맷 함수는 MB 정수만 받는다 |
