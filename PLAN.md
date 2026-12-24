# 모닥핀 (Modakpin) — 개발 계획서

> 이 문서는 **실행 계획**이다. Claude Code 하네스/루프가 위에서부터 순서대로 태스크를 하나씩 처리하고, 각 태스크의 `완료 조건`을 명령어로 검증한 뒤 체크박스를 갱신한다.

---

## 0. 한 줄 요약

전국 캠핑장 공공데이터(한국관광공사 고캠핑 API)를 Postgres+PostGIS에 동기화하고, OpenLayers 지도에서 필터·반경 검색으로 보여주는 웹 서비스. 캠핑장 상세·지역 페이지는 **빌드 때 정적 HTML로 미리 만들어** SEO 유입을 받고, 이후 Capacitor로 iOS/Android 앱까지 낸다.

- **서비스 이름(확정)**: 모닥핀 / Modakpin — 자세한 표기는 0.1 브랜드
- **서비스 주소(확정)**: `https://camp.taesunglab.com` (브랜드는 모닥핀, 주소는 camp 유지. `modakpin.taesunglab.com`은 리다이렉트용 — T5-5)
- **MVP 범위**: Phase 0~5 = 웹 출시. Phase 6(앱)은 웹 출시 후 진행
- **호스팅(확정)**: Cloudflare Workers — 정적 파일 + API를 **Worker 하나**로 서비스
- 루트 도메인 `taesunglab.com`은 Cloudflare Registrar 소유, DNS도 Cloudflare. 서비스는 서브도메인으로 운영한다.

### 0.1 브랜드

| 항목 | 값 |
|---|---|
| 한글 이름 | **모닥핀** |
| 영문 이름 | **Modakpin** (로고·대문자 표기는 `MODAKPIN`) |
| 이름 뜻 | **모닥**불 + 지도 **핀**. 모닥불 피울 자리를 지도에 꽂아 찾는다 |
| 한 줄 소개 | 조건에 딱 맞는 캠핑장을 지도에서 찾는 곳 |
| 태그라인 | 오늘 밤 모닥불, 어디서 피울까? |
| 짧은 설명 (앱스토어 부제, 30자 이내) | 전기·반려견·겨울 캠핑장 지도 |
| 설명 (메타 description, 약 80자) | 전국 캠핑장을 지도에서 한눈에. 전기 사용, 반려견 동반, 겨울 운영 같은 조건으로 나에게 맞는 캠핑장을 빠르게 찾아보세요. |
| 차별점 | ① 조건 필터(전기·반려견·동계·유형) ② 지도에서 원을 그려 반경 검색 ③ 가입 없이 바로 사용 |
| 말투 | 짧고 따뜻하게. "~해요"체. 과장 표현("최고", "완벽") 쓰지 않음 |
| 대표 색 | 모닥불 주황 + 밤하늘 남색 (T4-0에서 Tailwind 토큰으로 확정) |
| 앱 아이콘 콘셉트 | 지도 핀 모양 안에 작은 모닥불 |
| 출처 표기 | "캠핑장 정보: 한국관광공사 고캠핑" — 상세 페이지·푸터에 표시 (공공누리 조건은 11장에서 확인) |

**표기 규칙**
- 화면, 페이지 제목, 앱 이름은 한글 **모닥핀**을 기본으로 쓴다. 영문은 영문 맥락(코드, 패키지명, 영문 스토어)에서만.
- 페이지 제목 형식: `{페이지 제목} | 모닥핀`, 메인은 `모닥핀 - 조건에 딱 맞는 캠핑장 지도`
- OG 이미지 기본: 로고 + 태그라인

**식별자 (코드에서 사용)**

| 용도 | 값 |
|---|---|
| GitHub 저장소 | `modakpin` |
| pnpm 패키지 이름 | 전부 `@modakpin/*`: apps는 `@modakpin/web`, `@modakpin/worker`, `@modakpin/app`, jobs는 `@modakpin/sync-gocamping`, `@modakpin/export-snapshot`. 명령은 `pnpm --filter @modakpin/web ...`처럼 전체 이름으로 |
| Cloudflare Worker 이름 | `modakpin` |
| 고캠핑 API `MobileApp` 파라미터 | `modakpin` |
| 앱 번들 ID (iOS/Android) | `com.taesunglab.modakpin` (스토어 등록 후 변경 불가) |
| 앱 표시 이름 | 모닥핀 |

### 배포 구조 한눈에

```
[고캠핑 API] ──(매일 04:00 KST, GitHub Actions)──▶ [Neon Postgres + PostGIS]
                                                          │
                       ┌──────── 같은 워크플로에서 이어서 ────────┘
                       ▼
        export-snapshot (DB → apps/web/data/camps.json, 쿼리 1번)
                       ▼
        next build (output: 'export', JSON만 읽음) ── 정적 HTML/JS ──┐
                                                        ▼
                         wrangler deploy ─▶ [Cloudflare Worker: camp.taesunglab.com]
                                              ├─ /api/*  → Worker 코드(Hono) → Neon 조회
                                              └─ 그 외   → 정적 파일(assets)
```

---

## 1. 기술 스택 (확정)

| 영역 | 기술 | 비고 |
|---|---|---|
| 런타임 | Node.js 24 LTS | `.nvmrc`에 고정 |
| 패키지 매니저 | pnpm (workspace) | `packageManager` 필드로 버전 고정 |
| 모노레포 | Turborepo | `turbo.json` 파이프라인 |
| 언어 | TypeScript (strict) | `tsconfig.base.json` 공유 |
| 웹 프레임워크 | Next.js (App Router) **정적 내보내기** | `next.config` → `output: 'export'`, `images.unoptimized: true`. SSR/ISR/Route Handler 사용 안 함 |
| API | Hono on Cloudflare Workers | `apps/worker`. 정적 파일과 같은 Worker에서 `/api/*` 처리 |
| 배포 도구 | Wrangler | `wrangler deploy` (GitHub Actions에서 실행) |
| 앱 프레임워크 | Vite + React | Capacitor로 래핑 |
| 네이티브 래퍼 | Capacitor | iOS / Android |
| 지도 | OpenLayers (`ol`) | `packages/map-core`에 격리 |
| 배경지도 | VWorld WMTS (기본) / OSM (폴백) | 키 없을 때 OSM |
| DB | Neon (Postgres) + PostGIS | 무료 플랜, 1GB/프로젝트 |
| DB 드라이버 | `@neondatabase/serverless` (HTTP) | Workers에서 동작 |
| ORM / 마이그레이션 | Drizzle ORM + drizzle-kit | PostGIS `geometry` 타입 사용 |
| 스키마 검증 | zod | API 입출력, 동기화 파싱 |
| 서버 상태 | TanStack Query | web / app 공용 |
| 스타일 | Tailwind CSS | `packages/ui` 공유 프리셋 |
| 린트/포맷 | Biome | ESLint+Prettier 대체 |
| 단위 테스트 | Vitest | Worker 라우트는 Hono `app.request()`로 테스트 |
| E2E | Playwright | web만 |
| 동기화 + 배포 | GitHub Actions | 매일 04:00 KST 동기화 → 빌드 → 배포 |
| 도메인 / DNS | Cloudflare | Worker **Custom Domain**으로 `camp.taesunglab.com` 연결 (DNS 레코드 자동 생성) |
| 수익화 | 카카오 애드핏, 쿠팡파트너스 | Phase 5 |

### 선택 이유 (변경 금지 사유)
- **Cloudflare Workers**: 광고가 붙는 상업 서비스라 무료 플랜에서도 운영 가능한 곳으로 선택. 도메인·DNS도 이미 Cloudflare라 연결이 간단하다.
- **정적 내보내기**: Workers 무료 플랜은 요청당 **CPU 10ms** 제한, 하루 **10만 요청**. Next.js 서버 렌더링은 10ms를 넘기기 쉬우므로 페이지는 전부 빌드 때 정적 HTML로 만든다. 정적 파일 요청은 Worker 요청 수에 포함되지 않는다.
  - 같은 이유로 vinext(베타)나 OpenNext 어댑터를 쓰지 않는다. 일반 `next build`만 사용 → Windows 개발 환경 문제도 피함.
