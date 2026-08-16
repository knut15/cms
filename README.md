# CMS

내가 만든 앱들을 한곳에서 관리하는 **콘텐츠 관리자 대시보드**.

현재 `weather`(날씨 조회)와 `stamp`(스탬프 적립) 두 앱이 등록돼 있다. 앱 목록은 데이터에서 오므로 화면은 N개를 처리한다.

> **아직 무엇을 관리할지는 확정되지 않았다.** 그래서 이번 범위는 화면과 그 화면을 채우는 **데이터 경계**를 먼저 세우는 것이다. 관리 항목이 정해지면 도메인 포트의 구현체만 갈아끼운다.

## 기술 스택

![Next.js](https://img.shields.io/badge/Next.js-16.3.1-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.2.8-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?logo=tailwindcss&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4.5.1-FF6384?logo=chartdotjs&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-13.1.0-FFEC00)
![Supabase](https://img.shields.io/badge/Supabase-2.112.3-3FCF8E?logo=supabase&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11.20.0-F69220?logo=pnpm&logoColor=white)

시각화는 **Chart.js**(`react-chartjs-2`), 등장·전환 애니메이션은 **Motion**, 데이터베이스는 **Supabase** 가 맡는다. 서버 상태 라이브러리를 두지 않는다 — 조회가 전부 서버 컴포넌트에서 유스케이스를 직접 호출하는 형태라 클라이언트 캐시 계층이 필요 없다. 라우팅은 App Router 이고 TypeScript 는 `strict` 다. 패키지 매니저는 **pnpm 고정** — npm/yarn 을 쓰면 락파일이 갈라진다.

> **주의:** Next.js 16 은 학습 자료나 이전 버전과 다른 점이 많다. `params`/`searchParams` 는 `Promise` 라 `await` 해야 하고, `error.tsx` 의 두 번째 prop 은 `reset` 이 아니라 **`retry`** 이며, `PageProps<'/route'>`·`LayoutProps<'/route'>` 는 import 하지 않는 전역 헬퍼다. `use cache` 는 `cacheComponents: true` 를 켰을 때만 쓴다(이 프로젝트는 끄고 있다). 실측한 사실은 [`.curvez/research/nextjs-16.md`](./.curvez/research/nextjs-16.md) 와 `node_modules/next/dist/docs/` 에 있다.

## 시작하기

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Supabase 환경 변수가 없으면 **목 데이터로 동작한다.** 현재 어느 쪽인지는 `/settings` 화면에서 확인할 수 있다. 실제 DB 를 붙이려면 [`.env.example`](./.env.example) 을 `.env.local` 로 복사해 두 값을 채운다.

| 명령 | 설명 |
| --- | --- |
| `pnpm dev` | 개발 서버 (Turbopack) |
| `pnpm build` | 프로덕션 빌드 |
| `pnpm start` | 빌드 결과 실행 |
| `pnpm lint` | ESLint (flat config) — 계층 경계 규칙 포함 |
| `pnpm typecheck` | 타입 검사 (`tsc --noEmit`) |

테스트는 아직 없다. 화면이 확정되기 전이라 회귀 기준을 세울 근거가 없어서 의도적으로 두지 않았다.

## 화면

| 경로 | 이 화면에서 끝내야 하는 일 |
| --- | --- |
| `/` | 두 앱을 합친 상태를 30초 안에 파악하고 이상이 있는 앱으로 이동한다 |
| `/apps/[appId]` | 한 앱의 지표 추이와 최근 이벤트를 보고 문제 구간을 짚는다 |
| `/content` | 앱별 콘텐츠 항목을 필터로 좁혀 상태를 확인한다 |
| `/users` | 사용자 목록을 앱·상태로 좁혀 확인한다 |
| `/activity` | 두 앱에서 발생한 이벤트를 시간순으로 훑는다 |
| `/settings` | 앱 등록 정보와 연동 상태(Supabase)를 확인한다 |

목록 화면의 필터는 **URL 검색 파라미터**에 남는다(`?app=weather,stamp&status=published`). 새로고침해도 유지되고, 계약에 없는 값이 오면 무시하고 전체로 떨어진다 — 관리자가 주소를 손으로 고칠 수 있고 오타 하나로 화면이 죽으면 안 된다.

## 아키텍처

**DDD(Domain-Driven Design)** 4레이어를 적용한다. 지금 이 앱의 복잡도는 화면이 아니라 **관리 항목이 아직 미정이라는 사실**에 있다. 포트(인터페이스)를 도메인에 고정해 두면 목 데이터 → Supabase 전환이 인프라 한 층 교체로 끝난다.

```
presentation ──→ application ──→ domain
                                   ↑
infrastructure ────────────────────┘
```

| 레이어 | 경로 | 내용 |
| --- | --- | --- |
| `domain` | `src/domain/` | 엔티티·순수 계산·포트 선언. 프레임워크 import 0건 |
| `application` | `src/application/` | 유스케이스 6종. 포트에만 의존하고 직렬화 가능한 DTO 만 반환 |
| `infrastructure` | `src/infrastructure/` | 포트 구현(목 · Supabase), 환경 변수 |
| `presentation` | `src/presentation/` 와 `src/app/` | 컴포넌트·차트·애니메이션 / 라우트 |
| (레이어 밖) | `src/composition.ts` | 유일한 배선 지점. 목이냐 Supabase 냐를 여기서 고른다 |

`src/app/` 이 presentation 인 것은 프레임워크 제약이다 — App Router 는 `src/app/` 에만 둘 수 있다. 이 예외는 만료 조건과 함께 [`.curvez/architecture.md`](./.curvez/architecture.md) 의 `## 예외` 에 적혀 있다.

### 경계는 문서가 아니라 lint 가 강제한다

`ARCH-001` ~ `ARCH-016` 규칙을 `eslint.config.mjs` 의 `no-restricted-imports`/`no-restricted-globals`/`no-restricted-syntax` 로 집행한다. 도메인이 `react`·`next`·`chart.js`·`@supabase/*` 를 참조하거나, 안쪽 레이어가 바깥을 참조하면 **lint 가 실패한다.** 규칙을 넣을 때 위반을 일부러 심어 실제로 에러가 나는지 확인했다 — 설정 오류로 규칙이 로드되지 않아도 lint 는 조용히 통과하기 때문이다.

`eslint-disable` 로 계층 규칙을 끄지 마라. 위반은 대개 "이 코드가 잘못된 레이어에 있다"는 뜻이다. import 를 허용하지 말고 파일을 옮겨라.

### 문서

설계의 근거는 [`.curvez/`](./.curvez/) 에 있다.

| 문서 | 내용 |
| --- | --- |
| [requirements.md](./.curvez/requirements.md) | 화면 목표와 수용 기준 `AC-001` ~ `AC-013` |
| [architecture.md](./.curvez/architecture.md) | 레이어 정의 · 의존 방향 · 금지 import · 예외 · 결정 로그 |
| [decisions.md](./.curvez/decisions.md) | 라운드 간 충돌 판정 `D-001` ~ `D-004` |
| [design/tokens.md](./.curvez/design/tokens.md) | 디자인 토큰 87개(라이트·다크 동시) · 대비 검증 |
| [design/screens/](./.curvez/design/screens/) | 화면 6종 와이어프레임 (layout / states / responsive / a11y) |
| [design/components/](./.curvez/design/components/) | 컴포넌트 18종 스펙 (props / states / a11y / responsive) |
| [research/nextjs-16.md](./.curvez/research/nextjs-16.md) | 설치된 Next.js 16.3.1 에서 실측한 사실 |
| [research/domain-model.md](./.curvez/research/domain-model.md) | 도메인 타입 계약 |

## 데이터베이스

후보 스키마는 [`supabase/migrations/0001_dashboard_schema.sql`](./supabase/migrations/0001_dashboard_schema.sql) 에 있다. **아직 확정된 것이 아니라 제안이고, 실제 Supabase 인스턴스에 적용해 검증한 적이 없다.** 관리 항목이 확정되면 다시 쓴다.

RLS 는 정책 없이 켜 두었다. 로그인은 이번 범위 밖이지만, 나중에 인증을 붙일 때 "정책 없음 = 전부 거부" 에서 시작하는 편이 "RLS 꺼짐 = 전부 허용" 에서 시작하는 것보다 안전하다.

## 아직 안 된 것

- **Supabase 리포지터리는 실제 인스턴스로 검증되지 않았다.** 타입체크·린트만 통과했다
- 로그인·권한 — 범위 밖
- 관리 항목의 실제 CRUD — 항목 미정이라 목록·상세 표시까지만
- `/settings` 의 환경 변수별 설정 여부 체크리스트 — DTO 에 변수별 상태가 없다
- 좁은 화면(<640px) 카드 리스트 전환 — 코드는 있으나 실기기 확인 없음
