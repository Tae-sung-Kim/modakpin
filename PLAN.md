# 모닥핀 (Modakpin) — 개발 계획서

> 이 문서는 **실행 계획**이다. Claude Code 하네스/루프가 위에서부터 순서대로 태스크를 하나씩 처리하고, 각 태스크의 `완료 조건`을 명령어로 검증한 뒤 체크박스를 갱신한다.

---

## 0. 한 줄 요약

**목표: 캠핑장의 위치와 시설을 보고 비교해서 어디로 갈지 정하게 돕는다.** 예약은 목표가 아니다. 예약은 캠핑장 홈페이지, 전화, 네이버로 보낸다.

전국 캠핑장 공공데이터(한국관광공사 고캠핑 API)를 Postgres에 동기화하고, 하루 한 번 정적 JSON으로 내보내 OpenLayers 지도에서 필터·반경 검색으로 보여주는 웹 서비스. 캠핑장 상세·지역 페이지는 **빌드 때 정적 HTML로 미리 만들어** SEO 유입을 받고, 이후 Capacitor로 iOS/Android 앱까지 낸다.

- **서비스 이름(확정)**: 모닥핀 / Modakpin — 자세한 표기는 0.1 브랜드
- **서비스 주소(확정)**: `https://camp.taesunglab.com` (브랜드는 모닥핀, 주소는 camp 유지. `modakpin.taesunglab.com`은 리다이렉트용 — T5-5)
- **MVP 범위**: Phase 0~5와 5B = 웹 출시. 첫 배포(T5-5)는 Phase 5B가 끝난 뒤에 한다. Phase 6(앱)은 웹 출시 후 진행
- **핵심 흐름**: 출발지 고르기 → 모두에게 덜 먼 캠핑장 보기 → 3~4곳 담기 → 비교 → 링크로 공유
- **호스팅(확정)**: Cloudflare Workers — **정적 파일만** 서비스한다 (Worker 코드 없음)
- 루트 도메인 `taesunglab.com`은 Cloudflare Registrar 소유, DNS도 Cloudflare. 서비스는 서브도메인으로 운영한다.

### 0.1 브랜드

| 항목 | 값 |
|---|---|
| 한글 이름 | **모닥핀** |
| 영문 이름 | **Modakpin** (로고·대문자 표기는 `MODAKPIN`) |
| 이름 뜻 | **모닥**불 + 지도 **핀**. 모닥불 피울 자리를 지도에 꽂아 찾는다 |
| 한 줄 소개 | 캠핑장의 위치와 시설을 지도에서 보고 나란히 비교하는 곳 |
| 태그라인 | 이번 모닥불, 어디서 피울까? 캠핑장, 나란히 놓고 고르세요 (휴대폰에서는 앞 문장만) |
| 짧은 설명 (앱스토어 부제, 30자 이내) | 캠핑장 위치·시설 비교 지도 |
| 설명 (메타 description, 약 80자) | 전국 캠핑장의 위치와 시설을 지도에서 보고, 마음에 드는 곳을 나란히 비교해 보세요. 예약은 캠핑장 홈페이지나 네이버로 이어 드려요. |
| 차별점 | ① 조건 필터(전기·반려견·동계·유형) ② 지도에서 원을 그려 반경 검색 ③ 여러 출발지의 도로 거리까지 넣어 3~4곳을 나란히 비교 ④ 가입 없이 바로 사용 |
| 말투 | 짧고 따뜻하게. "~해요"체. 과장 표현("최고", "완벽") 쓰지 않음 |
| 대표 색 | 모닥불 주황 + 밤하늘 남색 (T4-0에서 Tailwind 토큰으로 확정) |
| 앱 아이콘 콘셉트 | 지도 핀 모양 안에 작은 모닥불 |
| 출처 표기 | "캠핑장 정보: 한국관광공사 고캠핑" — 상세 페이지·푸터에 표시 (공공누리 조건은 11장에서 확인) |

**표기 규칙**
- 화면, 페이지 제목, 앱 이름은 한글 **모닥핀**을 기본으로 쓴다. 영문은 영문 맥락(코드, 패키지명, 영문 스토어)에서만.
- 페이지 제목 형식: `{페이지 제목} | 모닥핀`, 메인은 `모닥핀 - 나란히 비교하는 캠핑장 지도`
- OG 이미지 기본: 로고 + 태그라인

**식별자 (코드에서 사용)**

| 용도 | 값 |
|---|---|
| GitHub 저장소 | `modakpin` |
| pnpm 패키지 이름 | 전부 `@modakpin/*`: apps는 `@modakpin/web`, `@modakpin/app`, jobs는 `@modakpin/sync-gocamping`, `@modakpin/export-snapshot`. 명령은 `pnpm --filter @modakpin/web ...`처럼 전체 이름으로 |
| Cloudflare Worker 이름 | `modakpin` |
| 고캠핑 API `MobileApp` 파라미터 | `modakpin` |
| 앱 번들 ID (iOS/Android) | `com.taesunglab.modakpin` (스토어 등록 후 변경 불가) |
| 앱 표시 이름 | 모닥핀 |

### 배포 구조 한눈에

```
[고캠핑 API] ──(매일 04:00 KST, GitHub Actions)──▶ [Neon Postgres]
                                                          │
                       ┌──────── 같은 워크플로에서 이어서 ────────┘
                       ▼
        export-snapshot (DB → apps/web/data/camps.json, 쿼리 1번)
                       ▼
        prebuild (camps.json → public/camps.json, 지도용 요약 필드만)
                       ▼
        next build (output: 'export', JSON만 읽음) ── 정적 HTML/JS/JSON
                       ▼
        wrangler deploy ─▶ [Cloudflare Workers 정적 파일: camp.taesunglab.com]
                                  └─ 브라우저가 /camps.json을 한 번 받아 필터·반경·이름 검색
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
| 배포 도구 | Wrangler | `wrangler deploy` (GitHub Actions에서 실행) |
| 앱 프레임워크 | Vite + React | Capacitor로 래핑 |
| 네이티브 래퍼 | Capacitor | iOS / Android |
| 지도 | OpenLayers (`ol`) | `packages/map-core`에 격리 |
| 배경지도 | VWorld WMTS (기본) / OSM (폴백) | 키 없을 때 OSM |
| DB | Neon (Postgres) | 무료 플랜, 1GB/프로젝트. 동기화 job만 접속한다 |
| DB 드라이버 | `@neondatabase/serverless` (HTTP) | jobs에서만 사용 |
| ORM / 마이그레이션 | Drizzle ORM + drizzle-kit | |
| 스키마 검증 | zod | 동기화 파싱, 스냅샷 검증 (빌드 때) |
| 스타일 | Tailwind CSS | `packages/ui` 공유 프리셋 |
| 린트/포맷 | Biome | ESLint+Prettier 대체 |
| 단위 테스트 | Vitest | |
| E2E | Playwright | web만 |
| 동기화 + 배포 | GitHub Actions | 매일 04:00 KST 동기화 → 빌드 → 배포 |
| 도로 거리 계산 | OSRM (`@project-osrm/osrm`) + OpenStreetMap 한국 데이터 | 빌드 전에 미리 계산한다. 길찾기 서버를 두지 않는다 (Phase 5B) |
| 도메인 / DNS | Cloudflare | **Custom Domain**으로 `camp.taesunglab.com` 연결 (DNS 레코드 자동 생성) |
| 수익화 | 카카오 애드핏, 쿠팡파트너스 | Phase 5 |

### 선택 이유 (변경 금지 사유)
- **Cloudflare Workers**: 광고가 붙는 상업 서비스라 무료 플랜에서도 운영 가능한 곳으로 선택. 도메인·DNS도 이미 Cloudflare라 연결이 간단하다.
- **정적 내보내기**: 페이지는 전부 빌드 때 정적 HTML로 만든다. 정적 파일 요청은 Workers 요청 수(무료 하루 10만)와 CPU 10ms 제한에 포함되지 않는다.
  - 같은 이유로 vinext(베타)나 OpenNext 어댑터를 쓰지 않는다. 일반 `next build`만 사용 → Windows 개발 환경 문제도 피함.
- **조회 API를 두지 않는다**: 데이터는 하루 한 번만 바뀌고 약 3,100곳이라, 목록 전체를 정적 JSON 하나로 내려 주고 필터·반경·이름 검색은 브라우저에서 한다. 조회 API가 있으면 방문자가 꾸준할 때 Neon 무료 한도(100 CU-hours/월, 0.25 CU로 400시간)를 월 중간에 다 쓰고 DB가 정지된다.
- **길찾기 API를 부르지 않는다**: 키를 숨길 서버가 필요하고 하루 호출 한도가 있다. 도로 거리와 시간은 미리 계산한 정적 JSON으로 준다(Phase 5B).
- **PostGIS를 쓰지 않는다**: DB에서 공간 검색을 하지 않으므로 `lat`, `lng` 숫자 컬럼이면 충분하다. 반경 검색은 브라우저에서 하버사인 공식으로 계산한다.
- **API가 필요해지는 때**: 후기, 로그인, 실시간 빈자리처럼 방문자마다 다른 데이터가 생길 때. 그때 Worker 코드를 추가하고 10장에 기록한다.
- **map-core는 프레임워크 비의존**: web(Next)과 app(Vite) 양쪽에서 재사용.
- **공공 API를 클라이언트에서 직접 호출 금지**: 키 노출, 호출량 제한, CORS 문제.
- **데이터 변경 = 재빌드**: 상세 페이지가 정적이므로 매일 동기화 후 다시 빌드·배포한다.
- **web은 DB를 모른다**: 빌드 직전에 DB를 JSON 스냅샷 하나로 내보내고, Next.js는 그 JSON만 읽는다. 수천 페이지를 만들 때 페이지마다 DB를 조회하지 않기 위함. DB가 없는 CI에서는 **샘플 스냅샷**(fixture에서 만든 캠핑장 몇 개)으로 빌드한다. 동적 경로가 0개면 정적 내보내기 빌드가 실패할 수 있기 때문.

### 한도 (나중 일)
- 방문자 수로 넘는 한도는 없다. 정적 파일 요청은 무료이고, DB는 동기화 때만 켜진다.
- 정적 파일 **개수** 한도(무료 20,000개)는 T5-3에서 점검한다. 넘으면 **Workers Paid($5/월)**로 전환하고 10장에 기록한다.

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
│  │  ├─ public/camps.json        # 브라우저용 요약 목록 (prebuild가 생성, git 제외)
│  │  ├─ public/_headers          # camps.json CORS 허용 (앱용)
│  │  ├─ data/camps.sample.json   # CI·로컬용 샘플 스냅샷 (git 포함, 캠핑장 3~5개)
│  │  ├─ next.config.ts           # output: 'export'
│  │  ├─ wrangler.jsonc           # assets.directory = ./out
│  │  └─ e2e/                     # Playwright
│  └─ app/                        # Vite + React + Capacitor
│     ├─ src/
│     ├─ capacitor.config.ts
│     └─ ios/  android/           # cap add 로 생성
├─ packages/
│  ├─ map-core/                   # OpenLayers 전담, React 의존 금지
│  ├─ camp-data/                  # camps.json 로드, 필터, 반경 검색 (순수 함수, web·app 공용)
│  ├─ types/                      # zod 스키마 + 타입
│  ├─ db/                         # Drizzle 스키마, 쿼리 함수 (jobs 전용. web·app은 import 금지)
│  │  ├─ src/schema.ts
│  │  ├─ src/queries.ts
│  │  ├─ src/client.ts            # neon(DATABASE_URL) → drizzle
│  │  ├─ drizzle.config.ts
│  │  └─ migrations/
│  ├─ ui/                         # 공용 컴포넌트 (BottomSheet, FilterChips)
│  └─ config/                     # tsconfig, biome, tailwind 프리셋
├─ jobs/
│  ├─ export-snapshot/            # Neon → apps/web/data/camps.json
│  ├─ road-distance/              # 시·군·구 → 캠핑장 도로 거리 계산 (Phase 5B)
│  └─ sync-gocamping/             # 고캠핑 → Neon 동기화
│     ├─ src/fetch.ts
│     ├─ src/transform.ts         # 원본 → camps 행 변환 (순수 함수)
│     ├─ src/upsert.ts
│     ├─ src/index.ts
│     └─ test/fixtures/
├─ .github/workflows/
│  ├─ ci.yml                      # PR/push: typecheck, lint, test, build
│  └─ daily.yml                   # cron: 동기화 → web 빌드 → wrangler deploy
├─ scripts/run-loop.sh           # 루프 실행 (9장)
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
| `DATABASE_URL` | jobs | 로컬 `.env.local`(**개발용 Neon 브랜치**) / GitHub Secrets(운영) | Neon 연결 문자열 (pooled) |
| `DATABASE_URL_UNPOOLED` | drizzle-kit | 로컬 `.env.local`(**개발용 Neon 브랜치**) / GitHub Secrets(운영) | 마이그레이션용 직접 연결 |
| `GOCAMPING_SERVICE_KEY` | jobs | 로컬 / GitHub Secrets | 공공데이터포털 인증키 (디코딩 키) |
| `CLOUDFLARE_API_TOKEN` | GitHub Actions | GitHub Secrets | "Edit Cloudflare Workers" 템플릿으로 발급 |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions | GitHub Secrets | Cloudflare 대시보드 계정 ID |
| `NEXT_PUBLIC_SITE_URL` | web 빌드, app | GitHub Actions env | `https://camp.taesunglab.com` (sitemap, canonical, OG, 앱의 `camps.json` 주소) |
| `NEXT_PUBLIC_VWORLD_KEY` | web 빌드, app | GitHub Actions env | `camp.taesunglab.com`으로 발급 |
| `NEXT_PUBLIC_ADFIT_UNIT_*` | web 빌드 | GitHub Actions env | Phase 5. **하드코딩 금지** |
| `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` | web 빌드 | GitHub Actions env | 없으면 태그 미출력 |

