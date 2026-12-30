# 사람이 할 일

끝낸 항목은 `[x]`로 바꾼다. 자세한 내용은 PLAN.md의 해당 태스크에 있다.

## T5B-4 도로 거리 확인 (T5B-2가 끝난 뒤, 첫 배포 전)

1. [ ] `docs/road-check.md`의 10개 구간을 네이버 지도나 카카오맵의 자동차 길찾기와 비교한다. 막히지 않는 시간대에 본다. 이 파일은 T5B-2에서 만들어진다.
2. [ ] 차이가 거리 15%, 시간 20% 안이면 PLAN.md의 T5B-4를 `[x]`로 바꾼다. 많이 다르면 그 구간을 알려 준다.

## T5-5 첫 배포 (순서대로)

1~6번은 지금 해도 된다. **7번(main 병합)부터는 PLAN.md의 Phase 5B가 모두 끝난 뒤에 한다.** 병합하면 바로 배포되기 때문이다.

1. [x] Cloudflare API 토큰 발급: 대시보드 → 내 프로필 → API 토큰 → "Edit Cloudflare Workers" 템플릿. 계정 ID도 복사한다.
2. [x] Neon에서 **운영(production) 브랜치**의 연결 문자열 2종(pooled, direct)을 복사한다. `.env.local`에는 넣지 않는다.
3. [x] GitHub 저장소 → Settings → Secrets and variables → Actions → **Secrets**에 등록한다.
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `DATABASE_URL` (운영, 주소에 `-pooler`가 있는 것)
   - `DATABASE_URL_UNPOOLED` (운영, `-pooler`가 없는 것)
   - `GOCAMPING_SERVICE_KEY`
4. [x] 같은 화면의 **Variables** 탭에 `NEXT_PUBLIC_VWORLD_KEY`를 등록한다. 없으면 배경지도가 OSM으로 나온다.
5. [x] VWorld 키의 서비스 URL이 `https://camp.taesunglab.com`인지 확인한다.
6. [x] `develop`을 push하고 GitHub Actions의 CI가 녹색인지 확인한다. `check`와 `road` 두 개가 모두 녹색이어야 한다. `road`가 빨간색이면 도로 거리 계산이 배포 때도 실패하므로 먼저 알려 준다.
7. [x] `develop`을 `main`에 병합한다. **병합하면 바로 배포가 시작된다.** 첫 배포는 push라서 동기화를 건너뛰는데, 운영 DB가 비어 있어 "0건" 오류로 멈추는 것이 정상이다.
8. [x] GitHub → Actions → "Daily sync and deploy" → Run workflow(`main`)로 직접 실행한다. 이때 운영 DB가 채워지고 배포된다.
9. [x] `https://camp.taesunglab.com`에서 지도와 상세 페이지, `/camps.json`을 확인한다. `camp` DNS 레코드는 미리 만들지 않는다(자동 생성).
10. [x] 끝나면 PLAN.md의 T5-5를 `[x]`로 바꾼다.

## T5-6 검색 등록 (배포 뒤)

1. [ ] 구글 서치콘솔 → Sitemaps에 `https://camp.taesunglab.com/sitemap.xml` 제출
2. [ ] 네이버 서치어드바이저에 `https://camp.taesunglab.com` 등록 → 메타태그 방식의 값을 GitHub Variables `NEXT_PUBLIC_NAVER_SITE_VERIFICATION`에 넣고 다시 배포 → sitemap 제출

## 매일 갱신이 켜져 있는지 확인 (두 달에 한 번)

- [ ] GitHub → Actions → "Daily sync and deploy"가 꺼졌는지 본다. 공개 저장소는 60일 동안 활동이 없으면 GitHub가 예약 실행을 끈다. 꺼졌으면 "Enable workflow"를 누른다. 달력에 반복 일정으로 넣어 둔다.

## T5-10 광고 (배포 뒤)

1. [ ] 카카오 애드핏에 매체 등록: `모닥핀`, `https://camp.taesunglab.com` (등록 후 URL 수정 불가)
2. [ ] 승인되면 320x100 광고 단위를 만들어 ID를 GitHub Variables `NEXT_PUBLIC_ADFIT_UNIT_CAMP`에 넣고 다시 배포
3. [ ] 쿠팡파트너스 링크가 생기면 `apps/web/lib/gear.ts`에 넣는다. 링크가 없으면 추천 캠핑용품 영역은 보이지 않는다

## 공개 전에 확인

- [ ] `/privacy` 문구를 직접 읽고 맞는지 확인한다. 법률 검토를 받은 글이 아니다.
- [ ] 키프리스에서 "모닥핀", "MODAKPIN" 상표를 검색한다.
- [ ] 실제 휴대폰(아이폰, 안드로이드)으로 지도에서 바로 비교, 비교에 담기, 링크 공유, "내 주변"을 눌러 본다. 지금까지는 휴대폰 크기의 PC 화면으로만 확인했다. 첫 배포 직후에 한다.
- [ ] "내 위치" 기능이 위치기반서비스 신고 대상인지 확인한다(PLAN.md 11장).
