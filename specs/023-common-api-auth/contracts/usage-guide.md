# 후속 feature 사용 지침 (011 로그 관리 예시 포함)

대상: `features/<domain>/api/*.ts`를 작성하는 개발자. 이 문서의 011 코드는 **예시**이며 구현은 011 Phase 2 tasks(T029~T031)에서 한다.

구현 위치(2026-09-08): `src/shared/api/index.ts`(`apiClient`·`configureApiClient`·`ApiError`·`StaleSessionError`·`isAbortError`), `src/features/auth/hooks/useAuth.ts`. `apiClient.get/post/put/patch/delete<T>` 는 envelope `data` 를 반환하고, `getRaw/postRaw<T>` 는 envelope 전체를 반환한다. 인증 주입은 `src/app/apiClientSetup.ts` 가 담당한다.

## 1. 규칙 요약

1. HTTP는 `features/<domain>/api/*.ts`에서만 `apiClient`로 호출한다. 컴포넌트·페이지는 TanStack Query 훅만 사용한다.
2. 인증 헤더·토큰·base URL을 다루지 않는다. 인증 상태가 필요하면 `useAuth()` 셀렉터만 사용한다(`authStore` 직접 import 금지).
3. `queryFn({ signal })`의 `signal`을 `apiClient`에 그대로 전달한다.
4. 오류는 `ApiError`로 받는다. `status`로 분류하고, `body`는 화면에 그대로 뿌리거나 로그로 남기지 않는다.
5. 401·미인증 403은 공통 계층이 처리한다(갱신 또는 로그인 이동). feature는 **토큰 보유 403 = 권한 오류**, 404, 그 외 서버 오류만 구분해 표시한다.
6. 변경 요청은 자동 재시도되지 않는다. 사용자가 다시 시도하도록 오류를 표시한다.
7. `StaleSessionError`·`AbortError`는 화면 오류로 표시하지 않는다(TanStack Query가 취소로 처리).

## 2. 011 로그 관리 예시

### api/auditLogApi.ts

```ts
import { apiClient } from '../../../shared/api'
import type { AuditLogListParams, AuditLogListItemResponse, AuditLogDetailResponse, PageResponse } from './types'

// LOG-API-UI-DIFF-012: 인증은 공통 apiClient가 주입 — 이 모듈은 토큰을 다루지 않는다
export function fetchAuditLogs(params: AuditLogListParams, signal?: AbortSignal) {
  return apiClient.get<PageResponse<AuditLogListItemResponse>>('/api/v1/monitoring/portal-logs', { params, signal })
}
export function fetchAuditLog(logId: string, signal?: AbortSignal) {
  return apiClient.get<AuditLogDetailResponse>(`/api/v1/monitoring/portal-logs/${logId}`, { signal })
}
```

`apiClient.get<T>`는 envelope의 `data`를 돌려주고 `success === false`는 throw하므로, 011 mapper의 `mapListPage`는 `data`(PageResponse) 기준으로 필수 키만 검증하면 된다.

### api/auditLogQueries.ts

```ts
import { useQuery } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api'

export function useAuditLogList(q: AppliedLogQuery, enabled: boolean) {
  return useQuery({
    queryKey: ['audit-logs', 'list', q],
    queryFn: ({ signal }) => fetchAuditLogs(toListParams(q), signal).then(mapListPage),
    enabled,
    retry: (count, err) => !(err instanceof ApiError && [401, 403, 404].includes(err.status)) && count < 1,
  })
}

export type DetailErrorKind = 'not-found' | 'forbidden' | 'server'
export function classifyDetailError(e: unknown): DetailErrorKind {
  if (e instanceof ApiError) {
    if (e.status === 404) return 'not-found'
    if (e.status === 403) return 'forbidden'     // 토큰 보유 상태의 403만 여기 도달(미인증 403은 공통 계층이 로그인 이동)
  }
  return 'server'                                 // 네트워크(0)·5xx·MappingError
}
```

### 인증 상태 사용 (필요할 때만)

```ts
import { useAuth } from '../../auth/hooks/useAuth'
const { status, user } = useAuth()      // status: 'authenticated' 등. 토큰은 노출되지 않는다
```

## 3. 파일 다운로드 (API가 있는 feature용)

```ts
const blob = await apiClient.get<Blob>('/api/v1/.../export', { params, responseType: 'blob', signal })
```

비-2xx는 `ApiError`로 throw되므로 오류 JSON이 파일로 저장되지 않는다. 011은 해당 endpoint가 없어 사용하지 않는다(LOG-API-UI-DIFF-008).

## 4. 하지 말 것

- `fetch`/`axios` 직접 호출, `Authorization` 헤더 수동 구성.
- `sessionStorage`에서 토큰 읽기.
- 403을 받았다고 feature에서 로그아웃 호출.
- 오류를 빈 배열·기본값으로 바꿔 정상 응답처럼 반환.