> 규칙
> - `NEXT_PUBLIC_*`는 **빌드 때 HTML/JS에 박힌다.** 값을 바꾸면 재빌드·재배포해야 반영된다.
> - 코드에 도메인을 하드코딩하지 않는다. 절대 URL은 `NEXT_PUBLIC_SITE_URL`에서 만든다.
> - `DATABASE_URL`은 브라우저 번들에 절대 들어가면 안 된다 (`NEXT_PUBLIC_` 접두사 금지).
> - **운영 DB 주소는 이 PC에 두지 않는다.** 루프가 마이그레이션과 삭제를 실행하므로 로컬은 항상 개발용 Neon 브랜치를 쓴다. 운영 마이그레이션은 `daily.yml`이 한다.

---

## 4. 데이터 모델

### 4.1 원본: 고캠핑 API
- 엔드포인트(기본 목록): `https://apis.data.go.kr/B551011/GoCamping/basedList`
- 공통 파라미터: `serviceKey`, `MobileOS=ETC`, `MobileApp=modakpin`, `_type=json`, `numOfRows`, `pageNo`
- 증분 동기화: `syncList` (수정일 기준) — Phase 1 후반
- 응답 구조: `response.header.resultCode`(성공 `"0000"`), `response.body.{items.item[], numOfRows, pageNo, totalCount}`. **마지막 페이지를 넘으면 `items`가 객체가 아니라 빈 문자열 `""`이다.** 응답의 `numOfRows`는 요청값이 아니라 실제로 받은 건수다
- 페이지 크기: `numOfRows=1000` 정상, 5000도 한 번에 전체를 돌려준다(5000 초과는 미확인). 1000건씩이면 4번 호출로 끝난다
- 전체 건수: `totalCount` 3,116 (2026-12-30). 고유 `contentId` 수와 같다
- 일일 호출 한도: 응답에 나오지 않아 미확인. 공공데이터포털 마이페이지에서 확인한다

주요 필드 (2026-12-30 전체 3,116건으로 검증. **모든 값은 문자열이고, 값이 없으면 빈 문자열**)

| 필드 | 실제 값 |
|---|---|
| `contentId`, `facltNm` | 번호(문자열), 이름 |
| `mapX`(경도), `mapY`(위도) | 숫자 문자열. 빈 값 8건(국내 범위를 벗어난 값은 없음) |
| `doNm` | **옛 이름과 새 이름이 섞여 있다**: 강원도 308 / 강원특별자치도 232, 전라북도 66 / 전북특별자치도 54. `전남광주통합특별시` 265 |
| `sigunguNm`, `addr1` | 빈 값 36건, 5건 |
| `induty` | 쉼표 구분. 유형은 일반야영장, 자동차야영장, 글램핑, 카라반, 캠프닉. **약 20건에는 에어컨·침대·TV 같은 비품 이름이 섞여 있다** |
| `sbrsCl`(부대시설) | 쉼표 구분. 전기 2,082건, 빈 값 910건. `마트.편의점`은 한 항목이다 |
| `animalCmgCl`(반려동물) | 불가능 1,447 / 가능 676 / 가능(소형견) 464 / 빈 값 529 |
| `operPdCl`(운영기간) | 봄, 여름, 가을, 겨울을 쉼표로 구분. 빈 값 678건 |
| `manageSttus` | 운영 3,010 / 휴장 106 |
| `firstImageUrl`, `tel`, `homepage`, `lineIntro`, `intro` | 빈 값이 많다 (788, 1,183, 1,312, 1,485, 1,297건) |
| `modifiedtime` | `YYYY-MM-DD` (시각 없음) |

> 필드명이나 값 형식이 다르면 이 표와 `transform.ts`를 실제 응답에 맞춰 수정하고, 그 변경을 PLAN.md에도 반영한다.

### 4.2 camps 테이블 (Drizzle)

```ts
// packages/db/src/schema.ts
import { pgTable, text, boolean, timestamp, jsonb, doublePrecision } from "drizzle-orm/pg-core";

export const camps = pgTable("camps", {
  id: text("id").primaryKey(),                         // contentId. 공개 URL에 쓰므로 순번을 쓰지 않는다
  name: text("name").notNull(),
  sido: text("sido"),
  sigungu: text("sigungu"),
  addr: text("addr"),
  lat: doublePrecision("lat"),                         // 원본에 좌표가 없으면 lat, lng 둘 다 null
  lng: doublePrecision("lng"),
  types: text("types").array().notNull(),                        // induty 분해
  facilities: text("facilities").array().notNull(),              // sbrsCl 분해
  hasPower: boolean("has_power"),                      // facilities에 "전기" 포함 여부
  petAllowed: boolean("pet_allowed"),                  // animalCmgCl 해석
  petSmallOnly: boolean("pet_small_only").notNull().default(false), // animalCmgCl이 "가능(소형견)"
  winterOpen: boolean("winter_open"),                  // operPdCl에 "겨울" 포함 여부
  suspended: boolean("suspended").notNull(),            // manageSttus가 "휴장"
  thumbnail: text("thumbnail"),
  tel: text("tel"),
  homepage: text("homepage"),
  intro: text("intro"),
  raw: jsonb("raw").notNull(),                         // 원본 보관
  sourceModifiedAt: timestamp("source_modified_at", { withTimezone: true }),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
});
```

- `id`는 고캠핑 `contentId`다. 삭제됐다가 다시 들어오거나 DB를 새로 만들어도 `/camp/<id>` 주소와 즐겨찾기가 그대로 유지된다.

### 4.3 공용 타입 (packages/types)