- **API는 얇은 Worker**: DB 대기 시간은 CPU 시간에 포함되지 않음. 핸들러는 입력 검증 + 쿼리 + JSON 변환만 한다.
- **PostGIS**: bbox·반경 검색을 DB에서 처리. 클라이언트 필터링 금지.
- **map-core는 프레임워크 비의존**: web(Next)과 app(Vite) 양쪽에서 재사용.
- **공공 API를 클라이언트에서 직접 호출 금지**: 키 노출, 호출량 제한, CORS 문제.
- **데이터 변경 = 재빌드**: 상세 페이지가 정적이므로 매일 동기화 후 다시 빌드·배포한다.
- **web은 DB를 모른다**: 빌드 직전에 DB를 JSON 스냅샷 하나로 내보내고, Next.js는 그 JSON만 읽는다. 수천 페이지를 만들 때 페이지마다 DB를 조회하지 않기 위함. DB가 없는 CI에서는 **샘플 스냅샷**(fixture에서 만든 캠핑장 몇 개)으로 빌드한다. 동적 경로가 0개면 정적 내보내기 빌드가 실패할 수 있기 때문.

### 무료 한도를 넘으면 (나중 일)
- 증상: Error 1102(CPU 초과) 또는 1027(일일 요청 초과).
- 대응: **Workers Paid($5/월)**로 전환. 코드 변경 없음. 결정 시 10장에 기록.

---

## 2. 디렉터리 구조 (최종 형태)

```
modakpin/
├─ apps/
│  ├─ web/                        # Next.js 정적 내보내기
│  │  ├─ app/
│  │  │  ├─ layout.tsx
│  │  │  ├─ page.tsx              # 메인 지도 (client only)
│  │  │  ├─ camp/[id]/page.tsx    # 상세 (generateStaticParams로 전부 정적 생성)
│  │  │  ├─ region/[sido]/page.tsx# 지역 목록 (정적 생성)
│  │  │  ├─ sitemap.ts            # 빌드 때 sitemap.xml 생성
│  │  │  └─ robots.ts
│  │  ├─ components/
│  │  ├─ data/camps.json          # 빌드용 스냅샷 (git 제외)
│  │  ├─ data/camps.sample.json   # CI·로컬용 샘플 스냅샷 (git 포함, 캠핑장 3~5개)
│  │  ├─ next.config.ts           # output: 'export'
│  │  └─ e2e/                     # Playwright
│  ├─ worker/                     # Cloudflare Worker (API + 정적 파일 서빙)
│  │  ├─ src/index.ts             # Hono 앱: /api/* 라우트
│  │  ├─ src/routes/camps.ts
│  │  ├─ test/
│  │  └─ wrangler.jsonc           # assets.directory = ../web/out
│  └─ app/                        # Vite + React + Capacitor
│     ├─ src/
│     ├─ capacitor.config.ts
│     └─ ios/  android/           # cap add 로 생성
├─ packages/
│  ├─ map-core/                   # OpenLayers 전담, React 의존 금지
│  ├─ api-client/                 # fetch 래퍼 + TanStack Query 훅
│  ├─ types/                      # zod 스키마 + 타입
│  ├─ db/                         # Drizzle 스키마, 쿼리 함수 (worker·jobs 전용. web은 import 금지)
│  │  ├─ src/schema.ts
│  │  ├─ src/queries.ts
│  │  ├─ src/client.ts            # neon(DATABASE_URL) → drizzle
│  │  ├─ drizzle.config.ts
│  │  └─ migrations/
│  ├─ ui/                         # 공용 컴포넌트 (BottomSheet, FilterChips)
│  └─ config/                     # tsconfig, biome, tailwind 프리셋
├─ jobs/
│  ├─ export-snapshot/            # Neon → apps/web/data/camps.json
│  └─ sync-gocamping/             # 고캠핑 → Neon 동기화
│     ├─ src/fetch.ts
│     ├─ src/transform.ts         # 원본 → camps 행 변환 (순수 함수)
│     ├─ src/upsert.ts
│     ├─ src/index.ts
│     └─ test/fixtures/
├─ .github/workflows/
│  ├─ ci.yml                      # PR/push: typecheck, lint, test, build
│  └─ daily.yml                   # cron: 동기화 → web 빌드 → wrangler deploy
├─ .env.example
├─ .nvmrc
├─ biome.json
├─ turbo.json
├─ pnpm-workspace.yaml
├─ CLAUDE.md                      # 하네스 규칙 (9장)
└─ PLAN.md                        # 이 문서
```

---

## 3. 환경 변수 / 비밀값

`.env.example`에 모두 정의한다. 실제 값의 위치:

| 이름 | 어디서 쓰나 | 값을 두는 곳 | 설명 |
|---|---|---|---|
| `DATABASE_URL` | worker, jobs | 로컬 `.env.local` / **Worker secret** (`wrangler secret put`) / GitHub Secrets | Neon 연결 문자열 (pooled) |
| `DATABASE_URL_UNPOOLED` | drizzle-kit | 로컬만 | 마이그레이션은 로컬에서 실행 |
| `GOCAMPING_SERVICE_KEY` | jobs | 로컬 / GitHub Secrets | 공공데이터포털 인증키 (디코딩 키) |
| `CLOUDFLARE_API_TOKEN` | GitHub Actions | GitHub Secrets | "Edit Cloudflare Workers" 템플릿으로 발급 |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions | GitHub Secrets | Cloudflare 대시보드 계정 ID |
| `NEXT_PUBLIC_SITE_URL` | web 빌드 | GitHub Actions env | `https://camp.taesunglab.com` (sitemap, canonical, OG) |
| `NEXT_PUBLIC_API_BASE_URL` | web, app | 배포 web은 빈 값(같은 도메인 `/api`), 로컬 web은 `http://localhost:8787`(wrangler dev), app은 `https://camp.taesunglab.com` | |
| `NEXT_PUBLIC_VWORLD_KEY` | web 빌드, app | GitHub Actions env | `camp.taesunglab.com`으로 발급 |
| `NEXT_PUBLIC_ADFIT_UNIT_*` | web 빌드 | GitHub Actions env | Phase 5. **하드코딩 금지** |
| `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` | web 빌드 | GitHub Actions env | 없으면 태그 미출력 |
| `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` | web 빌드 | GitHub Actions env | Cloudflare Web Analytics. 없으면 미출력 |

> 규칙
> - `NEXT_PUBLIC_*`는 **빌드 때 HTML/JS에 박힌다.** 값을 바꾸면 재빌드·재배포해야 반영된다.
> - 코드에 도메인을 하드코딩하지 않는다. 절대 URL은 `NEXT_PUBLIC_SITE_URL`에서 만든다.
> - `DATABASE_URL`은 브라우저 번들에 절대 들어가면 안 된다 (`NEXT_PUBLIC_` 접두사 금지).

---

## 4. 데이터 모델

### 4.1 원본: 고캠핑 API
- 엔드포인트(기본 목록): `https://apis.data.go.kr/B551011/GoCamping/basedList`
- 공통 파라미터: `serviceKey`, `MobileOS=ETC`, `MobileApp=modakpin`, `_type=json`, `numOfRows`, `pageNo`
- 증분 동기화: `syncList` (수정일 기준) — Phase 1 후반
- 주요 필드(예상, **T1-1에서 실제 응답으로 검증**): `contentId`, `facltNm`, `mapX`(경도), `mapY`(위도), `doNm`, `sigunguNm`, `addr1`, `induty`, `sbrsCl`(부대시설), `animalCmgCl`(반려동물), `operPdCl`(운영기간), `firstImageUrl`, `tel`, `homepage`, `lineIntro`, `intro`, `modifiedtime`

> 필드명이나 값 형식이 다르면 이 표와 `transform.ts`를 실제 응답에 맞춰 수정하고, 그 변경을 PLAN.md에도 반영한다.

### 4.2 camps 테이블 (Drizzle)

