# AIMS Cloud Front

AIMS Cloud 관리 콘솔의 프론트엔드다. CMP와 Openstack 화면을 제공한다.

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| UI | React 19, TypeScript, Vite, Tailwind CSS 4 |
| 디자인 시스템 | `@innogrid/ui`
| 서버 상태 | TanStack Query v5 |
| 클라이언트 상태 | Zustand |
| 라우팅 | React Router v7 |
| 차트 / 3D | ECharts, three.js + @react-three/fiber + drei |
| 테스트 | Node 내장 `node --test` |

## 시작하기

요구 사항: Node.js 24 (CI 기준), npm.

```bash
npm ci
cp .env.example .env.local   # VITE_DEV_PROXY_TARGET 에 백엔드 주소 입력
npm run dev                  # http://localhost:5173
```

### 환경 변수

`.env.*` 는 gitignore 대상이며 `VITE_` 접두 변수는 번들에 노출되므로 비밀값을 넣지 않는다.

| 변수 | 설명 |
|---|---|
| `VITE_API_BASE_URL` | API base URL. 비우면 동일 출처(`/api/v1/...`) 상대 경로를 사용한다. |
| `VITE_DEV_PROXY_TARGET` | 개발 서버 전용. Vite dev proxy 가 `/api` 요청을 전달할 백엔드 주소. |

백엔드는 브라우저 출처의 CORS 를 허용하지 않으므로 개발은 Vite proxy, 운영은 nginx 가 `/api` 를 프록시한다. 자세한 내용은 `deploy/README.md` 와 `specs/023-common-api-auth` 를 본다.

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 (HMR) |
| `npm run build` | `tsc -b` 타입 검사 후 production 빌드 (`dist/`) |
| `npm run preview` | 빌드 결과 로컬 미리보기 |
| `npm run lint` | ESLint |
| `npm test` | `tests/**/*.test.ts` 단위 테스트 (`node --test`) |

수정 후에는 TypeScript → ESLint → Build → 관련 테스트 순으로 확인한다.

## 디렉터리 구조

```text
src/
├── app/        Router, Provider, QueryClient, API Client 설정, 인증 셸
├── pages/      라우팅 단위 화면 (features/shared 조합)
├── features/   도메인별 코드 (api / components / hooks / model / types)
└── shared/     도메인에 종속되지 않는 공통 코드 (api, components, hooks, model, ...)
specs/          기능별 명세 (spec / plan / research / data-model / contracts / tasks / quickstart)
tests/          단위 테스트
deploy/         nginx 설정과 배포 절차
.claude/        개발 규칙 (rules/) 과 spec-kit 스킬
```

의존성 방향은 `app → pages → features → shared` 이며 역방향 import 를 만들지 않는다. feature 내부 모델 계층(`model/`)은 React·three 에 의존하지 않는 순수 함수로 두고 `tests/` 에서 직접 검증한다.

### 주요 feature

| 경로 | 화면 | feature |
|---|---|---|
| `/dashboard/gpu` | GPU 대시보드 | `gpu-dashboard` |
| `/network/*` | 토폴로지 관리, 네트워크 구역, 서브넷, IP 주소 | `network-topology`, `network-zone`, `subnet`, `ip-address` |
| `/observability/*` | 자원 탐색기, 알람, 로그 관리 | `resource-explorer`, `alarm`, `log-management` |
| `/report/*` | 통합 보고서, 리소스 사용률 | `integrated-report`, `resource-usage` |
| `/billing/*` | 가격 정책, 청구 금액, 이용 금액 현황 | `price-policy`, `billing-charge`, `usage-amount` |
| `/diagnostics/*` | 스케줄러, 자원 최적화 진단 | `diagnostics-scheduler`, `resource-optimization` |
| `/asset/*` | 랙실장도(2D/3D), 물리 자산, 가상화 자산 | `rack-layout`, `physical-assets`, `virtual-assets` |
| `/topology/*` | 가상서버 그룹, 통합 토폴로지 | `virtual-server-group`, `integrated-topology` |
| `/access/*` | 사용자, 권한, 역할 | `access-management` |
| `/openstack/*` | 가상서버, 사양, 이미지, 보안 그룹, 유동 IP | `openstack-*` |

인증은 `features/auth` 가 담당하며 보호 라우트는 로그인 후 `returnTo` 로 복귀한다.

## 개발 규칙

- 구현 기준은 `CLAUDE.md` 와 `.claude/rules/` 다. 기존 패턴과 공통 컴포넌트를 우선 재사용하고, 새 패키지는 임의로 추가하지 않는다.
- UI 는 `@innogrid/ui` 컴포넌트를 우선 사용하고 Tailwind 는 레이아웃·간격에 쓴다. 컴포넌트 API 는 innogrid-ui MCP 문서로 확인한다.
- API 구조는 Swagger(OpenAPI) MCP 로 확인하며 추측하지 않는다. 명세와 실제 응답이 다른 항목은 각 spec 의 `api-ui-differences.md` 에 기록한다.
- 기능 개발은 `specs/NNN-feature/` 의 Spec 을 기준으로 진행한다(spec-kit). 우선순위는 사용자 요청 → 최신 Spec → 기존 코드 패턴 → 외부 문서 순이다.
- 서버 상태는 TanStack Query, 전역 클라이언트 상태는 Zustand, 그 외는 지역 상태로 둔다. 서버 데이터를 스토어에 복사하지 않는다.
- 서버가 제공하지 않는 값은 0·정상 등으로 추정하지 않고 "미제공" 으로 구분해 표시한다.

## 배포

`main` 브랜치에 push 되면 `.github/workflows/deploy.yml` 이 lint → build → `dist/` 전송 → nginx reload 를 수행한다. 서버 사전 준비, GitHub Secrets, 릴리스 디렉터리 구조와 롤백 방법은 `deploy/README.md` 를 본다.

## MCP

`.mcp.json` 에 다음 서버가 등록되어 있다.

| 서버 | 용도 |
|---|---|
| `innogrid-ui` | 디자인 시스템 컴포넌트 문서(props, 예제, 명세) |
| `swagger` | 백엔드 OpenAPI 문서 조회 |

`innogrid-ui` 서버는 로컬 경로를 가리키므로 환경에 맞게 수정해 사용한다.