```ts
CampSummary = { id: string, name, lat: number | null, lng: number | null, sido, sigungu, types, facilities, hasPower, petAllowed, petSmallOnly, winterOpen, suspended, thumbnail }
CampDetail  = CampSummary & { addr, tel, homepage, intro }
Roads       = { [campId]: [km, 분] | null }  // 출발지 하나의 /road/<code>.json
Origin      = { code: string, name: string, lat: number, lng: number }  // 출발지. code는 법정동코드 앞 5자리, name은 "경기도 광주시"
CampFilter  = { power?: boolean; pet?: boolean; winter?: boolean; types?: string[] }
Snapshot    = { generatedAt: string; camps: CampDetail[] }  // apps/web/data/camps.json
```

---

## 5. 데이터 파일 명세 (정적 JSON)

| 파일 | 내용 | 만드는 곳 | 쓰는 곳 |
|---|---|---|---|
| `apps/web/data/camps.json` | `Snapshot` (전 캠핑장 `CampDetail`) | `jobs/export-snapshot` | `next build` (상세·지역 페이지, sitemap) |
| `apps/web/public/camps.json` → `/camps.json` | `CampSummary[]` (전 캠핑장, 상세 필드 제외) | web `prebuild` | 브라우저, 앱 |
| `apps/web/public/origins.json` → `/origins.json` | 출발지 목록 `{ code, name, lat, lng }[]` (시·군·구, git 포함) | T5B-1 | 브라우저, 앱, `jobs/road-distance` |
| `apps/web/public/road/<code>.json` → `/road/<code>.json` | 그 출발지에서 전 캠핑장까지 `{ [campId]: [km, 분] }`. 도로 거리를 알 수 없으면 `null`, 좌표가 없는 캠핑장은 빠진다 (git 제외) | `jobs/road-distance` | 브라우저, 앱 |

공통 규칙:
- 두 파일 모두 만들 때 zod로 검증한다. 브라우저에서는 다시 검증하지 않는다.
- 브라우저는 `/camps.json`을 한 번만 받고, 필터·반경·이름 검색은 `packages/camp-data`의 순수 함수로 한다.
- 로드에 실패하면 지도 위에 안내와 "다시 시도" 버튼을 보여 준다.
- **크기 상한: `/camps.json`은 gzip 기준 500KB.** T1-6에서 실측한다. 넘으면 멈추고 사람이 다시 정한다.
- 앱은 다른 오리진에서 받으므로 `public/_headers`로 `/camps.json`에만 `Access-Control-Allow-Origin: *`를 붙인다 (공개 데이터).
- `/origins.json`은 출발지 선택을 열 때, `/road/<code>.json`은 고른 출발지 것만 받는다. 첫 화면에서는 받지 않는다. T5B-3에서 두 경로에도 같은 CORS 헤더를 붙인다.

### 5.1 Cloudflare 배포 설정

```jsonc
// apps/web/wrangler.jsonc (T5-4에서 Wrangler 문서로 확정)
{
  "name": "modakpin",
  "compatibility_date": "2026-12-30",
  "assets": {
    "directory": "./out",
    "not_found_handling": "404-page"
  },
  "routes": [{ "pattern": "camp.taesunglab.com", "custom_domain": true }],
  "preview_urls": false
}
```

- `main`이 없는 정적 파일 전용 구성이다. Worker 코드도 Worker secret도 없다.
- 위 설정 키 이름은 **작업 시점의 Wrangler 문서로 반드시 확인**한다. 다르면 문서에 맞추고 이 절을 갱신한다.

---

## 6. 태스크 목록

