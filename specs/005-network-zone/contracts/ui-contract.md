# UI Contract: 네트워크 구역 관리

애플리케이션이 외부(사용자·라우터·기존 셸)에 노출하는 경계 계약. 내부 구현 세부는 [plan.md](../plan.md)·[data-model.md](../data-model.md) 참조.

## 라우트 계약

| 경로 | 페이지 | handle (AppRouteHandle) | 진입 경로 |
|---|---|---|---|
| `/network/zone` | NetworkZonePage | `breadcrumb: ['CMP','네트워크','네트워크 구역']`, `title: '네트워크 구역'` | LNB 메뉴(기존 menuTree 리프 — 수정 없음) |
| `/network/zone/:zoneId` | NetworkZoneDetailPage | `breadcrumb: ['CMP','네트워크','네트워크 구역','상세']`, `title: '네트워크 구역 상세'` | 목록 하단 패널 "상세 보기" / 직접 URL |

- 등록 위치: `src/app/router.tsx` — `pageElements`/`pageHandles`에 `/network/zone` 추가, 상세는 children에 별도 1건 추가
- `:zoneId`가 fixture에 없으면: 미존재 안내 + 목록 링크 표시 (빈 화면·오류 은폐 금지)
- 직접 URL·새로고침 진입 시에도 상세가 렌더되어야 함 (spec Assumptions)

## Feature 공개 컴포넌트 계약 (pages → features 경계)

| 컴포넌트 | Props (요지) | 책임 |
|---|---|---|
| NetworkZoneToolbar | `selectedZone: NetworkZoneViewModel \| null`, `searchColumn`, `onChangeSearchColumn`, `onSearch(keyword)`, `onClickCreate/Edit/Delete/Refresh` | 버튼 활성 규칙(선택 없으면 편집·삭제 disabled)·검색 UI. 데이터 소유 없음 |
| NetworkZoneTable | `zones: NetworkZoneViewModel[]`, `rowSelection`, `setRowSelection`, `searchColumn`, `searchKeyword` | 4컬럼 정의·정렬·클라이언트 페이징·단일 선택·empty 구분 |
| NetworkZoneBottomPanel | `zone: NetworkZoneViewModel`, `onClickDetail(zone)` | 탭 4종 렌더(상세 탭만 내용, 나머지 빈 상태)·상세 보기 버튼 |
| NetworkZoneFormModal | `mode: 'create' \| 'edit'`, `initialValue?`, `isOpen`, `onClose` | 폼 상태·이름 필수 검증·확정 시 onClose만 호출(데이터 불변) |
| NetworkZoneDeleteDialog | `target: NetworkZoneViewModel \| null`, `onClose` | AlertDialog 래핑, 본문에 대상 이름 표기, 확인/취소 모두 닫기만 |
| SubnetToolbar / SubnetTable | 목록 툴바·테이블과 동형 (서브넷 7컬럼, 버튼은 UI 노출까지만) | 상세 화면 서브넷 탭 |
| KeyValueTable | `rows: { label: string; value: ReactNode }[][]` (행당 좌/우 2쌍) | Figma 테이블_좌우 재현 (직접 구현) |
| ContentCard | `title: string`, `children` | Figma 컨텐츠_헤더 카드 재현 (직접 구현) |

## 불변 계약 (모든 컴포넌트 공통)

- 생성·편집·삭제 확정은 fixture 데이터를 변경하지 않는다 (clarification Q1=B)
- 서버 저장 성공을 가장하는 메시지(토스트·알림)를 표시하지 않는다 (FR-018)
- setTimeout 등 가짜 네트워크 지연을 만들지 않는다 (FR-026)
- Figma 임시 asset URL을 참조하지 않는다 (research.md R-10)
- innogrid-ui MCP에 문서화되지 않은 export를 사용하지 않는다 (constitution I)