```ts
// packages/db/src/schema.ts
import { pgTable, serial, text, boolean, timestamp, jsonb, geometry, index } from "drizzle-orm/pg-core";

export const camps = pgTable("camps", {
  id: serial("id").primaryKey(),
  sourceId: text("source_id").notNull().unique(),     // contentId
  name: text("name").notNull(),
  sido: text("sido"),
  sigungu: text("sigungu"),
  addr: text("addr"),
  geom: geometry("geom", { type: "point", mode: "xy", srid: 4326 }).notNull(),
  types: text("types").array(),                        // induty 분해
  facilities: text("facilities").array(),              // sbrsCl 분해
  hasPower: boolean("has_power"),                      // facilities에 "전기" 포함 여부
  petAllowed: boolean("pet_allowed"),                  // animalCmgCl 해석
  winterOpen: boolean("winter_open"),                  // operPdCl에 "겨울" 포함 여부
  thumbnail: text("thumbnail"),
  tel: text("tel"),
  homepage: text("homepage"),
  intro: text("intro"),
  raw: jsonb("raw").notNull(),                         // 원본 보관
  sourceModifiedAt: timestamp("source_modified_at", { withTimezone: true }),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("camps_geom_idx").using("gist", t.geom),
  index("camps_sido_idx").on(t.sido),
]);
```

- 첫 마이그레이션 SQL 맨 앞에 `CREATE EXTENSION IF NOT EXISTS postgis;`를 수동으로 넣는다.
- 거리 계산은 `geom::geography`로 캐스팅해서 미터 단위로 한다.

### 4.3 공용 타입 (packages/types)

```ts
CampSummary = { id, name, lat, lng, sido, sigungu, types, hasPower, petAllowed, winterOpen, thumbnail }
CampDetail  = CampSummary & { addr, facilities, tel, homepage, intro }
CampFilter  = { power?: boolean; pet?: boolean; winter?: boolean; types?: string[] }
BBox        = { minLng, minLat, maxLng, maxLat }  // EPSG:4326
Snapshot    = { generatedAt: string; camps: CampDetail[] }  // apps/web/data/camps.json
```

---

## 5. API 명세 (apps/worker, Hono)

| 메서드 | 경로 | 쿼리 | 응답 | 비고 |
|---|---|---|---|---|
| GET | `/api/camps` | `bbox=minLng,minLat,maxLng,maxLat` + 필터 (`power`, `pet`, `winter`, `types`) | `{ items: CampSummary[], truncated: boolean }` | 최대 2000건, 초과 시 `truncated: true` |
| GET | `/api/camps/near` | `lat`, `lng`, `radiusKm`(≤200) + 필터 | `{ items: (CampSummary & { distanceKm })[] }` | 거리순, 최대 200건 |
| GET | `/api/camps/:id` | — | `CampDetail` | 404 처리 |
| GET | `/api/health` | — | `{ ok: true }` | 배포 확인용 |

공통 규칙:
- 입력은 zod로 검증, 실패 시 400 + 에러 메시지.
- 응답 헤더 `Cache-Control: public, max-age=300`(브라우저 캐시).
- **Worker 응답은 Workers Cache를 켜지 않는 한 엣지에 자동 캐시되지 않는다.** Worker 안에서 Cache API(`caches.default`)로 직접 캐시한다: 정규화된 URL을 키로 `match` → 없으면 DB 조회 후 `put`. 같은 쿼리의 DB 부하와 CPU를 줄인다.
  - **Workers Cache(`cache.enabled`)는 켜지 않는다.** 켜면 정적 파일 요청도 Worker 요청으로 집계될 수 있다 (T2-2에서 현재 문서로 재확인).
  - TTL은 `put`하는 응답의 `Cache-Control: s-maxage=3600`로 정한다. 브라우저용 `max-age=300`과 별도로 캐시용 응답 복사본에 붙인다.
  - Node 테스트에는 `caches`가 없다. 캐시 객체를 주입 가능하게 만들고 테스트에서는 가짜를 쓴다.
  - Cache API 적중은 커스텀 도메인에서만 믿을 수 있다. 로컬·workers.dev의 미적중은 정상.
  - 지도 이동 때 bbox 좌표를 **소수 셋째 자리로 반올림**해서 요청 → 캐시 적중률 상승 (api-client에서 처리).
- CORS 허용 오리진: `https://camp.taesunglab.com`, `capacitor://localhost`, `https://localhost`, `http://localhost:*`(개발). 그 외 거부.
- 핸들러는 가볍게: 쿼리 1회 + 변환만. 무거운 계산은 SQL에서.

### 5.1 정적 파일 + API를 한 Worker에서

```jsonc
// apps/worker/wrangler.jsonc (초안 — T2-2에서 실제 Wrangler 문서 기준으로 확정)
{
  "name": "modakpin",
  "main": "src/index.ts",
  "compatibility_date": "<작업일>",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "../web/out",
    "binding": "ASSETS",
    "not_found_handling": "404-page",
    "run_worker_first": ["/api/*"]
  },
  "routes": [{ "pattern": "camp.taesunglab.com", "custom_domain": true }]
}
```

- `/api/*`만 Worker 코드가 처리하고, 나머지는 정적 파일이 바로 응답한다.
- 위 설정 키 이름은 **작업 시점의 Wrangler 문서로 반드시 확인**한다. 다르면 문서에 맞추고 이 절을 갱신한다.
- 대안(위 방식이 안 될 때): API를 `api.taesunglab.com` Worker로 분리하고 CORS로 연결.

---

## 6. 태스크 목록

> 형식: `[ ]` 미완료 / `[~]` 사람 작업 대기(루프가 건너뜀) / `[x]` 완료. 각 태스크는 **하나의 커밋**. 완료 조건의 명령이 모두 통과해야 체크한다.
> **시작 전 필수**: 11장에서 `GOCAMPING_SERVICE_KEY` 발급, Neon 프로젝트, GitHub 저장소 3가지가 끝나 있어야 Phase 0~1을 막힘 없이 돈다.
> **DB 테스트 규칙**: DB가 필요한 테스트는 `test/db/`에 둔다. 일반 `pnpm test`는 `DATABASE_URL`이 없으면 이 폴더를 skip한다(CI는 DB 없이 녹색). Vitest는 `.env.local`을 자동으로 읽지 않으므로(`VITE_` 접두사만), 각 패키지에 `test:db` 스크립트(`node --env-file=../../.env.local ... vitest run test/db`)를 두고 **`DATABASE_URL`이 없으면 실패**시킨다. DB 태스크(T1-6, T2-1)의 완료 조건은 `test:db` 통과 + skip 0건이다.
> **필수 입력 규칙**: `.env.local`에 필요한 값(`GOCAMPING_SERVICE_KEY`, `DATABASE_URL`)이 없는 상태에서 T1-1, T1-3, T1-5, T1-6, T2-1을 만나면 지어내지 말고 `BLOCKED.md`에 "필요한 값"을 적고 종료한다.
> **E2E 규칙**: Playwright는 `/api/*`를 `page.route`로 목킹한다. 실서버에 의존하지 않는다. `webServer`는 `apps/web/out/`을 정적 서버로 띄우고(`next build` 후), CI에는 `playwright install --with-deps chromium` 단계를 넣는다.
> **브랜치 규칙**: 루프는 `develop`에서 일한다(origin 기본 브랜치는 `main`). push와 PR 병합은 사람이 한다. `gh`가 설치되지 않았으므로 CI 결과 확인도 사람이 한다.

### Phase 0 — 저장소 초기화

