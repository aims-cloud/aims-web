# 배포 파이프라인

`main` 브랜치에 push 되면 `.github/workflows/deploy.yml` 이 실행되어
빌드 결과(`dist/`)를 오픈스택 인스턴스로 전송하고 nginx 를 reload 한다.

## 인스턴스 사전 준비 (1회)

```bash
# 1. 배포 계정 및 디렉터리
sudo mkdir -p /var/www/aims-cloud-front/releases
sudo chown -R $USER:$USER /var/www/aims-cloud-front

# 2. nginx
sudo apt install -y nginx
# 로컬 PC 에서 먼저 설정 파일을 전송한다: scp deploy/nginx.conf root@101.79.72.50:~/nginx.conf
sudo cp ~/nginx.conf /etc/nginx/sites-available/aims-cloud-front
sudo ln -s /etc/nginx/sites-available/aims-cloud-front /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# 3. 배포 계정이 비밀번호 없이 nginx reload 할 수 있도록 sudoers 추가
echo "$USER ALL=(root) NOPASSWD: /bin/systemctl reload nginx, /usr/sbin/nginx -s reload" \
  | sudo tee /etc/sudoers.d/aims-deploy

# 4. sshd 에서 비밀번호 인증이 허용되어 있는지 확인
sudo sshd -T | grep -i passwordauthentication   # yes 여야 함
```

오픈스택 보안 그룹에서 22(SSH), 80(HTTP) 인바운드를 허용해야 한다.
SSH 는 GitHub Actions 러너 IP 대역에서 접근 가능해야 한다.
인증은 SSH 키 대신 계정 비밀번호를 사용하며, 러너에서 `sshpass` 로 비밀번호를 전달한다.

## GitHub Secrets

Repository → Settings → Environments → `production` 에 등록한다.

| Secret           | 설명                                   | 예시                        |
|------------------|----------------------------------------|-----------------------------|
| `DEPLOY_HOST`    | 인스턴스 Floating IP 또는 도메인       | `10.0.0.12`                 |
| `DEPLOY_USER`    | SSH 접속 계정                          | `ubuntu`                    |
| `DEPLOY_PASSWORD`| SSH 접속 계정의 비밀번호               | `********`                  |
| `DEPLOY_PATH`    | 배포 루트 디렉터리                     | `/var/www/aims-cloud-front` |
| `DEPLOY_PORT`    | (선택) SSH 포트, 기본 22               | `22`                        |

## 배포 구조

```
/var/www/aims-cloud-front/
├── current -> releases/20260904120000-a35611d   # nginx root
└── releases/
    ├── 20260904120000-a35611d
    └── ...                                       # 최근 5개 유지
```

릴리스 디렉터리에 압축을 풀고 `current` 심볼릭 링크를 원자적으로 교체하므로
배포 중에도 서비스가 중단되지 않으며, 문제가 생기면 링크만 이전 릴리스로 되돌려 롤백할 수 있다.

## API 프록시와 환경 변수 (specs/023-common-api-auth)

브라우저는 백엔드를 직접 호출하지 않는다(백엔드가 프론트 출처의 CORS 를 허용하지 않음). 개발·운영 모두 동일 출처 `/api` 경로를 사용한다.

| 변수 / 설정 | 위치 | 설명 |
|-------------|------|------|
| `VITE_API_BASE_URL` | `.env.local` (gitignore) | API base URL. **비워 두면** 동일 출처 상대 경로. 번들에 노출되므로 비밀값 금지 |
| `VITE_DEV_PROXY_TARGET` | `.env.local` | 개발 서버 전용. Vite 가 `/api` 를 이 주소로 프록시한다(예: `http://<backend-host>:8080`) |
| `location /api/` | `deploy/nginx.conf` | 운영 리버스 프록시. `__BACKEND_HOST__` 를 실제 백엔드 호스트로 치환한 뒤 적용한다 |

```bash
# 인스턴스에서 nginx 설정 적용 시 placeholder 치환 예
sed -i 's/__BACKEND_HOST__/10.0.0.20/' ~/nginx.conf
sudo cp ~/nginx.conf /etc/nginx/sites-available/aims-cloud-front && sudo nginx -t && sudo systemctl reload nginx
```

`VITE_` 접두 변수는 빌드 결과물에 그대로 포함된다. 비밀번호·토큰·비밀키는 어떤 환경 변수에도 넣지 않는다. 사용자 인증 토큰은 로그인 후 브라우저 sessionStorage 에만 보관된다.
