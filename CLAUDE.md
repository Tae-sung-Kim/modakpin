# 모닥핀 (Modakpin) — 하네스 규칙

이 저장소는 [PLAN.md](PLAN.md)를 위에서부터 실행하는 루프다. 역할·모델·스킬 배정은 PLAN.md 9.1, agent 정의는 `.claude/agents/`.

## 루프 규칙

0. **시작할 때 먼저 확인.** `BLOCKED.md`가 있으면 아무것도 하지 말고 종료한다 (사람이 원인을 풀고 파일을 지우면 재개). 6장에 `[ ]`가 없어도 종료한다.
1. **한 번에 태스크 하나.** PLAN.md 6장에서 가장 위의 `[ ]` 태스크를 고른다. `[~]`(사람 대기)와 `[x]`는 건너뛴다. 선행 조건이 적힌 태스크(예: Phase 6 → T5-5)는 선행이 `[x]`가 아니면 종료한다.
2. 시작 전에 해당 태스크의 작업, 완료 조건, 관련 장(데이터 모델, 데이터 파일 명세, 배포 구조)과 6장 머리말 규칙(DB 테스트, 필수 입력, E2E, 브랜치)을 읽는다.
3. 태스크 범위 밖의 **패키지**는 수정하지 않는다. 루트 설정 파일(`package.json`, `pnpm-workspace.yaml`, `turbo.json`, `biome.json`, `.gitignore`, `.env.example`)은 태스크가 필요로 할 때 수정해도 된다. 다른 패키지 수정이 필요하면 새 태스크를 6장에 추가하고 멈춘다.
4. 완료 조건 명령 + PLAN.md 7장 공통 검증을 실행한다. 실패하면 고치고 다시 돌린다. 같은 실패 2회째는 implementer를 `opus`로 1회 재시도, 3회째면 멈추고 `BLOCKED.md`에 원인을 기록한다. 횟수는 main이 한 세션 안에서만 센다. `BLOCKED.md`는 멈출 때만 만든다(파일이 있으면 규칙 0에 따라 다음 세션이 바로 종료되기 때문).
5. 통과하면 main이 PLAN.md 체크박스를 `[x]`로 바꾸고 `T번호: 요약` 형식으로 `develop`에 커밋한다. PLAN.md 수정과 커밋은 main만 한다. push는 사람이 한다. T0-1 이후에는 커밋할 때 pre-commit 훅(`biome check --staged` + `pnpm typecheck`)이 돈다. 훅이 실패하면 원인을 고치고 다시 커밋한다. `--no-verify`, `HUSKY=0`으로 우회하지 않는다.
6. 실제 API 응답·라이브러리 동작이 계획과 다르면 **코드를 계획에 억지로 맞추지 말고** main이 PLAN.md를 갱신한다(implementer는 차이를 보고만 한다). Wrangler·Cloudflare 설정은 작업 시점 공식 문서를 기준으로 한다.
7. 비밀값(키, DB URL, Cloudflare 토큰)은 절대 커밋하지 않는다. `.env.example`만 갱신한다. 필요한 값이 `.env.local`에 없으면 지어내지 말고 `BLOCKED.md`에 "필요한 값"을 적고 종료한다.
8. 사람 작업 태스크(`[~]`)는 건너뛴다. 처음 만났을 때 `HUMAN_TODO.md`에 그 체크리스트를 한 번만 적는다(이미 있으면 다시 적지 않는다). 이 파일은 그 태스크 커밋에 함께 넣는다. 사람이 끝내면 `[x]`로 바꾼다.
9. web(Next.js)에서 서버 전용 기능(Route Handler, ISR, `headers()`, `cookies()`, 미들웨어)을 쓰지 않는다. 필요해 보이면 멈추고 사람에게 묻는다(조회 API는 두지 않기로 했다, PLAN.md 10장). 예외: `app/sitemap.ts`, `app/robots.ts`는 빌드 때 정적 파일로 생성되므로 허용(`export const dynamic = 'force-static'`).

## 품질 (요약, 원문은 PLAN.md 8장)

- TypeScript strict, `any` 금지.
- `packages/db`는 jobs에서만 import. web·app은 금지.
- 로컬 `.env.local`에는 개발용 Neon 브랜치만 둔다. 운영 DB에 직접 접속하지 않는다.
- 도메인 하드코딩 금지. 절대 URL은 `NEXT_PUBLIC_SITE_URL`에서.

## 소통

- **세션을 시작하면 가장 먼저 Skill 도구로 `caveman:caveman`을 호출한다.** 말투를 흉내 내는 게 아니라 스킬을 실제로 불러온다. 이후 사용자 보고는 그 스킬 규칙을 따른다(짧고 쉬운 한국어). 코드·경로·에러 문자열은 그대로.
- **caveman은 채팅 응답에만 쓴다.** 파일(PLAN.md, CLAUDE.md, README, 문서, 코드, 커밋 메시지, 에러 메시지)은 보통 문체로 쓴다. 코드 주석만 caveman 문체를 써도 된다.
- 설치된 스킬을 먼저 찾아 쓴다 (PLAN.md 9.1 스킬 배정).
