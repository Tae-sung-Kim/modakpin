# 모닥핀

전국 캠핑장 약 3,100곳을 지도에서 고르고 나란히 비교하는 사이트입니다. 여럿이 출발할 때 **모두에게 덜 먼 캠핑장**을 실제 도로 시간으로 찾아 줍니다.

**https://camp.taesunglab.com**

![고른 캠핑장 세 곳을 지도 위에서 비교하는 화면](docs/images/compare.png)

## 할 수 있는 일

- 지도에서 핀을 누르면 그 자리에서 바로 비교합니다. 페이지를 옮기지 않습니다.
- 출발지를 4곳까지 넣으면 제일 오래 걸리는 사람의 시간이 짧은 순서로 캠핑장을 보여 줍니다.
- 전기, 반려견, 겨울 운영, 유형으로 거르고 이름, 지역, 반경으로 찾습니다.
- 고른 조건과 비교 목록이 주소에 담겨서, 링크만 보내면 같은 화면이 열립니다.

![두 출발지에서 덜 먼 순서로 보여 주는 목록](docs/images/rank.png)

## 구조

혼자 운영하는 서비스라 **고정비가 들지 않는 것**을 조건으로 잡았습니다. 그래서 요청을 처리하는 서버를 두지 않고, 하루 한 번 만든 정적 파일만 내보냅니다.

```mermaid
flowchart LR
  A[고캠핑 공공데이터] -->|매일 새벽| B[(Neon Postgres)]
  B --> C[캠핑장 JSON]
  D[OpenStreetMap 도로] -->|OSRM| E[출발지별 거리 JSON]
  C --> E
  C --> F[Next.js 정적 빌드]
  E --> F
  F --> G[Cloudflare]
```

왼쪽부터 빌드까지는 GitHub Actions에서 돕니다. 한 단계라도 실패하면 배포하지 않으므로 이미 떠 있는 사이트는 그대로 남습니다.

| 폴더 | 하는 일 |
|---|---|
| `apps/web` | Next.js 화면 |
| `packages/map-core` | OpenLayers 지도. React를 쓰지 않아 다른 앱에서도 쓸 수 있습니다 |
| `packages/camp-data` | 거르기, 검색, 거리, 순위 계산 |
| `packages/types` | 데이터 형식과 검증(zod) |
| `packages/db` | DB 스키마(Drizzle) |
| `jobs/sync-gocamping` | 고캠핑 데이터를 받아 DB에 저장 |
| `jobs/export-snapshot` | DB를 JSON 파일로 저장 |
| `jobs/road-distance` | 도로 거리와 시간 계산 |

## 풀어야 했던 문제

**길찾기 요금 없이 도로 거리 보여 주기.** 방문자가 볼 때마다 길찾기 API를 부르면 돈이 듭니다. 출발지를 시·군·구청 230곳으로 정하고, 캠핑장까지의 거리 약 71만 개를 배포할 때 OSRM으로 미리 계산합니다. 브라우저는 고른 출발지의 파일(gzip 약 18KB)만 받습니다.

**"모두에게 덜 먼 곳" 정하기.** 평균으로 줄을 세우면 한 사람만 아주 먼 곳이 위로 올라올 수 있습니다. 그래서 제일 오래 걸리는 사람의 시간을 먼저 보고, 같으면 합을 봅니다. 도로 거리를 모르는 곳은 직선거리로 섞지 않고 맨 뒤에 둡니다. (`packages/camp-data/src/index.ts`의 `rankCamps`)

**섬까지의 틀린 거리 거르기.** 다리 없는 섬은 바다 건너 육지 도로에 붙어 그럴듯한 숫자가 나왔습니다. 배편을 빼고, 가장 가까운 도로가 1.5km 넘게 떨어진 곳은 값을 비웁니다. 그보다 가까운 섬은 아직 걸러지지 않습니다.

**일부 해외 서버를 막는 공공데이터포털.** GitHub Actions 컴퓨터에 따라 접속이 막혔고, 같은 컴퓨터에서는 다시 시도해도 소용없었습니다. 막히면 새 컴퓨터로 옮겨 최대 5번까지 받습니다. (`.github/workflows/daily.yml`)

**정보 없음과 불가능 구분하기.** 원본에 값이 비어 있으면 "안 됨"이 아니라 "캠핑장 확인 필요"로 보여 줍니다.

## 실행

Node 24 이상과 pnpm이 필요합니다. DB나 키가 없어도 샘플 캠핑장 5곳으로 열립니다.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

```bash
pnpm typecheck && pnpm lint && pnpm test
pnpm build && pnpm --filter @modakpin/web e2e
```

실제 데이터와 도로 거리까지 만들려면 `.env.example`을 보고 값을 채운 뒤 `daily.yml`의 순서대로 실행합니다. 도로 데이터를 만들 때 메모리가 약 5GB 필요합니다.

## 만든 방법

무엇을 만들고 뺄지, 어떤 조건으로 고를지는 직접 정했고, 코드는 AI(Claude Code)와 함께 작성했습니다. 결정과 이유는 [PLAN.md](PLAN.md) 10장에 있습니다.

## 데이터 출처

- 캠핑장 정보: 한국관광공사 고캠핑
- 배경지도: VWorld
- 도로 정보: © OpenStreetMap contributors. 계산한 거리 파일(`/road/*.json`)은 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)로 쓸 수 있습니다.
