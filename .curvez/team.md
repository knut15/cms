# 팀 구성 — 라운드 1~4 (CMS 대시보드 초기 구현)

curvez 플러그인의 서브에이전트 타입이 이 세션의 에이전트 레지스트리에 등록돼 있지 않아,
`general-purpose` 에이전트에게 **curvez 에이전트 정의 파일 경로를 직접 읽게 하는 방식**으로 대신한다.
역할·판단 기준·자체 검증 절차는 `plugins/curvez/agents/*.md` 원문을 그대로 따르게 한다.

## 판정: 팀이 필요한가 — 필요하다

- 레이어 4개 + 라우트 6개 + 컴포넌트 18종이 서로 다른 경로에 흩어진다
- 아키텍처 확정과 디자인 확정은 서로를 입력으로 쓰지 않는다 → 병렬 가능
- 파일 소유권이 경로로 깔끔하게 갈린다

## 파일 소유권 — 라운드별로 겹치지 않게 자른다

| 라운드 | 담당 | 소유(쓰기) 경로 | 읽기 전용 |
|---|---|---|---|
| 1 | `curvez-architect` | `.curvez/architecture.md`, `eslint.config.mjs` | `.curvez/profile.json`, `.curvez/requirements.md`, `tsconfig.json` |
| 1 | `curvez-designer` | `.curvez/design/**` | `.curvez/requirements.md`, `src/app/globals.css` |
| 2 | `domain+application` | `src/domain/**`, `src/application/**` | `.curvez/architecture.md`, `.curvez/research/domain-model.md` |
| 2 | `infrastructure` | `src/infrastructure/**`, `src/composition.ts` | 위와 같음 |
| 3 | `ui-kit` | `src/presentation/components/**`, `src/app/globals.css`, `src/app/layout.tsx` | `.curvez/design/**` |
| 4 | `routes` | `src/app/**` (layout.tsx 제외), `src/presentation/features/**` | 전부 |

라운드 2 의 두 담당은 `.curvez/research/domain-model.md` 의 **포트 인터페이스 계약**을 공유한다.
계약을 바꿔야 하면 직접 고치지 않고 `blocked_on` 에 `who: curvez-orchestrator` 로 돌린다.

## 오케스트레이터가 직접 한 것 (에이전트에게 넘기지 않았다)

경로가 여러 담당에 걸쳐 있어 병렬로 나눌 수 없거나, 라운드 간 계약이 되는 문서다.

- `.curvez/requirements.md` — 라운드 1 두 담당의 공통 입력
- `.curvez/research/nextjs-16.md` — 설치된 Next.js 16.3.1 문서에서 실측한 사실
- `.curvez/research/domain-model.md` — 라운드 2~4 의 타입 계약
- `.curvez/profile.json` 의 `commands` · `git` 확정, `package.json` 의 `typecheck` 스크립트
- 의존성 설치 (`chart.js` `react-chartjs-2` `motion` `@supabase/supabase-js` `clsx`) — `package.json` 충돌 방지
- `supabase/migrations/0001_dashboard_schema.sql`, `.env.example`

## 병렬을 순차로 강등한 지점

- 라운드 2 → 3 → 4 는 순차다. 라운드 3 의 UI 킷이 라운드 4 의 라우트에 import 되고,
  라운드 4 는 라운드 2 의 유스케이스 시그니처에 의존한다. 같은 파일을 만지지는 않지만
  **앞 라운드의 산출물이 없으면 뒤 라운드가 컴파일되지 않는다.**
- 라운드 3 의 `ui-kit` 과 라운드 2 의 `infrastructure` 는 경로가 안 겹치지만,
  `ui-kit` 이 `globals.css` 에 토큰을 심어야 하므로 라운드 1 디자이너 완료가 선행이다.