- [x] **T0-1 모노레포 골격**
  - 작업: pnpm workspace, Turborepo, `packages/config`(tsconfig/biome 공유), `.nvmrc`, `.env.example`(3장 전부), 루트 스크립트(`dev`, `build`, `typecheck`, `lint`, `test`)
    - **`.gitignore`**: `node_modules`, `.turbo`, `.next`, `out`, `.wrangler`, `.env*`(`.env.example` 제외), `.dev.vars`, `apps/web/data/camps.json`, `.token-optimizer/`
    - **`.gitattributes`**: `* text=auto eol=lf` (Windows `autocrlf=true`와 Biome `lineEnding: "lf"` 충돌 방지)
    - **Biome**: `files.includes`로 `.token-optimizer`, `.claude`, `*.md`(Biome이 표를 재정렬해 PLAN.md diff가 커짐), `out`, `.next`, `.turbo`, `.wrangler`, `node_modules` 제외. `vcs.enabled: true`, `vcs.clientKind: "git"`, `vcs.useIgnoreFile: true` (`biome check --staged`가 git 연동을 요구한다)
    - **커밋 전 검사 (사람·AI 공통, AI 판단이 아닌 실제 도구)**: `husky`를 루트 devDependency로 추가하고 `"prepare": "husky"` 스크립트를 둔다. `.husky/pre-commit`은 ① `pnpm exec biome check --staged --no-errors-on-unmatched` ② `pnpm typecheck` 를 순서대로 실행하고, 하나라도 실패하면 커밋이 막힌다. 테스트는 느리므로 훅에 넣지 않고 CI와 루프 완료 조건에서 돈다. `--no-verify`와 `HUSKY=0` 우회는 `.claude/settings.json`에서 AI에게 금지한다 (설치 방식은 현재 husky 문서로 확인)
    - **pnpm 12 빌드 스크립트 승인**: `pnpm-workspace.yaml`의 `allowBuilds`(또는 현재 문서의 동등 설정)에 `esbuild`, `workerd`, `sharp` 등을 미리 허용. 승인 안 하면 `pnpm install`이 `ERR_PNPM_IGNORED_BUILDS`로 실패하고, `pnpm approve-builds`는 대화형이라 루프가 못 쓴다. 새 의존성을 추가한 태스크가 이 목록도 갱신한다
    - **빈 패키지 통과**: 각 패키지 `test` 스크립트는 `vitest run --passWithNoTests`. 테스트·입력 파일이 아직 없어도 7장 공통 검증이 통과해야 한다
    - 로컬 env 위치: `jobs/*`와 `packages/db`는 루트 `.env.local`, `apps/worker`는 `apps/worker/.dev.vars`, `apps/web`은 `apps/web/.env.local`(`NEXT_PUBLIC_*`만). `.env.example`에 어느 값이 어느 파일에 가는지 적는다
  - 완료 조건: `pnpm install && pnpm typecheck && pnpm lint && pnpm test` 통과 (빈 패키지 포함), `git status`에 `.token-optimizer`·빌드 산출물이 안 보임, `.husky/pre-commit` 존재, 린트 오류가 있는 파일을 스테이징하고 `git commit`하면 막히는 것을 확인(확인 후 되돌림)
- [ ] **T0-2 CI**
  - 작업: `.github/workflows/ci.yml` — install → typecheck → lint → test → build (DB 없이 통과해야 함: 스냅샷이 없으면 `camps.sample.json`으로 빌드). 트리거는 `develop`, `main` push와 PR
  - 완료 조건: 워크플로 YAML 파싱 성공(node로 확인) + 워크플로의 각 명령이 로컬에서 통과. push 후 녹색 확인은 사람이 한다 (`gh` 미설치, 11장)
- [x] **T0-3 CLAUDE.md 작성** (루프 시작 전 사람과 함께 선작성 — 2026-12-17)
  - 작업: 9장 "하네스 규칙"을 CLAUDE.md로 옮김
  - 완료 조건: 파일 존재

### Phase 1 — 데이터 파이프라인

- [ ] **T1-1 고캠핑 응답 샘플 확보**
  - 작업: `basedList` 1페이지(numOfRows=10)를 호출해 `jobs/sync-gocamping/test/fixtures/basedList.sample.json`으로 저장. **응답을 그대로 저장한다. 손으로 쓰거나 기억으로 채우면 안 된다.** 4.1장 필드 표를 실제 값으로 검증·수정. 함께 확인: `numOfRows` 최대값(T1-5는 1000을 가정), 전체 `totalCount`, 개발계정 일일 호출 한도(공개 자료상 오퍼레이션당 1,000회/일).
  - 완료 조건: fixture 파일 존재, `response.header.resultCode`가 성공 코드, `totalCount > 0`, PLAN.md 4.1 갱신(`numOfRows` 최대값 기록)
- [ ] **T1-2 packages/types**
  - 작업: 4.3장 타입을 zod 스키마로 정의하고 export
  - 완료 조건: `pnpm --filter @modakpin/types test` 통과
- [ ] **T1-3 packages/db 스키마 + 마이그레이션 + 클라이언트**
  - 작업: 4.2장 스키마, drizzle.config, 첫 마이그레이션(PostGIS 확장 포함), `client.ts`(`@neondatabase/serverless` HTTP 드라이버 + drizzle, `DATABASE_URL`을 인자로 받음 — `process.env` 직접 접근 금지, Worker에서는 `env`로 주입). Drizzle 문서상 확장 생성 기능이 없으므로 `CREATE EXTENSION IF NOT EXISTS postgis;`는 첫 마이그레이션 SQL에 수동으로 넣는다. `extensionsFilters: ['postgis']`는 introspect/push용이라 `generate`·`migrate`에는 필요 없다. 마이그레이션은 `DATABASE_URL_UNPOOLED`로 실행. Neon 무료는 5분 유휴 후 일시정지(첫 요청 지연), 프로젝트당 1GB·100 CU-hours·전송 5GB — `raw` jsonb 보관은 약 3,100행이라 문제없다
  - 완료 조건: `pnpm --filter @modakpin/db db:migrate` 성공, `camps` 테이블과 gist 인덱스 확인
- [ ] **T1-4 transform (순수 함수)**
  - 작업: 원본 item → camps 행. `mapX/mapY` 숫자 변환, 좌표 누락·(0,0) 제외, `sbrsCl`/`induty` 쉼표 분해, `hasPower`/`petAllowed`/`winterOpen` 파생
  - 완료 조건: fixture 기반 Vitest 통과 (파생 필드 케이스 각 1개 이상)
- [ ] **T1-5 fetch + upsert + 실행 진입점**
  - 작업: 전 페이지 순회(페이지당 1000건, 실패 시 3회 재시도 + 지수 백오프), `source_id` 기준 upsert(배치 500), **이번 동기화에 없는 캠핑장은 삭제**(폐업·정보 삭제 반영). 단, 받아온 건수가 직전 DB 건수의 90% 미만이면 API 오류로 보고 삭제를 건너뛰고 경고만 남긴다. 결과 로그(총건수/신규/갱신/삭제/스킵)
  - 완료 조건: `pnpm --filter @modakpin/sync-gocamping start` 로컬 성공, `select count(*) from camps`가 totalCount와 ±(스킵 건수) 이내
- [ ] **T1-6 빌드용 스냅샷 내보내기**
  - 작업: `packages/db`에 `listAllCamps(db)`(T2-1에서 이동, `raw`·`geom` 원본 제외하고 lat/lng 포함 컬럼만 선택)를 만들고, `jobs/export-snapshot`이 이를 쿼리 1번으로 읽어 `Snapshot` 형태(4.3장, `id`·`lat`·`lng` 포함)로 저장(zod 검증). 출력 경로는 인자로 받는다(기본 `apps/web/data/camps.json`). `camps.sample.json`은 T1-1 fixture를 T1-4 transform에 넣고 행→`CampDetail`로 바꿔 `jobs/export-snapshot/test/fixtures/camps.sample.json`에 만든다. **`apps/web`은 아직 없으므로 건드리지 않는다. web의 `prebuild`(없으면 샘플 복사)와 샘플 배치는 T4-0에서 한다.**
  - 완료 조건: `test:db` 통과(DB 있을 때 스냅샷의 camps 수 = DB 행 수, skip 0건), 샘플 스냅샷이 zod 검증을 통과하는 단위 테스트

### Phase 2 — 쿼리 & API Worker

- [ ] **T2-1 db 쿼리 함수**
  - 작업: `findCampsInBBox(db, bbox, filter, limit)`, `findCampsNear(db, lat, lng, radiusKm, filter, limit)`, `getCampById(db, id)` — PostGIS `&&` + `ST_MakeEnvelope`, `ST_DWithin(geom::geography, ...)`, `ST_Distance` (`listAllCamps`는 T1-6에서 만든다)
  - 완료 조건: `pnpm --filter @modakpin/db test:db` 통과, skip 0건 (서울 bbox 결과 > 0, 반경 결과 거리순). 일반 `pnpm test`는 DB 없으면 skip (CI용)