> 형식: `[ ]` 미완료 / `[~]` 사람 작업 대기(루프가 건너뜀) / `[x]` 완료. 각 태스크는 **하나의 커밋**. 완료 조건의 명령이 모두 통과해야 체크한다.
> **시작 전 필수**: 11장에서 `GOCAMPING_SERVICE_KEY` 발급, Neon 프로젝트, GitHub 저장소 3가지가 끝나 있어야 Phase 0~1을 막힘 없이 돈다.
> **DB 테스트 규칙**: DB가 필요한 테스트는 `test/db/`에 둔다. 일반 `pnpm test`는 `DATABASE_URL`이 없으면 이 폴더를 skip한다(CI는 DB 없이 녹색). Vitest는 `.env.local`을 자동으로 읽지 않으므로(`VITE_` 접두사만), 각 패키지에 `test:db` 스크립트(`node --env-file=../../.env.local ... vitest run test/db`)를 두고 **`DATABASE_URL`이 없으면 실패**시킨다. DB 태스크(T1-5, T1-6)의 완료 조건은 `test:db` 통과 + skip 0건이다.
> **필수 입력 규칙**: `.env.local`에 필요한 값(`GOCAMPING_SERVICE_KEY`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`)이 없는 상태에서 T1-1, T1-3, T1-5, T1-6을 만나면 지어내지 말고 `BLOCKED.md`에 "필요한 값"을 적고 종료한다.
> **E2E 규칙**: Playwright는 외부 서버에 의존하지 않는다. `/camps.json`은 `e2e/fixtures.ts`가 `page.route`로 샘플 스냅샷을 주고(로컬에 실제 데이터가 있어도 결과가 같게), 배경지도 타일은 막는다. `webServer`는 `apps/web/out/`을 정적 서버로 띄우고(`next build` 후), CI에는 `playwright install --with-deps chromium` 단계를 넣는다.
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
    - 로컬 env 위치: `jobs/*`와 `packages/db`는 루트 `.env.local`, `apps/web`은 `apps/web/.env.local`(`NEXT_PUBLIC_*`만). `.env.example`에 어느 값이 어느 파일에 가는지 적는다
  - 완료 조건: `pnpm install && pnpm typecheck && pnpm lint && pnpm test` 통과 (빈 패키지 포함), `git status`에 `.token-optimizer`·빌드 산출물이 안 보임, `.husky/pre-commit` 존재, 린트 오류가 있는 파일을 스테이징하고 `git commit`하면 막히는 것을 확인(확인 후 되돌림)
- [x] **T0-2 CI**
  - 작업: `.github/workflows/ci.yml` — install → typecheck → lint → test → build (DB 없이 통과해야 함: 스냅샷이 없으면 `camps.sample.json`으로 빌드). 트리거는 `develop`, `main` push와 PR
  - 완료 조건: 워크플로 YAML 파싱 성공(node로 확인) + 워크플로의 각 명령이 로컬에서 통과. push 후 녹색 확인은 사람이 한다 (`gh` 미설치, 11장)
- [x] **T0-3 CLAUDE.md 작성** (루프 시작 전 사람과 함께 선작성 — 2026-12-17)
  - 작업: 9장 "하네스 규칙"을 CLAUDE.md로 옮김
  - 완료 조건: 파일 존재

### Phase 1 — 데이터 파이프라인

- [x] **T1-1 고캠핑 응답 샘플 확보**
  - 작업: `basedList` 1페이지(numOfRows=10)를 호출해 `jobs/sync-gocamping/test/fixtures/basedList.sample.json`으로 저장. **응답을 그대로 저장한다. 손으로 쓰거나 기억으로 채우면 안 된다.** 4.1장 필드 표를 실제 값으로 검증·수정. 함께 확인: `numOfRows` 최대값(T1-5는 1000을 가정), 전체 `totalCount`, 개발계정 일일 호출 한도(공개 자료상 오퍼레이션당 1,000회/일).
  - 완료 조건: fixture 파일 존재, `response.header.resultCode`가 성공 코드, `totalCount > 0`, PLAN.md 4.1 갱신(`numOfRows` 최대값 기록)
- [x] **T1-2 packages/types**
  - 작업: 4.3장 타입을 zod 스키마로 정의하고 export
  - 완료 조건: `pnpm --filter @modakpin/types test` 통과
- [x] **T1-3 packages/db 스키마 + 마이그레이션 + 클라이언트**
  - 작업: 4.2장 스키마, drizzle.config, 첫 마이그레이션, `client.ts`(`@neondatabase/serverless` HTTP 드라이버 + drizzle, `DATABASE_URL`을 인자로 받음 — `process.env` 직접 접근 금지). 마이그레이션은 `DATABASE_URL_UNPOOLED`로 실행하고, 로컬은 개발용 Neon 브랜치에만 적용한다(3장). Neon 무료는 5분 유휴 후 일시정지(첫 요청 지연), 프로젝트당 1GB·100 CU-hours·전송 5GB — `raw` jsonb 보관은 약 3,100행이라 문제없다
  - 완료 조건: `pnpm --filter @modakpin/db db:migrate` 성공, `camps` 테이블과 텍스트 기본 키(`id`) 확인
- [x] **T1-4 transform (순수 함수)**
  - 작업: 원본 item → camps 행. `mapX/mapY` 숫자 변환, 좌표 누락·(0,0)은 `null`(T1-7에서 변경), `sbrsCl`/`induty` 쉼표 분해, `hasPower`/`petAllowed`/`winterOpen` 파생. 4.1장 실제 값에 맞춘다: 원본이 빈 값이면 파생 필드는 `null`(정보 없음), `가능(소형견)`은 반려동물 가능, `types`에는 유형 5종만 남김, `sido`는 새 이름으로 통일(강원도 → 강원특별자치도, 전라북도 → 전북특별자치도), `suspended`는 `manageSttus`가 `휴장`인지. `homepage`는 http(s) 링크로 쓸 수 있는 주소만 남긴다(원본에 "네이버카페" 같은 글자나 `https:\\/\\/` 형태가 섞여 있음)
  - 완료 조건: fixture 기반 Vitest 통과 (파생 필드 케이스 각 1개 이상)
- [x] **T1-5 fetch + upsert + 실행 진입점**
  - 작업: 전 페이지 순회(페이지당 1000건, 실패 시 3회 재시도 + 지수 백오프, 그래도 실패하면 job 실패), `id` 기준 upsert(배치 500), **API 응답에 없는 캠핑장은 삭제**(폐업·정보 삭제 반영). 결과 로그(총건수/신규/갱신/삭제/스킵)
    - **삭제 조건 (둘 다 만족할 때만)**: ① 응답에서 받은 고유 `contentId` 수 = API의 `totalCount` ② 그 수가 직전 DB 건수의 90% 이상. 하나라도 아니면 삭제를 건너뛰고 경고를 남긴다
    - 좌표가 없어 transform에서 걸러진 캠핑장도 "응답에 있음"으로 센다. 이미 DB에 있으면 지우지 않는다
    - 삭제 여부와 대상 id를 정하는 부분은 순수 함수로 분리한다
  - 완료 조건: `pnpm --filter @modakpin/sync-gocamping start` 로컬 성공, `select count(*) from camps`가 totalCount와 ±(스킵 건수) 이내. 삭제 판단 단위 테스트 통과(정상 삭제 / 마지막 페이지가 비어 `totalCount`보다 적음 → 삭제 안 함 / 90% 미만 → 삭제 안 함 / 좌표 없는 캠핑장 유지). `test:db` 통과(같은 데이터를 두 번 동기화해도 행 수와 id가 그대로)
- [x] **T1-6 빌드용 스냅샷 내보내기**
  - 작업: `packages/db`에 `listAllCamps(db)`(`raw` 제외)를 만들고, `jobs/export-snapshot`이 이를 쿼리 1번으로 읽어 `Snapshot` 형태(4.3장, `id`·`lat`·`lng` 포함)로 저장(zod 검증). 출력 경로는 인자로 받는다(기본 `apps/web/data/camps.json`). `camps.sample.json`은 T1-1 fixture를 T1-4 transform에 넣고 행→`CampDetail`로 바꿔 `jobs/export-snapshot/test/fixtures/camps.sample.json`에 만든다. 저장할 때 `CampSummary[]`로 줄인 목록의 gzip 크기를 함께 출력한다(5장 상한 500KB). **`apps/web`은 아직 없으므로 건드리지 않는다. web의 `prebuild`(없으면 샘플 복사)와 샘플 배치는 T4-0에서 한다.**
  - 완료 조건: `test:db` 통과(DB 있을 때 스냅샷의 camps 수 = DB 행 수, skip 0건), 샘플 스냅샷이 zod 검증을 통과하는 단위 테스트, 실제 데이터의 gzip 크기를 10장에 기록(500KB를 넘으면 `BLOCKED.md`)
- [x] **T1-7 좌표 없는 캠핑장도 저장**
  - 작업: `lat`/`lng`를 `null` 허용으로 바꾸고, 좌표가 없는 캠핑장(2026-12-30 기준 8곳)도 저장·내보낸다. 주소는 `addr1`, 비어 있으면 `addr2`. 지도와 반경 검색에서는 빠지고, 이름·지역 검색과 상세 페이지에는 나온다
  - 완료 조건: 단위 테스트 통과, 로컬 동기화 후 DB 행 수 = `totalCount`, 스냅샷 건수도 같음

### Phase 2 — 브라우저 검색 로직

- [x] **T2-1 packages/camp-data**
  - 작업: `loadCamps(baseUrl)`(`/camps.json`을 fetch, 실패 시 에러를 던짐. web은 빈 문자열, app은 사이트 주소), `filterCamps(camps, filter)`, `findCampsNear(camps, { lat, lng, radiusKm })`(하버사인 거리, 가까운 순, `distanceKm` 포함), `searchCamps(camps, text)`(이름·시도·시군구 부분 일치. 여러 단어는 모두 맞아야 하고, "강원도"·"경남" 같은 옛 이름과 줄임말도 찾는다). `loadCamps` 외에는 순수 함수. React와 DOM에 의존하지 않는다
  - 완료 조건: `pnpm --filter @modakpin/camp-data test` 통과 — 필터 조합, 필터 없음, 반경 경계·정렬, 알려진 두 지점의 거리, 빈 검색어, 로드 실패

### Phase 3 — 지도 (map-core)

- [x] **T3-1 createMap + basemap**
  - 작업: `createMap(target, { center, zoom, vworldKey })`(환경 변수는 web·app이 읽어 넘긴다), VWorld WMTS(키 없으면 OSM 폴백), 초기 중심 = 대한민국 전체
  - 완료 조건: 단위 테스트(키 유무에 따른 소스 선택) 통과
- [x] **T3-2 campLayer (클러스터)**
  - 작업: `setCamps(CampSummary[])`, Cluster 소스(distance 40px), 클러스터 원+숫자 스타일, 단일 마커(전기 가능 여부로 색 구분). 좌표가 `null`인 캠핑장은 건너뛴다
  - 완료 조건: 단위 테스트 — 피처 개수, 좌표 변환(EPSG:4326 → 3857)
- [x] **T3-3 이벤트 API**
  - 작업: `createMap`이 돌려주는 객체의 메서드로 둔다. `onSelectCamp(cb(ids))` — 보통 1개, 좌표가 같아 끝까지 확대해도 풀리지 않는 묶음(2026-12-30 기준 12쌍)은 여러 개를 넘긴다. 클러스터 클릭 시 확대, `flyTo`, `fitToCamps`
  - 완료 조건: 단위 테스트 통과
- [x] **T3-4 영역 그리기 (원형 반경)**
  - 작업: `startCircleDraw(cb({ lat, lng, radiusKm }))`, `clearDraw()`. 가운데를 누른 채 끌어서 그린다(터치 포함)
  - 완료 조건: 단위 테스트 통과

> map-core 규칙: `react`를 import하지 않는다. DOM 엘리먼트와 콜백만 다룬다.

### Phase 4 — 웹 화면 (apps/web, 정적 내보내기)

- [x] **T4-0 Next.js 앱 골격**
  - 작업: `apps/web` 생성, `next.config.ts`에 `output: 'export'`, `images.unoptimized: true`, **`trailingSlash: true` 확정**(출력이 `out/<경로>/index.html`이 되어 T5-1·T5-8 완료 조건과 맞고, Cloudflare `html_handling` 기본값과도 맞는다. 절대 URL은 `NEXT_PUBLIC_SITE_URL` 뒤에 `/`를 붙이는 헬퍼 하나로 만들어 sitemap·canonical·OG·JSON-LD가 같이 쓴다. 안 그러면 모든 URL이 307을 한 번 거친다). `create-next-app` 기본값 중 `output: 'export'`와 충돌하는 것(Cache Components, 부분 프리페치 등 실험 옵션)과 ESLint는 끄고 Biome만 쓴다(현재 Next 문서로 확인). `apps/web/data/camps.sample.json` 배치(T1-6 샘플 복사)와 `prebuild`(`data/camps.json`이 없으면 샘플 복사, 이어서 `CampSummary[]`만 뽑아 `public/camps.json` 생성), `public/_headers`(5장) 추가. 0.1 브랜드 기준으로 기본 메타데이터·파비콘 자리·Tailwind 색 토큰(주황/남색) 설정, 푸터에 데이터 출처 표기. 서버 전용 기능 금지 규칙은 CLAUDE.md 규칙 9에 이미 있다(`sitemap.ts`·`robots.ts`는 예외, `export const dynamic = 'force-static'` 필요). 정적 내보내기에서 지도 컴포넌트의 `next/dynamic` `ssr: false`는 Client Component 안에서만 쓸 수 있고, `useSearchParams`(T4-2)는 `Suspense` 안에서만 쓴다. Windows에서 만든 `out/`은 쓰지 말고 배포용 빌드는 Linux CI에서만 한다.
  - 완료 조건: `pnpm --filter @modakpin/web build` 후 `apps/web/out/index.html`, `out/camps.json`, `out/_headers` 존재. `out/camps.json`에 상세 필드(`intro` 등)가 없음
- [x] **T4-1 메인 지도 페이지**
  - 작업: 지도 컴포넌트를 클라이언트 전용으로 로드, `loadCamps("")` → `setCamps`로 **전 캠핑장** 표시. 로딩 표시, 실패 시 안내와 "다시 시도" 버튼
  - 완료 조건: Playwright — 지도 캔버스 렌더, `/camps.json` 요청 1회 확인, 요청 실패 시 "다시 시도" 표시
- [x] **T4-2 필터칩 + URL 동기화**
  - 작업: 전기/반려견/동계/유형 필터(`filterCamps`), 상태를 쿼리스트링에 반영, 결과 개수 표시
  - 완료 조건: Playwright — 필터 클릭 시 URL과 결과 개수 변경, 그 URL로 다시 열면 같은 결과
- [x] **T4-3 바텀시트 상세**
  - 작업: 마커 선택 시 요약 시트(id가 여러 개면 목록에서 고르게 한다. 휴장이면 "휴장" 표시, 정보가 없으면 10장 문구), "자세히" 링크(`/camp/[id]`, 페이지는 T5-1에서 생성)
  - 완료 조건: Playwright — 마커 클릭 → 시트 표시, 링크 href 확인 (이동 검증은 T5-1 이후)
- [x] **T4-4 반경 검색 UI**
  - 작업: "내 위치"(Geolocation), "반경 그리기" → `findCampsNear` → 거리순 리스트
  - 완료 조건: Playwright(geolocation 목킹) 통과
- [x] **T4-5 이름·지역 검색**
  - 작업: 이미 받은 목록에서 `searchCamps`로 캠핑장 이름·지역을 찾고, 선택하면 지도 이동(좌표가 `null`이면 상세 페이지로 이동). 추가 파일이나 요청 없음
  - 완료 조건: Playwright — 이름 일부 입력 시 결과 표시, 선택하면 해당 위치로 지도 이동
- [x] **T4-6 모바일 우선 레이아웃**
  - 작업: 360px 기준, 터치 타깃 44px 이상, safe-area 대응
  - 완료 조건: Playwright 360px 뷰포트에서 주요 버튼 크기 44px 이상, 가로 스크롤 없음
- [x] **T4-7 캠핑장 비교**
  - 작업: 지도에서 고른 캠핑장을 비교 목록에 담고(휴대폰 3곳, PC 4곳) 표로 나란히 보여 준다. 서로 다른 항목 강조, 똑같은 항목 숨기기, 현재 위치에서 직선거리, 링크 공유(URL에 `compare` 저장), 기기에만 저장되는 캠핑장별 메모. 이를 위해 `petSmallOnly`를 추가하고 `facilities`를 `CampSummary`로 옮긴다
  - 완료 조건: 비교 행 계산 단위 테스트, Playwright — 담기·비교·같은 항목 숨기기·공유 링크로 열기 통과, `/camps.json` gzip 500KB 이하
- [x] **T4-8 지도에서 바로 비교**
  - 작업: 지도에서 핀을 차례로 누르면 화면 이동이나 별도 창 없이 지도 위 시트에서 바로 비교한다(휴대폰 3곳, PC 4곳. 넘으면 먼저 고른 곳부터 빠진다). 고른 핀에는 표와 같은 번호를 달고, 다시 누르면 빠진다. "비교에 담기"는 그대로 두고, "N곳 비교하기" 창에는 담은 것만 나온다. 고른 곳은 URL의 `pick`, 담은 곳은 `compare`에 따로 둔다
  - 완료 조건: 단위 테스트, Playwright — 핀 두 개를 누르면 시트에 비교표, 담은 목록은 바뀌지 않음, 상세에 갔다 와도 유지, 360px에서 가로로 넘치지 않음
- [x] **T4-9 소개 문구와 예약 안내**
  - 작업: 사이트 소개를 예약이 아니라 위치와 비교 중심으로 바꾼다(0.1장). 상세 페이지에 "예약·문의" 영역을 두고 전화, 홈페이지, 네이버 검색으로 보낸다. 모닥핀에서는 예약을 받지 않는다고 적는다
  - 완료 조건: 빌드 결과의 제목과 설명이 0.1장과 같음, Playwright — 상세 페이지에 네이버 예약 검색 링크
- [x] **T4-10 지도에 캠핑장 이름**
  - 작업: 전국 화면에서는 핀만 보이고, 어느 정도 확대하면(레벨 10부터) 핀 아래에 캠핑장 이름을 쓴다. 이름이 서로 겹치면 하나만 보이고 핀은 숨지 않는다. 묶음에는 이름을 쓰지 않는다. 이름을 눌러도 선택된다
  - 완료 조건: Playwright — 전국 화면에는 이름이 없고, 확대하면 나오고, 이름을 누르면 그 캠핑장이 선택됨
- [x] **T4-11 화면 움직임**
  - 작업: 정보 창과 비교 창은 아래에서 올라오고, 비교 칸은 서서히 나타나고, 버튼은 누르면 살짝 작아지고, 방금 고른 핀은 커진다. CSS로만 하고 `motion`(옛 framer-motion)은 넣지 않는다. 지도 핀은 canvas라 `map-core`에서 움직인다. 닫힐 때는 바로 사라진다
  - 완료 조건: Playwright — 정보 창이 움직이고, 움직임 줄이기 설정을 켜면 움직이지 않음. 기존 E2E 통과
- [x] **T4-12 전체 점검에서 나온 문제 고치기**
  - 작업: 비교 창에서 출발지를 바꿔도 `#compare` 유지, 고른 곳은 조건과 상관없이 핀 표시, 목록으로 돌아오면 펼친 줄과 스크롤 유지, 검색 결과 50곳·반경 목록 20곳씩, 버튼은 크기 대신 밝기 변화, 핀 커지기가 다른 핀에 번지지 않게, 수정일이 이상하면 `null`, VWorld 그림을 연달아 못 받으면 OSM으로 교체, `main` 배포 전에 CI 통과 필수, Turbo가 데이터 파일을 보게, `fitToCamps`와 통계 스크립트 삭제
  - 완료 조건: 고친 동작마다 테스트. 기존 테스트 통과
- [x] **T4-13 휴대폰 비교 화면**
  - 작업: 휴대폰에서 정보 창과 비교표에 "접기"를 둔다. 접으면 번호와 "고른 N곳 비교" 한 줄만 남고, 접은 채로 핀을 더 고를 수 있다. 지도 위 비교표는 휴대폰에서 다른 점만 먼저 보여 주고, "다른 점만"을 끄면 모두 보여 준다. PC는 그대로다
  - 완료 조건: Playwright 360px — 접으면 높이 80px 미만, 접은 채로 추가, 펼치면 비교표, 다른 점만 먼저 보임
- [x] **T4-14 README**
  - 작업: 저장소를 처음 보는 사람(채용 담당자 포함)에게 무엇을 하는 사이트인지, 구조, 풀어야 했던 문제, 실행 방법을 알려 준다. 화면 사진 2장
  - 완료 조건: 적은 명령이 실제로 동작, 적은 숫자가 10장 실측과 같음

### Phase 5 — SEO, 배포 & 수익화

- [x] **T5-1 상세 페이지 정적 생성**
  - 작업: `/camp/[id]` — `generateStaticParams`로 스냅샷(`data/camps.json`)의 전 캠핑장 생성, `dynamicParams = false`, 메타데이터(title/description/OG, 0.1 표기 규칙), JSON-LD(`Campground`), 데이터 출처 표기, 휴장이면 "휴장" 표시, 정보가 없으면 10장 문구, 정적 미니맵(지연 로드). 좌표가 `null`이면 미니맵과 JSON-LD `geo` 대신 주소와 네이버·카카오 지도 검색 링크를 보여 준다
  - 완료 조건: 빌드 결과 `out/camp/<id>/index.html`에 title·JSON-LD 포함
- [x] **T5-2 지역 페이지 + sitemap + robots**
  - 작업: `/region/[sido]` 정적 생성, `sitemap.ts`(전 캠핑장 + 지역), `robots.ts` — 모두 스냅샷에서 읽음
  - 완료 조건: `out/sitemap.xml`에 캠핑장 URL 포함
- [x] **T5-3 정적 파일 한도 점검**
  - 작업: `out/` 파일 수·최대 파일 크기 집계 스크립트(`apps/web/scripts/check-assets.ts`). Workers 정적 파일 한도(파일 수, 파일당 크기)를 **현재 Cloudflare 문서로 확인**해서 기준값으로 사용. 초과 위험 시 대응안(지역 페이지 묶기 등)을 10장에 기록
  - **확인된 한도(2026-12-17, Cloudflare Limits 문서)**: 정적 파일 수 Free 20,000 / Paid 100,000, 파일당 25 MiB, 무료 CPU 10ms, 무료 요청 100,000/일.
  - **위험**: Next 정적 내보내기는 페이지당 파일이 여러 개(HTML + RSC 페이로드 등, 약 5개 추정 — T5-1 빌드로 실측). 고캠핑은 약 3,100곳(공개 자료) → 약 15,500+개로 한도의 약 78%. 샘플 스냅샷(3~5곳)으로는 이 위험이 보이지 않는다.
  - 작업 추가: 스크립트는 `out/` 실측과 함께 **실제 스냅샷 캠핑장 수 × 페이지당 파일 수**로 예상치를 출력한다. 사용률이 90%를 넘으면 실패한다. `daily.yml`은 `wrangler deploy` 직전에 같은 점검을 돌린다. 대응안은 ① Workers Paid($5/월, 100,000개) ② 페이지당 출력 파일 수 줄이기(Next 설정 확인) 순서로 10장에 기록
  - 완료 조건: 스크립트가 CI에서 실행되고 한도 대비 사용률과 예상 사용률 출력
- [x] **T5-4 일일 동기화 + 배포 워크플로**
  - 작업: `apps/web/wrangler.jsonc`(5.1 초안을 **현재 Wrangler 문서로 확인 후** 확정)와 `.github/workflows/daily.yml` — `schedule: '0 19 * * *'`(UTC = 04:00 KST) + `workflow_dispatch` + main push 시에도 배포(push 때는 sync만 생략). 순서: 운영 DB 마이그레이션(`db:migrate`, `DATABASE_URL_UNPOOLED`) → sync → export-snapshot → `pnpm --filter @modakpin/web build` → 파일 수 점검(T5-3) → `wrangler deploy`. `concurrency` 그룹을 두어 스케줄과 push 배포가 겹치지 않게 한다. 배포는 별도 Action 없이 워크스페이스에 설치한 `wrangler deploy`를 직접 실행한다. 마이그레이션이나 동기화가 실패하면 배포 중단. 스케줄은 지연·누락될 수 있다(GitHub 안내)
  - 완료 조건: YAML 파싱 성공(node로 확인) + 각 단계 명령이 로컬에서 동작 + `pnpm --filter @modakpin/web exec wrangler deploy --dry-run` 성공. 실제 실행은 Secrets가 필요하므로 T5-5에서 확인
- [x] **T5-5 첫 배포 + 도메인 연결 (사람 작업)** — 선행: Phase 5B
  - GitHub Secrets 입력: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL`·`DATABASE_URL_UNPOOLED`(둘 다 **운영** Neon 브랜치), `GOCAMPING_SERVICE_KEY`
  - workflow_dispatch로 `daily.yml` 수동 실행 → 성공 확인(T5-4 완료 조건의 실제 검증), Cloudflare 대시보드 Workers에 `modakpin` 생성 확인
  - 커스텀 도메인: `wrangler.jsonc`의 `custom_domain` 라우트로 자동 연결되거나, 대시보드 Worker → 설정 → 도메인 → `camp.taesunglab.com` 추가
    - **DNS 레코드를 손으로 만들지 않는다.** Cloudflare가 자동 생성하며 프록시(주황 구름)가 켜진 상태가 정상. 미리 `camp` 레코드를 만들어두면 충돌하니 만들지 말 것
  - (선택) 브랜드 주소 리다이렉트: Cloudflare에서 `modakpin.taesunglab.com` → `https://camp.taesunglab.com` 301 리다이렉트 규칙 추가 (이름만 듣고 주소를 직접 치는 사람용). 리다이렉트 규칙은 **프록시(주황 구름)가 켜진 DNS 레코드**가 있어야 동작하므로 `modakpin` 레코드(예: AAAA `100::`, 프록시 켬)를 먼저 만든다
  - 완료 조건: `https://camp.taesunglab.com` 지도 동작, `/camps.json` 200
- [~] **T5-6 검색 등록 (사람 작업)**
  - 구글 서치콘솔: `taesunglab.com` 도메인 속성이 이미 있음 → Sitemaps에 `https://camp.taesunglab.com/sitemap.xml` 제출만
  - 네이버 서치어드바이저: `https://camp.taesunglab.com` 별도 등록 → HTML 파일 방식(파일을 `apps/web/public/`에 넣고 재배포) 또는 메타태그(`NEXT_PUBLIC_NAVER_SITE_VERIFICATION`) → sitemap 제출
  - 완료 조건: 두 곳 sitemap 상태 "성공"
- [x] **T5-7 광고/제휴 슬롯**
  - 작업: `AdSlot` 컴포넌트(애드핏), 상세 하단 "추천 캠핑용품" 제휴 링크 영역, 제휴 고지 문구
  - 완료 조건: 환경변수 없을 때 슬롯 미렌더(빌드 에러 없음)
- [x] **T5-8 개인정보처리방침 + 이용 안내 페이지**
  - 작업: `/privacy` 정적 페이지 — 위치 정보(내 위치 버튼, 브라우저에서만 사용하고 서버에 저장하지 않음), 광고(애드핏 쿠키), 제휴 링크, 문의처 `contact@taesunglab.com`. 푸터에 링크. **앱 스토어 심사에서 이 URL을 요구함**
  - 완료 조건: `out/privacy/index.html` 존재, 모든 페이지 푸터에 링크
- [x] **T5-9 방문 통계**
  - 작업: Cloudflare Web Analytics(쿠키 없음, 무료) 스크립트를 토큰 환경변수(`NEXT_PUBLIC_CF_ANALYTICS_TOKEN`)로 삽입. 값 없으면 미출력. 개인정보처리방침에 한 줄 추가
  - 완료 조건: 환경변수 있을 때만 스크립트가 HTML에 포함
- [~] **T5-10 애드핏 매체 등록 (사람 작업)**
  - 카카오 애드핏 → 매체 추가 → 매체명 `모닥핀`, 고유값 `https://camp.taesunglab.com` (**등록 후 URL 수정 불가 → 반드시 최종 도메인으로**)
  - 승인 후 광고단위 생성 → ID를 GitHub Actions env `NEXT_PUBLIC_ADFIT_UNIT_*`에 입력 → 재배포
  - 완료 조건: 프로덕션에서 광고 노출

### Phase 5B — 출발지와 도로 거리 (첫 배포 전)

> 목표 시기는 2027년 1월 둘째 주이고 빠듯하다. 늦어져도 비교와 출발지는 뺀 채로 출시하지 않는다.

> 비교표, 같은 항목 숨기기, 링크 공유, 가격 메모는 T4-7에서 끝났다. 여기서는 출발지와 실제 도로 거리를 더한다.
>
> 비교표에 더할 줄 (숫자는 예시):
>
> | | A 캠핑장 | B 캠핑장 | C 캠핑장 |
> |---|---|---|---|
> | 민수네 (경기 광주시) | 62km · 1시간 5분 | 41km · 50분 | 98km · 1시간 30분 |
> | 출발지 2 (대전 서구) | 120km · 1시간 40분 | 155km · 2시간 5분 | 70km · 1시간 |
> | 제일 오래 걸리는 사람 | 1시간 40분 | 2시간 5분 | 1시간 30분 |
>
> 공통 규칙:
> - 출발지는 1~4곳이다. 집 주소가 아니라 **시·군·구청 위치**를 기준으로 하고, 화면에도 그렇게 적는다.
> - 시간은 막히지 않을 때 기준이다. 화면에 "막히지 않을 때 기준"이라고 적는다. 거리는 가장 빠른 길의 거리이고, 최단 거리가 아니다.
> - 추천 순서는 **제일 오래 걸리는 사람의 시간이 짧은 순**이다. 같으면 시간 합이 짧은 순.
> - 배를 타야 하는 구간은 계산에서 뺀다. 도로가 1.5km 넘게 떨어진 캠핑장도 값을 비운다. 값이 없으면 "도로 거리를 알 수 없음 (직선 N km)"으로 쓰고 추천 순서의 맨 뒤에 둔다. 직선거리를 도로 거리와 섞어 순위를 매기지 않는다. 좌표가 없는 캠핑장은 "캠핑장 확인 필요"로 쓰고 역시 맨 뒤에 둔다.
> - 캠핑장끼리 우열이나 점수를 매기지 않는다. 차이만 보여 준다.
> - **총 거리와 시간만 보여 준다.** 지도에 길 선을 그리지 않고, 길 안내도 만들지 않는다. OSRM은 숫자를 미리 계산할 때만 쓴다.
> - **출발지 이름은 바꿀 수 있다.** 기본값은 "출발지 1", "출발지 2"이고, "민수네"처럼 고칠 수 있다. 지도 핀, 비교표, 공유 링크에 같은 이름이 나온다.

- [x] **T5B-1 출발지 목록**
  - 작업: 전국 시·군·자치구(세종시, 제주시, 서귀포시 포함)의 이름과 시·군·구청 좌표를 `apps/web/public/origins.json`으로 만든다. 좌표는 OpenStreetMap 한국 데이터에서 얻고, 빠진 곳은 저장과 재배포가 허용된 공공데이터로 채운다. **VWorld 지오코더는 결과를 저장할 수 없으므로 쓰지 않는다**(10장). 시도 이름은 캠핑장 데이터와 같은 새 이름을 쓴다. 4.3장에 `Origin` 타입을 추가한다
  - 완료 조건: zod 검증과 단위 테스트 통과 — 개수가 작업 시점의 행정구역 수와 같음, `code` 중복 없음, 좌표가 모두 국내, "경기도 광주시"와 광주광역시의 구가 구분됨. 좌표를 기억으로 채우지 않는다. 출처 URL과 이용 조건은 `docs/research/origins.md`에, 출발지 수는 10장에 기록
- [x] **T5B-2 도로 거리 계산**
  - 작업: `jobs/road-distance` — Geofabrik 한국 데이터(약 300MB)로 OSRM 자동차 경로 데이터를 만들고, 전 출발지 × 전 캠핑장의 거리와 시간을 `table` 한 번으로 계산해(km와 분은 정수로 반올림) `/road/<code>.json`을 쓴다. 배편은 `exclude: ['ferry']`로 뺀다. 캠핑장 좌표에서 가장 가까운 도로까지가 1km를 넘으면 목록을 로그로 남긴다. 사람이 확인할 10개 구간(수도권, 강원 산간, 제주 안, 먼 곳을 섞음)의 계산값을 `docs/road-check.md`에 표로 만든다
  - 완료 조건: 작은 가짜 결과로 단위 테스트 통과(경로 없음, 먼 도로, 반올림). 실제 데이터로 실행해 출발지 수만큼 파일이 생기고, 육지 출발지에서 제주 캠핑장은 `null`, 제주시에서는 값이 있음. 파일 크기(gzip), 걸린 시간, 최대 메모리를 10장에 기록
- [x] **T5B-3 매일 배포에 연결**
  - 작업: `daily.yml`에서 스냅샷 내보내기와 빌드 사이에 계산을 넣는다. OSRM 경로 데이터는 GitHub Actions 캐시에 두고 한 달에 한 번만 새로 받아 만든다. 거리 표는 매일 다시 계산해 새 캠핑장도 들어가게 한다. 실패하면 배포를 멈춘다(기존 사이트 유지). 거리 파일은 빌드에서 읽지 않으므로 CI와 로컬에서는 없어도 빌드된다(E2E는 `page.route`로 가짜 응답을 준다). `_headers`에 CORS를 추가한다
  - 완료 조건: YAML 파싱 성공, 각 단계 명령이 로컬에서 동작, `check-assets` 90% 미만, 거리 파일이 없는 상태에서도 빌드 성공
- [~] **T5B-4 도로 거리 확인 (사람 작업)** — 선행: T5B-2
  - `docs/road-check.md`의 10개 구간을 네이버 지도나 카카오맵의 자동차 길찾기와 비교한다. 막히지 않는 시간대(밤이나 이른 아침)에 본다
  - 완료 조건: 거리는 15%, 시간은 20% 안이면 통과. 많이 다른 구간은 10장에 적고 계산을 고칠지 정한다. T5B-5~7은 이 확인을 기다리지 않고 진행하되, 첫 배포(T5-5)는 확인한 뒤에 한다
- [x] **T5B-5 출발지 고르기**
  - 작업: 시·군·구 이름으로 검색해 1~4곳을 고르고 뺀다. "내 위치" 버튼은 가장 가까운 시·군·구청을 출발지로 넣는다(위치는 브라우저 안에서만 쓴다). 지도에는 출발지마다 다른 색 핀을 꽂는다. 캠핑장(동그라미)과 헷갈리지 않게 **집 모양**으로 그리고, 고른 출발지가 있을 때 지도 범례에 "출발지"와 이름을 더한다. 시·군·구청이나 정류장 같은 다른 시설은 지도에 표시하지 않는다. 출발지 이름을 고칠 수 있게 한다(10자까지, 비우면 기본값으로 돌아감). 고른 출발지와 이름은 URL에 `from`으로 저장한다. URL에서 읽은 이름도 길이를 자르고 글자로만 표시한다. 비교 링크에도 함께 들어간다
  - 완료 조건: Playwright — 추가·삭제, 4곳을 넘으면 막힘, 그 URL로 다시 열면 같은 출발지와 이름, 특수문자가 든 이름도 그대로 보임, 고르기 전에는 `/origins.json`과 `/road/`를 받지 않음. 360px에서 가로 스크롤 없음
- [x] **T5B-6 모두에게 덜 먼 순 목록**
  - 작업: `packages/camp-data`에 순위 순수 함수를 두고, 필터를 통과한 캠핑장을 위 추천 순서로 보여 준다. 출발지가 1곳이면 "가까운 순"이다. 각 줄에 출발지별 시간과 "비교에 담기"를 둔다. 휴장 캠핑장은 목록에서 뺀다
  - 완료 조건: 순위 단위 테스트(1곳, 여러 곳, 동점, `null`은 맨 뒤), Playwright — 필터를 바꾸면 목록도 바뀜, `/road/` 요청은 고른 출발지 수만큼만
- [x] **T5B-7 비교표에 도로 거리**
  - 작업: 비교표(지도 위 시트와 담은 것 비교 창 둘 다)에 출발지별 "거리 · 시간" 줄과 "제일 오래 걸리는 사람" 줄을 넣는다(출발지가 2곳 이상일 때). T4-7의 "내 위치에서 거리"(직선)는 없앤다. 계산 기준 안내와 "도로 정보: © OpenStreetMap contributors (ODbL)" 표기를 넣고, 거리 파일도 ODbL로 받을 수 있다고 이용 안내에 적는다. `/privacy`의 위치 정보 문구를 동작에 맞게 고치고, 출발지(시·군·구)와 직접 적은 이름이 공유 링크에 들어간다고 적는다
  - 완료 조건: 비교 행 단위 테스트, Playwright — 공유 링크로 열면 캠핑장·출발지·거리가 그대로 보임, 없는 캠핑장이나 출발지가 섞인 링크도 열림, 메모는 링크에 없음, 거리 파일을 못 받으면 안내와 "다시 시도" 표시

### Phase 6 — 앱 (Capacitor) — 웹 출시 후

> **선행: T5-5가 `[x]`여야 한다.** 아니면 루프는 Phase 6에 들어가지 않고 종료한다 (T6-1·T6-4가 배포된 `/camps.json`을 전제로 한다).
> 이 PC에는 Android SDK·Java가 없고 iOS 빌드는 macOS가 필요하다. 에뮬레이터·실기기 확인은 루프가 못 하므로 `[~]`로 둔다.

- [ ] **T6-1 apps/app 생성**
  - 작업: Vite + React, `map-core`·`camp-data`·`ui` 재사용, `loadCamps(NEXT_PUBLIC_SITE_URL)`로 목록 로드(Vite `envPrefix`에 `NEXT_PUBLIC_` 추가). 상세는 웹 상세 페이지(`/camp/<id>/`)를 연다. 앱 안에서 직접 그릴지는 이 태스크 시작 때 사람이 정한다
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
  - 앱 웹뷰에서 `/camps.json`이 CORS로 막히지 않는지 확인, 막히면 `apps/web/public/_headers` 수정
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
pnpm --filter @modakpin/web exec wrangler deploy --dry-run   # 배포 설정을 건드린 태스크
```

---

## 8. 품질 기준

- TypeScript `strict`, `any` 금지(불가피하면 주석으로 사유).
- `packages/db`는 jobs에서만 import. **web·app은 import 금지** (정적 JSON만 사용). Biome이 막는다.
- 내보내는 JSON은 빌드 때 zod 스키마를 통과한 값만 쓴다.
- 지도에는 필터를 통과한 캠핑장을 **전부** 올린다. 개수를 자르지 않는다.
- 이미지: 고캠핑 원본 URL 사용, `next/image`는 `unoptimized` (정적 내보내기).
- 접근성: 버튼에 `aria-label`, 지도 외에 리스트 뷰 제공.

---

## 9. 하네스 / 루프 규칙

루프 규칙 원문은 **[CLAUDE.md](CLAUDE.md)** 에 있다 (모든 agent에 자동 주입됨). 규칙을 바꿀 땐 CLAUDE.md만 고친다. 무인 권한은 `.claude/settings.json`(허용: pnpm·node·git add/commit, 금지: `.env*` 읽기, `git push`, `reset --hard`).

**루프 구동 방식 (권장)**: 태스크마다 새 세션을 여는 헤드리스 실행. `/loop`은 터미널이 열려 있어야 하고 한 세션에 컨텍스트가 계속 쌓인다. 실행 스크립트는 [scripts/run-loop.sh](scripts/run-loop.sh)이다. `BLOCKED.md`가 생기거나 새 커밋이 없으면 멈춘다.

```bash
bash scripts/run-loop.sh      # 태스크 1개
bash scripts/run-loop.sh 5    # 최대 5개
```

### 9.1 에이전트 역할 분담

main이 상태(PLAN.md, git)를 독점하고, sub agent는 격리된 컨텍스트에서 일하고 결과만 돌려준다.

| 역할 | 수 | 하는 일 | 하지 않는 일 |
|---|---|---|---|
| **main** | 1 | 다음 `[ ]` 선택, 관련 장 읽기, 위임 범위 결정, 완료 조건·7장 검증 실행, 체크박스 갱신, 커밋, `BLOCKED.md`, 사람 작업 체크리스트 출력 | 큰 구현 코드 직접 작성 |
| **researcher** (`.claude/agents/researcher.md`) | 필요 시 | Wrangler·Cloudflare 한도 문서(T5-3, T5-4), 고캠핑 실제 응답 분석(T1-1), 라이브러리 API 확인. 메모는 `docs/research/`에만 | 코드·설정 수정 |
| **implementer** | 태스크당 1 | 한 태스크의 코드·테스트 작성. 수정 경로는 해당 태스크 패키지로 제한 | PLAN.md 수정, 커밋, 범위 밖 수정 |
| **verifier** (새 컨텍스트) | 태스크당 1 | 완료 조건과 7장 명령 재실행, diff가 범위 안인지, 8장 품질 기준(`any`, web의 db import 등) 위반 여부 검토 | 코드 수정 |

흐름: main 선택 → (researcher) → implementer → verifier → main이 통과 시 체크+커밋, 실패 시 implementer에 재위임(같은 실패 3회째면 `BLOCKED.md`).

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
| 2026-12-24 | **조회 API 제거, 정적 JSON으로 전환** (2026-12-16 "API는 Hono Worker로 분리" 결정을 대체). 이유: 데이터는 하루 한 번만 바뀜, 첫 화면(전국)이 API 최대 2,000건에 걸려 약 1,100곳이 빠짐, 방문자가 꾸준하면 Neon 무료 100 CU-hours를 약 17일에 소진(neon.com 요금 문서 확인). 함께 제거: `apps/worker`, Hono, PostGIS, TanStack Query, `packages/api-client`. Neon은 동기화용으로 유지 |
| 2026-12-24 | 캠핑장 `id`는 DB 순번 대신 고캠핑 `contentId` (URL·즐겨찾기 유지). 삭제는 받은 건수 = `totalCount`일 때만. 로컬·루프는 개발용 Neon 브랜치만 사용하고 운영 마이그레이션은 `daily.yml`에서 실행 |
| 2026-12-30 | TypeScript 7과 Next.js 16.5 빌드 호환 확인(T4-0). Next.js가 프로젝트의 `tsc`를 직접 쓰므로 버전을 따로 고정하지 않는다 |
| 2026-12-30 | 휴장 캠핑장(106곳)은 빼지 않고 지도에 두되 시트와 상세 페이지에 "휴장"으로 표시한다 (`suspended` 필드) |
| 2026-12-30 | `hasPower: false`는 "전기 불가 확인"이 아니라 부대시설 목록에 전기가 없다는 뜻이다(소개글에는 전기를 쓸 수 있다고 적힌 곳도 있음). 화면에는 "전기 불가"로 쓰지 않는다 |
| 2026-12-30 | **정보 없음 문구: "캠핑장 확인 필요"**. `hasPower`가 `null` 또는 `false`, `petAllowed`·`winterOpen`이 `null`일 때 쓴다 |
| 2026-12-30 | 좌표 없는 캠핑장(8곳)은 주소와 외부 지도 링크만 보여 준다 (T1-7). VWorld 지오코더는 결과를 저장장치나 DB에 저장할 수 없어(공식 API 2.0 문서) 쓰지 않는다 |
| 2026-12-30 | `/camps.json` 크기 실측: 3,108곳, gzip 175.7KB (상한 500KB) |
| 2026-12-30 | 정적 파일 수 실측: 상세 페이지당 4개, 전체 약 12,600개로 무료 한도(20,000개)의 63%. 캠핑장이 약 4,300곳을 넘으면 점검이 실패한다(90%) |
| 2026-12-30 | 웹 빌드는 Turborepo 캐시를 끈다. 결과 파일이 4만 개가 넘어 캐시에 넣는 시간(5분 이상)이 빌드(약 70초)보다 길다 |
| 2026-12-30 | `wrangler deploy`가 출력하는 "Read N files"에는 폴더도 들어간다(약 22,000). 한도에 드는 파일 수는 `check-assets`가 센 값(약 12,600)이다 |
| 2026-12-30 | 비교 기능(T4-7): 부대시설이 목록에 없으면 "없음"이 아니라 "-"로 쓴다(원본에 없다는 뜻일 뿐이다). 가격 정보는 원본에 없어 메모로 대신한다. 육각형 점수, 동행별 버튼, 출발지 여러 곳은 넣지 않는다 |
| 2026-12-30 | `/camps.json` 크기 재측정: `facilities`, `petSmallOnly` 추가 후 3,116곳, gzip 188.2KB (상한 500KB) |
| 2026-12-30 | **출발지와 도로 거리를 첫 출시에 넣는다** (같은 날 T4-7의 "출발지 여러 곳은 넣지 않는다"를 대체). 한 번에 최대 4곳, 직선이 아니라 도로 거리와 시간으로 비교한다. Phase 5B |
| 2026-12-30 | 도로 거리는 OSRM으로 미리 계산해 정적 파일로 둔다. 길찾기 API는 가까운 순으로 세우려면 출발지 하나에 약 3,100번 물어야 해서 무료 한도에 맞지 않는다. 한계: 시·군·구청 기준이라 넓은 지역은 실제와 다르고, 정체는 반영하지 못한다 |
| 2026-12-30 | 출발지 이름을 바꿀 수 있게 한다(T5B-5). 가는 길을 선으로 그리는 것은 하지 않는다. 경로가 약 72만 개(출발지 약 230 × 캠핑장 3,116)라 경로당 200~500바이트로만 잡아도 150~350MB(어림값)다. 총 거리와 시간만 보여 준다 |
| 2026-12-30 | 비교는 두 가지다(T4-8). 지도에서 고른 곳은 그 자리에서 바로 비교하고, 담은 곳은 비교 창에서 본다. 두 목록은 서로 영향을 주지 않는다 |
| 2026-12-30 | OSRM 확인: npm `@project-osrm/osrm` 26.10.0은 Node 22.9 이상을 지원하고 미리 빌드한 파일을 내려받는다(릴리스에 Windows x64 있음). Docker는 필요 없다. 기본 자동차 프로필에서 `ferry`를 제외할 수 있다. 실제 설치와 실행은 T5B-2에서 확인한다 |
| 2026-12-30 | OpenStreetMap 데이터는 ODbL이다. 거리 표가 공유 의무가 있는 "파생 데이터베이스"인지는 해석이 갈리므로, 안전하게 출처를 표시하고 거리 파일도 ODbL로 공개한다. 캠핑장 정보는 별개 데이터라 섞지 않고 파일을 나눈다 |
| 2026-12-30 | 출발지는 230곳(시·군·자치구 227 + 세종, 제주시, 서귀포시)이고 `/origins.json`은 gzip 약 4KB다. 청사 좌표를 못 찾은 8곳은 바로 옆 지점을 썼다(`docs/research/origins.md`). 캠핑장 데이터의 세종 지역명은 읍·면·동이라 출발지 이름과 다르다 |
| 2026-12-30 | 도로 거리 실측(T5B-2, 개발 PC): 경로 데이터 만들기 약 3분(내려받기 포함), 최대 메모리 약 5GB, 디스크 1.9GB. 230 × 3,108곳 계산은 약 10초, 메모리 약 0.5GB. 파일은 230개, 모두 13MB, 하나에 gzip 최대 17.9KB. 도로 거리는 직선의 약 1.3배(중앙값)이고 직선보다 짧은 값은 없었다 |
| 2026-12-30 | 다리 없는 섬의 캠핑장은 바다 건너 육지 도로에 붙어 틀린 거리가 나온다(여수 개도, 사천 신수도). 가장 가까운 도로가 1.5km를 넘으면 값을 비운다(11곳). 그보다 가까운 섬은 걸러지지 않는다(예: 사천 마도 972m). 서울 기준으로 값이 없는 곳은 제주, 울릉, 섬을 합쳐 76곳이다 |
| 2026-12-30 | 원본 좌표가 틀린 캠핑장이 있다. 의령군 "연화동권역 야영장"은 좌표가 제주도다. 고치지 않고 원본대로 둔다 |
| 2026-12-30 | OSRM은 경로에 `.osrm`으로 시작하는 폴더가 있으면 파일을 찾지 못한다. 그래서 데이터 폴더는 `jobs/road-distance/graph/`다 |
| 2026-12-30 | 사이트 목표를 "위치와 비교"로 정했다. 예약은 받지 않고 밖으로 보낸다(T4-9). 3,116곳 중 홈페이지가 있는 곳은 1,782곳, 전화도 홈페이지도 없는 곳은 777곳이라 네이버 검색 링크는 모든 캠핑장에 둔다 |
| 2026-12-30 | 배포 러너를 `ubuntu-26.04`로 고정한다. OSRM의 Linux 실행 파일이 GLIBC 2.43을 요구해 `ubuntu-latest`(24.04)에서는 실행되지 않는다. 러너 메모리는 공개 저장소 16GB, 비공개 8GB이고 경로 데이터 만들기는 약 5GB를 쓴다. CI의 `road` 작업이 실행 여부를 미리 확인한다 |
| 2026-12-30 | 덜 먼 순 목록(T5B-6)은 20곳씩 보여 준다. 출발지 여러 곳 중 하나라도 도로 거리를 모르는 캠핑장은 맨 뒤에 둔다. 출발지 창을 닫으면 목록이 열린다. 거리를 처음 보여 주는 화면이라 OpenStreetMap 출처 표기를 여기에도 넣었다 |
| 2026-12-30 | 공공데이터포털(`apis.data.go.kr`)은 해외 IP 일부의 접속을 막는다. 첫 배포에서 GitHub 러너가 접속 시간 초과로 실패했다. check-host.net으로 15곳을 두 번 재니 결과가 같았다(8곳 성공, 7곳 실패). 같은 러너에서 재시도해도 소용없어 `daily.yml`이 새 러너로 최대 5번 옮겨 가며 받는다. 그래도 자주 실패하면 한국 서버를 거치는 방법을 검토한다 |
| 2026-12-30 | 방문 통계(T5-9)는 Cloudflare가 운영 사이트에 스크립트를 자동으로 넣는 것을 확인했다. 두 번 세지 않게 우리가 넣던 스크립트와 `NEXT_PUBLIC_CF_ANALYTICS_TOKEN`은 없앴다 |
| 2026-12-30 | VWorld는 키가 틀려도 HTTP 200으로 XML 오류를 준다. 지도 그림을 연달아 6번 못 읽으면 배경을 OSM으로 바꾼다 |
| 2026-12-30 | 정적 파일은 출발지 수(약 230개)만큼 늘어난다. 약 12,800개로 무료 한도의 64% 예상 |

## 11. 착수 전 사람이 할 일

> **루프 시작 전 최소 필수**: 고캠핑 활용신청(키), Neon 프로젝트(연결 문자열), GitHub 저장소. 나머지는 해당 Phase 전까지.

- [x] 공공데이터포털에서 "한국관광공사_고캠핑 정보" 활용신청 → `GOCAMPING_SERVICE_KEY`
- [x] 고캠핑 데이터 이용허락 범위 확인: **제한 없음** (공공데이터포털 표기, 광고 게재 가능) — 2026-12-30
- [x] Neon 가입 → 프로젝트 생성(리전: 가까운 아시아 리전) → **개발용 브랜치 `dev` 생성** → `dev`의 연결 문자열 2종(pooled, direct)을 루트 `.env.local`에 입력. 운영(기본) 브랜치 문자열은 이 PC에 두지 않고 T5-5에서 GitHub Secrets에만 넣는다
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

## 12. 출시 후 검토할 기능

루프는 이 장을 실행하지 않는다. 하기로 정하면 6장에 태스크로 옮긴다.

**반응을 보고 정한다**

| 기능 | 내용 |
|---|---|
| "누구랑" 버튼 | 키즈, 반려견, 초보, 친구·단체. 누르면 맞는 조건이 자동으로 켜진다 |
| "텐트 없어요" 버튼 | 글램핑과 카라반만 보기 |
| 육각형 그래프 | 캠핑장 특징을 한눈에. 비교 화면에서 겹쳐 보기 |
| 정보 수정 요청 | 틀린 정보를 알려 주는 버튼 |

**만든 기능 다듬기** (없어도 출시할 수 있다)

| 항목 | 내용 |
|---|---|
| 비교표의 전화·홈페이지 링크 | 지금은 캠핑장 이름을 눌러 상세 페이지에서 본다 |
| 상세 페이지의 "비교에 담기" 버튼 | 지금은 지도에서만 담는다. 목록에서 담기는 T5B-6에 있다 |
| 지도 위 비교의 메모와 링크 공유 | 지금은 담은 것 비교 창에만 있다 |
| 좌표 없는 캠핑장 8곳 | 지도에 핀이 없다. 검색, 지역별 목록, 덜 먼 순 목록의 맨 뒤에 나오고 상세 페이지에서 주소와 네이버·카카오 지도 링크를 보여 준다. 고캠핑에 좌표가 생기면 핀도 저절로 생긴다 |
| 묶인 핀의 번호 | 지도를 멀리서 보면 핀이 묶여 고른 번호가 보이지 않는다 |
| 상세 페이지에서 돌아올 때 지도 위치 | 고른 곳은 남지만 지도는 전국 화면으로 돌아간다 |

**나중에, 안 할 수도 있다**

| 기능 | 미룬 이유 |
|---|---|
| 지도에 가는 길을 선으로 표시 | 용량이 크다(10장). 총 거리와 시간만 보여 주기로 했다 |
| 해·산 그림자 시간 | 맞는지 확인하기 어렵다 |
| 별 잘 보이는 곳 | 빛 공해 데이터를 따로 구해야 한다 |
| "누구랑 갔어요?" 투표 | 서버와 이용자가 있어야 한다 |
| 내 취향 육각형으로 찾기 | 육각형 그래프가 먼저다 |
| 자연휴양림, 펜션 추가 | 캠핑장이 먼저 자리 잡아야 한다 |

**하지 않는다**: 가성비·가격 점수(데이터 없음), 호텔·모텔, 예약 기능.
