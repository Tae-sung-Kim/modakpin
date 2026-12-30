# 사람이 할 일

끝낸 항목은 `[x]`로 바꾼다. 자세한 내용은 PLAN.md의 해당 태스크에 있다.

## T5-5 첫 배포 (순서대로)

1. [ ] Cloudflare API 토큰 발급: 대시보드 → 내 프로필 → API 토큰 → "Edit Cloudflare Workers" 템플릿. 계정 ID도 복사한다.
2. [ ] Neon에서 **운영(production) 브랜치**의 연결 문자열 2종(pooled, direct)을 복사한다. `.env.local`에는 넣지 않는다.
3. [ ] GitHub 저장소 → Settings → Secrets and variables → Actions → **Secrets**에 등록한다.
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `DATABASE_URL` (운영, 주소에 `-pooler`가 있는 것)
   - `DATABASE_URL_UNPOOLED` (운영, `-pooler`가 없는 것)
   - `GOCAMPING_SERVICE_KEY`
4. [ ] 같은 화면의 **Variables** 탭에 `NEXT_PUBLIC_VWORLD_KEY`를 등록한다. 없으면 배경지도가 OSM으로 나온다.
5. [ ] VWorld 키의 서비스 URL이 `https://camp.taesunglab.com`인지 확인한다.
6. [ ] `develop`을 push하고 GitHub Actions의 CI가 녹색인지 확인한다.
7. [ ] `develop`을 `main`에 병합한다. **병합하면 바로 배포가 시작된다.** 첫 배포는 push라서 동기화를 건너뛰는데, 운영 DB가 비어 있어 "0건" 오류로 멈추는 것이 정상이다.
8. [ ] GitHub → Actions → "Daily sync and deploy" → Run workflow(`main`)로 직접 실행한다. 이때 운영 DB가 채워지고 배포된다.
9. [ ] `https://camp.taesunglab.com`에서 지도와 상세 페이지, `/camps.json`을 확인한다. `camp` DNS 레코드는 미리 만들지 않는다(자동 생성).
10. [ ] 끝나면 PLAN.md의 T5-5를 `[x]`로 바꾼다.