- [ ] **T2-2 apps/worker (Hono + Wrangler)**
  - 작업: 5장 API 4종, zod 검증, 캐시 헤더 + Cache API 캐시, CORS(`http://localhost:*`는 문자열 매칭이 안 되므로 함수/정규식으로 origin 검사). `wrangler.jsonc`는 5.1 초안을 **현재 Wrangler 문서로 확인 후** 확정. `DATABASE_URL`은 `env`에서 읽음. 5장 캐시 규칙(Workers Cache 끄기, `s-maxage`, 캐시 주입)을 따른다. `/api/*` 밖의 요청이 Worker에 오면 Hono 기본 404 대신 `c.env.ASSETS.fetch(c.req.raw)`로 넘긴다. **무료 플랜 CPU 10ms**: 2000건 응답에서 zod 파싱이 병목이면 응답 검증은 테스트에서만 하고 런타임은 SQL 컬럼 선택으로 형태를 보장한다. 이때 CPU 사용량을 `wrangler dev` 로그나 로컬 측정으로 한 번 기록한다.
  - `apps/web/out`은 T4-0 전에는 없다. 그래서 `wrangler dev`와 `wrangler deploy --dry-run`을 돌리기 전에 `mkdir -p apps/web/out`(git에서 무시됨)을 먼저 실행한다. 이 명령은 코드가 아니라 검증 절차다.
  - 완료 조건: Hono `app.request()` 테스트(정상/400/404/CORS 거부/ASSETS 위임) 통과, `mkdir -p apps/web/out && pnpm --filter @modakpin/worker exec wrangler deploy --dry-run` 성공
- [ ] **T2-3 packages/api-client**
  - 작업: `createApiClient(baseUrl)` + `useCampsInBBox`(bbox 소수 셋째 자리 반올림), `useCampsNear`, `useCamp` 훅
  - 완료 조건: 타입체크 통과, 목킹 단위 테스트 통과

### Phase 3 — 지도 (map-core)

- [ ] **T3-1 createMap + basemap**
  - 작업: `createMap(target, { center, zoom })`, VWorld WMTS(키 없으면 OSM 폴백), 초기 중심 = 대한민국 전체
  - 완료 조건: 단위 테스트(키 유무에 따른 소스 선택) 통과
- [ ] **T3-2 campLayer (클러스터)**
  - 작업: `setCamps(CampSummary[])`, Cluster 소스(distance 40px), 클러스터 원+숫자 스타일, 단일 마커(전기 가능 여부로 색 구분)
  - 완료 조건: 단위 테스트 — 피처 개수, 좌표 변환(EPSG:4326 → 3857)
- [ ] **T3-3 이벤트 API**
  - 작업: `onMoveEnd(cb(bbox))`(디바운스 300ms), `onSelectCamp(cb(id))`, 클러스터 클릭 시 확대, `flyTo`, `fitToCamps`
  - 완료 조건: 단위 테스트 통과
- [ ] **T3-4 영역 그리기 (원형 반경)**
  - 작업: `startCircleDraw(cb({ lat, lng, radiusKm }))`, `clearDraw()`
  - 완료 조건: 단위 테스트 통과

> map-core 규칙: `react`를 import하지 않는다. DOM 엘리먼트와 콜백만 다룬다.

### Phase 4 — 웹 화면 (apps/web, 정적 내보내기)

- [ ] **T4-0 Next.js 앱 골격**
  - 작업: `apps/web` 생성, `next.config.ts`에 `output: 'export'`, `images.unoptimized: true`, **`trailingSlash: true` 확정**(출력이 `out/<경로>/index.html`이 되어 T5-1·T5-8 완료 조건과 맞고, Cloudflare `html_handling` 기본값과도 맞는다. 절대 URL은 `NEXT_PUBLIC_SITE_URL` 뒤에 `/`를 붙이는 헬퍼 하나로 만들어 sitemap·canonical·OG·JSON-LD가 같이 쓴다. 안 그러면 모든 URL이 307을 한 번 거친다). `create-next-app` 기본값 중 `output: 'export'`와 충돌하는 것(Cache Components, 부분 프리페치 등 실험 옵션)과 ESLint는 끄고 Biome만 쓴다(현재 Next 문서로 확인). `apps/web/data/camps.sample.json` 배치(T1-6 샘플 복사)와 `prebuild`(`data/camps.json`이 없으면 샘플 복사) 추가. 0.1 브랜드 기준으로 기본 메타데이터·파비콘 자리·Tailwind 색 토큰(주황/남색) 설정, 푸터에 데이터 출처 표기. 서버 전용 기능 금지 규칙은 CLAUDE.md 규칙 9에 이미 있다(`sitemap.ts`·`robots.ts`는 예외, `export const dynamic = 'force-static'` 필요). 정적 내보내기에서 지도 컴포넌트의 `next/dynamic` `ssr: false`는 Client Component 안에서만 쓸 수 있고, `useSearchParams`(T4-2)는 `Suspense` 안에서만 쓴다. Windows에서 만든 `out/`은 쓰지 말고 배포용 빌드는 Linux CI에서만 한다.
  - 완료 조건: `pnpm --filter @modakpin/web build` 후 `apps/web/out/index.html` 존재
- [ ] **T4-1 메인 지도 페이지**
  - 작업: 지도 컴포넌트를 클라이언트 전용으로 로드, moveend → `/api/camps` → `setCamps`. 로컬 개발은 `wrangler dev`(worker, 8787)와 `next dev`(web)를 함께 띄우고 `NEXT_PUBLIC_API_BASE_URL=http://localhost:8787`로 호출 (정적 내보내기에서는 rewrites 프록시를 쓰지 않음). 루트 `pnpm dev`가 둘을 같이 실행
  - 완료 조건: Playwright — 지도 캔버스 렌더, `/api/camps` 호출 확인
- [ ] **T4-2 필터칩 + URL 동기화**
  - 작업: 전기/반려견/동계/유형 필터, 상태를 쿼리스트링에 반영
  - 완료 조건: Playwright — 필터 클릭 시 URL과 요청 파라미터 변경
- [ ] **T4-3 바텀시트 상세**
  - 작업: 마커 선택 시 요약 시트, "자세히" 링크(`/camp/[id]`, 페이지는 T5-1에서 생성)
  - 완료 조건: Playwright — 마커 클릭 → 시트 표시, 링크 href 확인 (이동 검증은 T5-1 이후)
- [ ] **T4-4 반경 검색 UI**
  - 작업: "내 위치"(Geolocation), "반경 그리기" → `/api/camps/near` → 거리순 리스트
  - 완료 조건: Playwright(geolocation 목킹) 통과
- [ ] **T4-5 이름·지역 검색**
  - 작업: 빌드 전(`prebuild`)에 스냅샷에서 가벼운 검색 인덱스(`apps/web/public/search-index.json`: id, 이름, 시도, 시군구, 좌표)를 생성한다. `out/`은 `next build`가 다시 만들므로 `out/`에 직접 쓰지 않고 `public/`을 거쳐 복사되게 한다(`public/search-index.json`은 gitignore). 검색창에서 캠핑장 이름·지역으로 찾고 선택 시 지도 이동. 클라이언트에서만 동작(API 호출 없음)
  - 완료 조건: Playwright — 이름 일부 입력 시 결과 표시, 선택하면 해당 위치로 지도 이동
- [ ] **T4-6 모바일 우선 레이아웃**
  - 작업: 360px 기준, 터치 타깃 44px 이상, safe-area 대응
  - 완료 조건: Playwright 360px 뷰포트에서 주요 버튼 크기 44px 이상, 가로 스크롤 없음

### Phase 5 — SEO, 배포 & 수익화

- [ ] **T5-1 상세 페이지 정적 생성**
  - 작업: `/camp/[id]` — `generateStaticParams`로 스냅샷(`data/camps.json`)의 전 캠핑장 생성, `dynamicParams = false`, 메타데이터(title/description/OG, 0.1 표기 규칙), JSON-LD(`Campground`), 데이터 출처 표기, 정적 미니맵(지연 로드)
  - 완료 조건: 빌드 결과 `out/camp/<id>/index.html`에 title·JSON-LD 포함
- [ ] **T5-2 지역 페이지 + sitemap + robots**
  - 작업: `/region/[sido]` 정적 생성, `sitemap.ts`(전 캠핑장 + 지역), `robots.ts` — 모두 스냅샷에서 읽음
  - 완료 조건: `out/sitemap.xml`에 캠핑장 URL 포함
- [ ] **T5-3 정적 파일 한도 점검**
  - 작업: `out/` 파일 수·최대 파일 크기 집계 스크립트(`scripts/check-assets.ts`). Workers 정적 파일 한도(파일 수, 파일당 크기)를 **현재 Cloudflare 문서로 확인**해서 기준값으로 사용. 초과 위험 시 대응안(지역 페이지 묶기 등)을 10장에 기록
  - **확인된 한도(2026-12-17, Cloudflare Limits 문서)**: 정적 파일 수 Free 20,000 / Paid 100,000, 파일당 25 MiB, 무료 CPU 10ms, 무료 요청 100,000/일.
  - **위험**: Next 정적 내보내기는 페이지당 파일이 여러 개(HTML + RSC 페이로드 등, 약 5개 추정 — T5-1 빌드로 실측). 고캠핑은 약 3,100곳(공개 자료) → 약 15,500+개로 한도의 약 78%. 샘플 스냅샷(3~5곳)으로는 이 위험이 보이지 않는다.
  - 작업 추가: 스크립트는 `out/` 실측과 함께 **실제 스냅샷 캠핑장 수 × 페이지당 파일 수**로 예상치를 출력한다. 사용률이 90%를 넘으면 실패한다. `daily.yml`은 `wrangler deploy` 직전에 같은 점검을 돌린다. 대응안은 ① Workers Paid($5/월, 100,000개) ② 페이지당 출력 파일 수 줄이기(Next 설정 확인) 순서로 10장에 기록
  - 완료 조건: 스크립트가 CI에서 실행되고 한도 대비 사용률과 예상 사용률 출력
- [ ] **T5-4 일일 동기화 + 배포 워크플로**
  - 작업: `.github/workflows/daily.yml` — `schedule: '0 19 * * *'`(UTC = 04:00 KST) + `workflow_dispatch` + main push 시에도 배포(push 때는 sync 생략, 단 export-snapshot은 `DATABASE_URL`이 필요하므로 실행). 순서: sync → export-snapshot → `pnpm --filter @modakpin/web build` → 파일 수 점검(T5-3) → `wrangler deploy`. `concurrency` 그룹을 두어 스케줄과 push 배포가 겹치지 않게 한다. `cloudflare/wrangler-action`은 현재 v4(문서로 재확인), pnpm 모노레포에서는 `packageManager: pnpm`을 지정하고 `wranglerVersion`은 생략(워크스페이스 devDependency 사용). 동기화 실패 시 배포 중단. 스케줄은 지연·누락될 수 있다(GitHub 안내)
  - 완료 조건: YAML 파싱 성공(node로 확인) + 각 단계 명령이 로컬에서 동작. 실제 실행은 Secrets가 필요하므로 T5-5에서 확인
- [~] **T5-5 첫 배포 + 도메인 연결 (사람 작업)**
  - `wrangler secret put DATABASE_URL` (worker)
  - GitHub Secrets 입력: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL`, `GOCAMPING_SERVICE_KEY`
  - workflow_dispatch로 `daily.yml` 수동 실행 → 성공 확인(T5-4 완료 조건의 실제 검증), Cloudflare 대시보드 Workers에 `modakpin` 생성 확인
  - 커스텀 도메인: `wrangler.jsonc`의 `custom_domain` 라우트로 자동 연결되거나, 대시보드 Worker → 설정 → 도메인 → `camp.taesunglab.com` 추가
    - **DNS 레코드를 손으로 만들지 않는다.** Cloudflare가 자동 생성하며 프록시(주황 구름)가 켜진 상태가 정상. 미리 `camp` 레코드를 만들어두면 충돌하니 만들지 말 것
  - (선택) 브랜드 주소 리다이렉트: Cloudflare에서 `modakpin.taesunglab.com` → `https://camp.taesunglab.com` 301 리다이렉트 규칙 추가 (이름만 듣고 주소를 직접 치는 사람용). 리다이렉트 규칙은 **프록시(주황 구름)가 켜진 DNS 레코드**가 있어야 동작하므로 `modakpin` 레코드(예: AAAA `100::`, 프록시 켬)를 먼저 만든다
  - 완료 조건: `https://camp.taesunglab.com` 지도 동작, `/api/health` 200
- [~] **T5-6 검색 등록 (사람 작업)**
  - 구글 서치콘솔: `taesunglab.com` 도메인 속성이 이미 있음 → Sitemaps에 `https://camp.taesunglab.com/sitemap.xml` 제출만
  - 네이버 서치어드바이저: `https://camp.taesunglab.com` 별도 등록 → HTML 파일 방식(파일을 `apps/web/public/`에 넣고 재배포) 또는 메타태그(`NEXT_PUBLIC_NAVER_SITE_VERIFICATION`) → sitemap 제출
  - 완료 조건: 두 곳 sitemap 상태 "성공"
- [ ] **T5-7 광고/제휴 슬롯**
  - 작업: `AdSlot` 컴포넌트(애드핏), 상세 하단 "추천 캠핑용품" 제휴 링크 영역, 제휴 고지 문구
  - 완료 조건: 환경변수 없을 때 슬롯 미렌더(빌드 에러 없음)
- [ ] **T5-8 개인정보처리방침 + 이용 안내 페이지**
  - 작업: `/privacy` 정적 페이지 — 위치 정보(내 위치 버튼, 브라우저에서만 사용하고 서버에 저장하지 않음), 광고(애드핏 쿠키), 제휴 링크, 문의처 `contact@taesunglab.com`. 푸터에 링크. **앱 스토어 심사에서 이 URL을 요구함**
  - 완료 조건: `out/privacy/index.html` 존재, 모든 페이지 푸터에 링크
- [ ] **T5-9 방문 통계**
  - 작업: Cloudflare Web Analytics(쿠키 없음, 무료) 스크립트를 토큰 환경변수(`NEXT_PUBLIC_CF_ANALYTICS_TOKEN`)로 삽입. 값 없으면 미출력. 개인정보처리방침에 한 줄 추가
  - 완료 조건: 환경변수 있을 때만 스크립트가 HTML에 포함
- [~] **T5-10 애드핏 매체 등록 (사람 작업)**
  - 카카오 애드핏 → 매체 추가 → 매체명 `모닥핀`, 고유값 `https://camp.taesunglab.com` (**등록 후 URL 수정 불가 → 반드시 최종 도메인으로**)
  - 승인 후 광고단위 생성 → ID를 GitHub Actions env `NEXT_PUBLIC_ADFIT_UNIT_*`에 입력 → 재배포
  - 완료 조건: 프로덕션에서 광고 노출

### Phase 6 — 앱 (Capacitor) — 웹 출시 후

> **선행: T5-5가 `[x]`여야 한다.** 아니면 루프는 Phase 6에 들어가지 않고 종료한다 (T6-1·T6-4가 배포된 API를 전제로 한다).
> 이 PC에는 Android SDK·Java가 없고 iOS 빌드는 macOS가 필요하다. 에뮬레이터·실기기 확인은 루프가 못 하므로 `[~]`로 둔다.

- [ ] **T6-1 apps/app 생성**
  - 작업: Vite + React, `map-core`·`api-client`·`ui` 재사용, `https://camp.taesunglab.com/api` 호출
  - 완료 조건: `pnpm --filter @modakpin/app build` 성공, 브라우저에서 지도 동작
- [ ] **T6-2 Capacitor 연동**
  - 작업: `capacitor.config.ts`에 `appId: com.taesunglab.modakpin`, `appName: 모닥핀`. `cap add android`(`cap add ios`는 macOS에서만 가능하므로 T6-7에서 사람이), Geolocation 플러그인, 스플래시/아이콘(0.1 아이콘 콘셉트)
  - 완료 조건: `pnpm --filter @modakpin/app exec cap sync android` 성공, `android/` 프로젝트 생성. 에뮬레이터 동작은 T6-4에서 사람이 확인
- [ ] **T6-3 앱 전용 기능 (심사 대비)**
  - 작업: 즐겨찾기(Preferences 플러그인, 로컬 저장), 최근 본 캠핑장
  - 완료 조건: Preferences를 목킹한 단위 테스트 — 저장 후 새로 불러와도 즐겨찾기 유지
- [~] **T6-4 에뮬레이터·실기기 확인 (사람 작업)**
  - 에뮬레이터에서 지도 + 내 위치 동작 확인 (T6-2)
  - 웹뷰 오리진(`capacitor://localhost`, `https://localhost`)에서 VWorld 키 동작 확인, 안 되면 앱은 OSM 폴백. 결과를 10장에 기록
  - 앱 웹뷰에서 `/api/*` 호출이 CORS로 막히지 않는지 확인, 막히면 Worker 허용 오리진 수정 (CORS 허용 오리진 단위 테스트는 T2-2에서 이미 한다)
  - 완료 조건: 위 세 가지 결과를 10장에 기록
- [ ] **T6-6 스토어 등록 자료 준비**
  - 작업: 앱 아이콘·스플래시 원본, 스토어 스크린샷(폰 사이즈별), 앱 설명문, 위치 권한 사용 문구(iOS `NSLocationWhenInUseUsageDescription`, Android 권한 설명), 개인정보처리방침 URL(`/privacy`), 버전 규칙(웹과 별도, `apps/app/package.json` 기준)
  - 완료 조건: `apps/app/store/` 폴더에 자료와 체크리스트 정리
- [~] **T6-7 스토어 출시 (사람 작업)**
  - Google Play: 개발자 계정 등록(1회 등록비) → 내부 테스트 → 비공개 테스트 요건 확인 → 프로덕션 신청
  - App Store: Apple Developer Program 가입(연회비) → Mac + Xcode로 빌드 → TestFlight → 심사 제출
  - 등록비·연회비·테스트 요건은 **신청 시점 공식 안내로 확인** (자주 바뀜)
  - 완료 조건: 두 스토어 중 최소 하나에 출시

---

## 7. 공통 검증 명령

모든 태스크 완료 시 아래가 통과해야 한다.

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

추가로:

```bash
pnpm --filter @modakpin/web e2e                              # E2E가 있는 태스크
pnpm --filter @modakpin/worker exec wrangler deploy --dry-run # worker를 건드린 태스크
```

---

## 8. 품질 기준

- TypeScript `strict`, `any` 금지(불가피하면 주석으로 사유).
- `packages/db`는 worker·jobs에서만 import. **web은 import 금지** (스냅샷 JSON과 API만 사용).
- Worker 핸들러 CPU 사용 최소화 (무료 플랜 요청당 10ms). 루프 안에서 큰 배열 정렬·가공 금지 → SQL로.
- API 응답은 항상 zod 스키마를 통과한 값만 반환.
- 지도에 한 번에 올리는 포인트는 최대 2000개, 그 이상은 `truncated` 안내.
- 이미지: 고캠핑 원본 URL 사용, `next/image`는 `unoptimized` (정적 내보내기).
- 접근성: 버튼에 `aria-label`, 지도 외에 리스트 뷰 제공.

---

## 9. 하네스 / 루프 규칙

루프 규칙 원문은 **[CLAUDE.md](CLAUDE.md)** 에 있다 (모든 agent에 자동 주입됨). 규칙을 바꿀 땐 CLAUDE.md만 고친다. 무인 권한은 `.claude/settings.json`(허용: pnpm·node·git add/commit, 금지: `.env*` 읽기, `git push`, `reset --hard`).

**루프 구동 방식 (권장)**: 태스크마다 새 세션을 여는 헤드리스 실행. `/loop`은 터미널이 열려 있어야 하고 한 세션에 컨텍스트가 계속 쌓인다. 예(반복 사이에 `BLOCKED.md`와 HEAD 변화를 확인해 진전이 없으면 멈춘다):

```bash
while [ ! -f BLOCKED.md ] && grep -q '^- \[ \]' PLAN.md; do
  before=$(git rev-parse HEAD)
  claude -p "CLAUDE.md 루프 규칙대로 다음 태스크 1개를 처리해" --model sonnet --permission-mode acceptEdits --max-turns 200 --max-budget-usd 5
  [ "$(git rev-parse HEAD)" = "$before" ] && break
done
```

옵션 이름(`--max-turns`, `--max-budget-usd` 등)은 실행 전에 `claude --help`로 확인한다. 스크립트 파일(`scripts/run-loop.sh`)은 루프 첫 실행 직전에 만든다.

### 9.1 에이전트 역할 분담

main이 상태(PLAN.md, git)를 독점하고, sub agent는 격리된 컨텍스트에서 일하고 결과만 돌려준다.

| 역할 | 수 | 하는 일 | 하지 않는 일 |
|---|---|---|---|
| **main** | 1 | 다음 `[ ]` 선택, 관련 장 읽기, 위임 범위 결정, 완료 조건·7장 검증 실행, 체크박스 갱신, 커밋, `BLOCKED.md`, 사람 작업 체크리스트 출력 | 큰 구현 코드 직접 작성 |
| **researcher** (`.claude/agents/researcher.md`) | 필요 시 | Wrangler·Cloudflare 한도 문서(T2-2, T5-3), 고캠핑 실제 응답 분석(T1-1), 라이브러리 API 확인. 메모는 `docs/research/`에만 | 코드·설정 수정 |
| **implementer** | 태스크당 1 | 한 태스크의 코드·테스트 작성. 수정 경로는 해당 태스크 패키지로 제한 | PLAN.md 수정, 커밋, 범위 밖 수정 |
| **verifier** (새 컨텍스트) | 태스크당 1 | 완료 조건과 7장 명령 재실행, diff가 범위 안인지, 8장 품질 기준(`any`, web의 db import 등) 위반 여부 검토 | 코드 수정 |

흐름: main 선택 → (researcher) → implementer → verifier → main이 통과 시 체크+커밋, 실패 시 implementer에 재위임(3회 초과 시 `BLOCKED.md`).

**모델 배정** (subagent는 `.claude/agents/*.md`의 `model:` 필드, main은 루프 실행 시 `claude --model`로 지정)

| 역할 | 모델 | 이유 |
|---|---|---|
| main | `sonnet` (Sonnet 5.5) | 태스크 선택·명령 실행·커밋은 판단이 크지 않음 |
| researcher | `haiku` (Haiku 5.5) | 문서 읽고 요약만. 틀려도 verifier와 완료 조건에서 걸림 |
| implementer | `sonnet` | 코드 작성의 기본값 |
| verifier | `sonnet` | 실수를 잡는 역할이라 haiku로 낮추지 않음 |
| 승격 | `opus` (Opus 5.5) | **같은 실패 2회째에만** implementer를 opus로 1회 재시도. 그래도 실패하면 `BLOCKED.md` |

- Fable 5.2는 쓰지 않는다. 이 계획의 태스크는 범위가 좁고 완료 조건으로 검증되므로 최상위 모델이 필요 없다.
- 상시 opus 사용 금지. 승격은 main이 판단하고 커밋 메시지에 `(opus)`로 남긴다.

**스킬 배정** (설치된 플러그인 스킬을 쓴다. subagent는 `.claude/agents/*.md`의 `skills:` 필드로 미리 넣는다)

| 역할 / 상황 | 스킬 |
|---|---|
| 모든 역할 | `ponytail:ponytail` (최소 변경), `caveman:caveman` (사용자 보고는 짧게) |
| researcher | `mattpocock-skills:research` (1차 출처 확인 후 메모) |
| implementer | `mattpocock-skills:tdd` (테스트 먼저), 버그 시 `mattpocock-skills:diagnosing-bugs` |
| implementer — Phase 4 UI | `frontend-design:frontend-design`, `ui-ux-pro-max:ui-ux-pro-max` |
| implementer — T6-2 아이콘·스플래시 | `ui-ux-pro-max:design` |
| verifier | `ponytail:ponytail-review` (범위·과잉 코드 점검) |
| main — `[~]` 사람 작업 | `mattpocock-skills:wizard` (사람이 따라 할 체크리스트 스크립트) |
| main — 루프 구동 | `loop` 스킬 또는 `claude -p` 스크립트 (루프 방식 확정 시 기록) |

- 기획자·PM·리더·DB 담당 같은 **직군별 에이전트는 두지 않는다.** 기획은 이 문서(PLAN.md), 일정·우선순위는 태스크 순서와 main이 맡고, DB·지도 같은 전문 영역은 태스크 단위로 implementer에 범위를 좁혀 위임한다.
- 병렬 실행은 루프가 안정된 뒤에만. 패키지가 겹치지 않는 구간(T1-3~T1-6 db/jobs, T3 map-core)을 git worktree로 나누고, 체크·커밋은 main만 한다.

---

## 10. 결정 기록 / 메모

| 날짜 | 내용 |
|---|---|
| 2026-12-15 | DB: Supabase 대신 Neon 선택 (무료 플랜 일시정지 회피, PostGIS 지원) |
| 2026-12-15 | 지도: OpenLayers 선택 (2D, 공공 GIS 호환, Capacitor 재사용 가능) |
| 2026-12-15 | 도메인: `taesunglab.com` 구매 (Cloudflare Registrar). 캠핑장 지도(현 모닥핀) = `camp.taesunglab.com` |
| 2026-12-15 | 애드핏 매체 URL은 등록 후 수정 불가 → 최종 도메인 확정 후 등록 |
| 2026-12-15 | 구글 서치콘솔은 `taesunglab.com` 도메인 속성(TXT 인증)으로 모든 서브도메인 커버 — 인증 완료 |
| 2026-12-16 | Cloudflare Worker 커스텀 도메인은 DNS 레코드 자동 생성 + 프록시 켜짐이 정상 |
| 2026-12-16 | **호스팅: Cloudflare Workers로 확정.** 무료 $0 / 유료 월 $5로 상업 서비스 운영 가능, 도메인도 이미 Cloudflare. 무료 플랜 CPU 10ms 제한 때문에 Next.js는 정적 내보내기, API는 Hono Worker로 분리. vinext(베타)·OpenNext는 쓰지 않음 |
| 2026-12-16 | web은 DB 대신 빌드 직전 JSON 스냅샷을 읽는다 (페이지 수천 개 빌드 시 DB 조회 1번, CI는 DB 없이 빌드 가능) |
| 2026-12-17 | 서비스 이름: **모닥핀 (Modakpin)**. "캠핑맵"·"캠핑지도"는 기존 서비스와 겹치고, "텐트핀"은 일반 용품명이라 검색에서 묻힘 → 사전에 없는 조합어 선택. 검색상 같은 이름의 서비스 없음 (상표 확인은 11장) |
| 2026-12-17 | 로그인은 MVP에 넣지 않는다. 필요해지면 Neon 유지 + Better Auth 등으로 추가 (`users` 테이블 신설, `camps`는 영향 없음). 앱에 소셜 로그인을 넣을 땐 Apple 로그인 요구 여부 확인 |
| 2026-12-17 | 최종 점검: 빈 스냅샷 빌드 실패 대비 샘플 스냅샷, Worker 캐시는 Cache API, 사라진 캠핑장 삭제 처리, 이름·지역 검색과 방문 통계 추가 |
| 2026-12-17 | 하네스: main(상태·커밋 독점) + researcher/implementer/verifier sub agent. 직군별 에이전트(기획·PM·DB 등)는 두지 않음. `[~]` 사람 대기 상태 추가, DB 테스트는 `DATABASE_URL` 없으면 skip, E2E는 API 목킹 |
| 2026-12-17 | 루프 준비 점검(3 리뷰어 중 data는 한도 초과로 실패 → 핵심만 직접 확인; 반박 검증 단계는 실행 못 함, 반영한 항목은 근거를 직접 읽고 판단): `[~]` 건너뛰기 규칙 통일, DB 테스트 `test:db` 분리, `trailingSlash: true` 확정, 정적 파일 한도(Free 20,000개) 사전 점검, Phase 6 선행 T5-5, 에뮬레이터 확인은 사람 작업(T6-4), T1-6에서 web 의존 제거, pnpm 12 `allowBuilds`, `.gitignore`/Biome 제외/`.gitattributes` 추가 |
| 2026-12-17 | 확인한 외부 사실: Workers 정적 파일 Free 20,000 / Paid 100,000, 파일당 25 MiB, Free CPU 10ms, 요청 100,000/일 (developers.cloudflare.com Limits). Neon Free 1GB·100 CU-hours·유휴 5분 일시정지·전송 5GB. 고캠핑 개발계정 약 1,000회/일(비공식 자료, T1-1에서 확인), 캠핑장 약 3,100곳 |
| | |

## 11. 착수 전 사람이 할 일

> **루프 시작 전 최소 필수**: 고캠핑 활용신청(키), Neon 프로젝트(연결 문자열), GitHub 저장소. 나머지는 해당 Phase 전까지.

- [ ] 공공데이터포털에서 "한국관광공사_고캠핑 정보" 활용신청 → `GOCAMPING_SERVICE_KEY`
- [ ] 고캠핑 데이터 이용허락 범위(공공누리 유형, 상업적 이용 가능 여부) 확인
- [ ] Neon 가입 → 프로젝트 생성(리전: 가까운 아시아 리전) → 연결 문자열 2종
- [ ] VWorld 오픈API 키 발급 — 서비스 URL `https://camp.taesunglab.com` 등록 (개발용 `localhost`도 가능하면 추가)
- [ ] Cloudflare API 토큰 발급 — 대시보드 → 내 프로필 → API 토큰 → "Edit Cloudflare Workers" 템플릿. 계정 ID도 복사
- [ ] GitHub 저장소 생성 + Secrets 등록 (3장 "GitHub Secrets" 항목 전부). Actions 무료 시간: 공개 저장소는 무제한, 비공개는 월 한도 있음 → 매일 빌드 시간이 길어지면 확인
- [x] 서비스 이름 결정: 모닥핀 (Modakpin) — 2026-12-17
- [ ] **키프리스(kipris.or.kr) 상표 검색**: "모닥핀", "MODAKPIN" — 9류(앱·소프트웨어), 39류(여행 안내), 42류(웹서비스) 중심. 등록된 상표가 있으면 이름 재검토
- [ ] 앱스토어·플레이스토어에서 "모닥핀" 검색 (같은 이름 앱 없는지)
- [ ] 인스타그램 `@modakpin` 계정 선점 (홍보용)
- [ ] (선택) `modakpin.com` 도메인 구매 여부 결정 — 서비스가 커질 때 전용 주소로 옮길 수 있게. 지금은 `camp.taesunglab.com`으로 충분
- [ ] **GitHub CLI 설치 + 로그인** (`winget install GitHub.cli` → `gh auth login`) — 루프가 push 후 CI 결과를 읽으려면 필요. 없으면 CI 확인은 사람이 한다
- [ ] 루프 시작 전 현재 변경(PLAN.md, CLAUDE.md, `.claude/`)을 `develop`에 커밋하고, 처음 한 번 `git push`로 인증 확인 (인증 창이 뜨면 루프가 멈춘다)
- [ ] (앱 단계 전) iOS 빌드용 Mac 준비 확인, Apple·Google 개발자 계정 비용 확인
- [ ] (출시 전) **위치정보 관련 신고 필요 여부 확인** — "내 위치" 기능은 위치를 서버로 보내지 않고 브라우저·앱 안에서만 쓰도록 설계했지만, 위치기반서비스사업 신고 대상인지 방송통신위원회 안내로 한 번 확인. 앱 출시 전에는 꼭
- [x] 도메인 `taesunglab.com` 구매 (Cloudflare) — 2026-12-15
- [x] 구글 서치콘솔 `taesunglab.com` 도메인 속성 인증 — 2026-12-15
- [x] `contact@taesunglab.com` 이메일 라우팅 — 2026-12-15
