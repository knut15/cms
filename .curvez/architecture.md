# 아키텍처

> `curvez:architecture-setup` 이 채운다. 헤딩 문자열은 고정이다 — 구현 에이전트가 이 이름으로 찾는다.

프리셋: **DDD**. 스택: `nextjs` 단일 앱. `paths.web` = `.` (저장소 루트), 소스 루트는 `src/`.
바운디드 컨텍스트는 나누지 않는다. 단일 컨텍스트다.

규칙의 **선언**은 `## 금지 import` 표이고, **집행**은 `eslint.config.mjs` 의 계층 규칙이다. 둘 다 둔다.

## 레이어 정의

| 레이어 | 책임 | 여기 들어가는 것 | 여기 들어가면 안 되는 것 |
|---|---|---|---|
| `domain` | 비즈니스 규칙 그 자체. 가장 오래 산다 | 엔티티(App, MetricSeries, ActivityEvent, ContentItem, User), 값 객체, 불변식 검사, 순수 계산(KPI 증감·오류율 산출), 리포지터리·게이트웨이 **포트 인터페이스 선언** | 프레임워크 import, I/O, Supabase 클라이언트, 차트·애니메이션 라이브러리, 환경 변수 읽기, `new Date()`·`Date.now()`·`fetch`. 필요한 값은 전부 **인자로 받는다** |
| `application` | 유스케이스. 도메인 객체를 조립해 하나의 작업을 만든다 | 유스케이스 함수(`get-overview.ts`, `list-content.ts` 등), 입력·출력 DTO, 포트에 대한 의존 선언, 필터 조건 조합 | 구체 구현체 import, Supabase 호출, 컴포넌트, 라우트 객체, `searchParams`·`cookies()` 같은 요청 컨텍스트 직접 읽기 |
| `infrastructure` | 도메인이 선언한 포트의 **구현**. 바깥 세계와 붙는 유일한 곳 | Supabase 클라이언트, 리포지터리 구현, 목 데이터 구현, DTO↔도메인 매퍼, 환경 변수 로딩(`NEXT_PUBLIC_SUPABASE_*` 존재 판정 포함) | 비즈니스 규칙, 화면 컴포넌트, 라우팅 결정 |
| `presentation` | 화면과 진입점. **`src/presentation/` 과 `src/app/` 두 디렉터리가 이 레이어다** | (`src/app/`) 라우트·레이아웃·`page.tsx`·`not-found.tsx`·Route Handler·Server Action / (`src/presentation/`) 공용 컴포넌트, 피처 컴포넌트, 훅, 차트 래퍼, 애니메이션, 뷰 모델 변환, 스켈레톤·에러 패널 | 비즈니스 규칙, Supabase 직접 접근, `infrastructure` 직접 import, 도메인 불변식 재구현 |
| (레이어 밖) `src/composition.ts` | 컴포지션 루트. **유일한 배선 지점** | infrastructure 구현체를 application 유스케이스에 주입하는 팩토리 | 화면·프레임워크·도메인 규칙 |

**의존 역전이 이 프리셋의 핵심이다.** `domain` 이 `interface AppRepository` 를 선언하고
`infrastructure` 가 Supabase 구현과 목 구현을 각각 만든다. `domain` 은 구현체의 존재를 모른다.
관리 항목이 확정되지 않은 이번 범위에서 **포트만 고정하고 구현체를 갈아끼우는 것**이 이 구조를 쓰는 이유다.

## 의존 방향

```
presentation ──→ application ──→ domain
   (src/app/ 과                     ↑
    src/presentation/)              │
infrastructure ─────────────────────┘

composition.ts ──→ application, infrastructure  (배선 전용. 레이어 밖)
```

- `presentation` 은 `application` 과 `domain` 의 타입을 쓸 수 있다
- `application` 은 `domain` 만 쓸 수 있다
- `infrastructure` 는 `domain` 이 선언한 포트를 구현하므로 `domain` 을 향한다
- 가장 안쪽 레이어(`domain`)는 **어느 레이어도 import 하지 않는다.** 자기 자신 안에서만 참조한다

**역방향은 전부 금지다.** 아래 화살표는 하나도 존재하면 안 된다.

- `domain` 에서 `application`·`infrastructure`·`presentation`·`app` 으로 (ARCH-003, ARCH-004, ARCH-011)
- `application` 에서 `infrastructure`·`presentation`·`app` 으로 (ARCH-009, ARCH-010, ARCH-012)
- `infrastructure` 에서 `presentation`·`app` 으로 (ARCH-008)
- `presentation`(`src/presentation/`, `src/app/`)에서 `infrastructure` 로 (ARCH-013, ARCH-014)

`infrastructure` 와 `presentation` 은 **형제**다. 서로를 부르지 않고 둘 다 안쪽만 본다.
둘을 잇는 배선은 `src/composition.ts` 한 곳에서만 한다.

## 금지 import

세 번째 열이 `grep -E` 에 **그대로** 들어가는 값이다. 패턴 안의 `|` 는 마크다운 표 때문에 `\|` 로
이스케이프돼 있으므로, 검사 스크립트는 파싱 후 이스케이프를 **되돌린 뒤** 실행해야 한다.
되돌리지 않으면 모든 규칙이 위반 0건으로 나오고, 그 0건은 "깨끗함" 과 구별되지 않는다.

검사 경로는 **한 칸에 하나만** 적는다. 둘 이상 적으면 zsh 에서 단어 분리가 일어나지 않아
`grep` 이 경로를 못 찾고 위반 0건으로 위장된다.

| 규칙 ID | 검사 경로 | 금지 패턴 (ERE) | 이유 |
|---|---|---|---|
| ARCH-001 | src/domain/ | from ['\"](next\|next/.*\|react\|react-dom\|react/.*\|react-dom/.*) | 도메인은 프레임워크 교체에서 분리돼야 한다 |
| ARCH-002 | src/domain/ | from ['\"](react-native\|react-native/.*\|expo\|expo-.*\|expo/.*\|@react-navigation/.*) | 같은 도메인을 웹과 앱에서 재사용하려면 RN 의존이 없어야 한다 |
| ARCH-003 | src/domain/ | from ['\"][^'\"]*infrastructure/ | 의존은 안쪽으로만 흐른다. 바깥을 부르면 레이어가 이름만 남는다 |
| ARCH-004 | src/domain/ | from ['\"][^'\"]*presentation/ | 화면을 아는 도메인은 화면이 바뀔 때마다 함께 바뀐다 |
| ARCH-005 | src/domain/ | from ['\"](node:)?(fs\|fs/promises\|path\|os\|http\|https\|net\|dns\|child_process\|worker_threads)['\"] | 런타임과 파일 시스템에 묶인 도메인은 재사용도 테스트도 어렵다 |
| ARCH-006 | src/domain/ | from ['\"](@prisma/client\|prisma\|drizzle-orm.*\|typeorm\|mongoose\|mongodb\|pg\|mysql2\|redis\|ioredis\|@supabase/.*\|firebase\|firebase/.*\|@aws-sdk/.*\|axios\|ky\|got\|node-fetch\|@tanstack/react-query\|swr) | Supabase 와 외부 클라이언트는 인프라의 관심사다. 도메인은 포트만 선언한다 |
| ARCH-007 | src/domain/ | (^\|[^a-zA-Z0-9_.])fetch\( | 도메인이 직접 네트워크를 부르면 단위 테스트가 통합 테스트가 된다 |
| ARCH-008 | src/infrastructure/ | from ['\"][^'\"]*presentation/ | 인프라가 화면을 알면 의존이 바깥에서 바깥으로 흐른다 |
| ARCH-009 | src/application/ | from ['\"][^'\"]*infrastructure/ | 유스케이스는 구현체를 모른다. 포트로 선언하고 주입받는다 |
| ARCH-010 | src/application/ | from ['\"][^'\"]*presentation/ | 유스케이스가 화면을 알면 화면 없이 호출할 수 없다 |
| ARCH-011 | src/domain/ | from ['\"]@/app/ | `src/app/` 은 presentation 진입점이다. 도메인이 라우트를 참조하면 안 된다 |
| ARCH-012 | src/application/ | from ['\"]@/app/ | `src/app/` 은 presentation 진입점이다. 유스케이스가 라우트를 참조하면 안 된다 |
| ARCH-013 | src/presentation/ | from ['\"][^'\"]*infrastructure/ | presentation 은 유스케이스를 통한다. 배선은 src/composition.ts 만 한다 |
| ARCH-014 | src/app/ | from ['\"][^'\"]*infrastructure/ | ARCH-013 과 같은 규칙을 라우트 디렉터리에 적용한다. 경로를 나눈 이유는 zsh 단어 분리 때문이다 |
| ARCH-015 | src/domain/ | from ['\"](chart\.js\|chart\.js/.*\|react-chartjs-2\|motion\|motion/.*\|framer-motion\|react-markdown\|remark-.*\|rehype-.*) | 차트·애니메이션·마크다운 렌더러는 presentation 전용이다. 도메인은 값을 계산할 뿐 그리지 않는다 |
| ARCH-016 | src/application/ | from ['\"](chart\.js\|chart\.js/.*\|react-chartjs-2\|motion\|motion/.*\|framer-motion\|react-markdown\|remark-.*\|rehype-.*) | 유스케이스는 표현 형식을 모른다. 본문은 문자열로만 다루고, 마크다운 해석은 presentation 이 한다 |
| ARCH-017 | src/proxy.ts | from ['\"][^'\"]*infrastructure/ | 요청 전 낙관적 검사는 presentation 진입점이다. 인프라를 부르면 모든 요청에서 DB 를 치게 된다 |

ARCH-001~007·015 가 **도메인의 독립**을 네 축으로 나눠 검사한다.
프레임워크(001·002), 레이어 방향(003·004·011), I/O(005·006·007), 표현 라이브러리(015).
이 중 하나라도 빠지면 나머지가 통과해도 도메인은 독립이 아니다.

정규식으로 표현할 수 없는 것은 규칙이 아니라 권고다. `## 예외` 가 아니라 `## 권고` 로 보낸다.

## 권고

정규식으로 검사할 수 없어 lint 도 grep 도 잡지 못한다. 리뷰에서 사람이 본다.

- `src/app/` 의 `page.tsx` 는 얇게 유지한다. 데이터를 조립하거나 계산하지 않고, `src/presentation/` 의 피처 컴포넌트를 배치하고 파라미터만 넘긴다
- `searchParams`·`cookies()` 는 `src/app/` 에서 읽어 **인자로** 안쪽에 넘긴다. 유스케이스가 요청 컨텍스트를 직접 읽으면 스크립트에서 부를 수 없다
- `'use client'` 는 `src/app/` 과 `src/presentation/` 파일에만 붙는다. `application`·`domain` 파일에 이 지시어가 필요해졌다면 그 코드는 자리를 잘못 잡은 것이다
- `infrastructure` 는 번역과 입출력만 한다. 오류율·증감률 계산이 매퍼 안에 들어가면 그것은 도메인 규칙이 샌 것이다
- 유스케이스 파일은 **동사로 시작**한다(`get-overview.ts`). 명사로 지으면 무엇이든 들어가는 서랍이 된다

## 폴더 구조

`paths.web` 이 `.` 이므로 최상위 접두사는 저장소 루트의 `src/` 다.

```
src/
├── domain/                    # 순수 TS. 프레임워크 import 0개
│   ├── app/                   # App 엔티티, AppId 값 객체, AppRepository 포트
│   ├── metric/                # MetricSeries, KpiDelta, 오류율·증감 순수 계산, MetricRepository 포트
│   ├── activity/              # ActivityEvent, ActivityRepository 포트
│   ├── content/               # ContentItem, ContentStatus, ContentRepository 포트
│   ├── user/                  # User, UserStatus, UserRepository 포트
│   └── shared/                # 순수 유틸. 프레임워크가 필요하면 여기가 아니다
├── application/               # 유스케이스. 포트에만 의존
│   ├── overview/              # get-overview.ts, dto.ts
│   ├── app-detail/            # get-app-detail.ts, dto.ts
│   ├── content/               # list-content.ts, dto.ts
│   ├── user/                  # list-users.ts, dto.ts
│   ├── activity/              # list-activity.ts, dto.ts
│   └── settings/              # get-integration-status.ts, dto.ts
├── infrastructure/            # 포트 구현. 바깥 세계와 붙는 유일한 곳
│   ├── supabase/              # @supabase/supabase-js 클라이언트와 리포지터리 구현
│   ├── mock/                  # 목 데이터 구현 (AC-012 — 환경변수 없으면 이쪽)
│   ├── mapper/                # DTO ↔ 도메인 객체 번역
│   └── config/                # 환경 변수는 여기서만 읽는다
├── presentation/              # 화면 구성 요소. 라우트가 아니다
│   ├── components/            # 공용 컴포넌트 (사이드바, 스켈레톤, 에러 패널, 빈 상태)
│   ├── features/              # 화면별 피처 컴포넌트 (overview/, app-detail/, content/, ...)
│   ├── charts/                # chart.js / react-chartjs-2 래퍼
│   ├── hooks/                 # 상태 훅, URL 검색 파라미터 동기화
│   ├── motion/                # motion 래퍼. prefers-reduced-motion 처리
│   └── view-model/            # 도메인·DTO → 화면 표시값 변환
├── app/                       # Next.js App Router 진입점. presentation 레이어에 속한다
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx               # /            (overview)
│   ├── apps/[appId]/
│   │   ├── page.tsx           # /apps/[appId] (app-detail)
│   │   └── not-found.tsx      # AC-003
│   ├── content/page.tsx       # /content
│   ├── users/page.tsx         # /users
│   ├── activity/page.tsx      # /activity
│   └── settings/page.tsx      # /settings
└── composition.ts             # 컴포지션 루트. 유일한 배선 지점. 레이어 밖
```

`supabase/migrations/` 같은 저장소 루트의 비-TS 자산은 레이어에 속하지 않는다.
스키마 후보 마이그레이션 파일은 `src/` 밖에 둔다 — 코드가 아니므로 금지 import 검사 대상도 아니다.

## 스택 매핑

`stack: nextjs` 단일 앱이다. `react-native`·`monorepo` 절은 이 프로젝트에 해당 없다.

| 레이어 | 실제 경로 | 이 프로젝트에서의 내용 |
|---|---|---|
| `domain` | `src/domain/` | 순수 TS. App·MetricSeries·ActivityEvent·ContentItem·User 와 포트 선언 |
| `application` | `src/application/` | 서버 컴포넌트가 호출하는 유스케이스. DTO 반환 |
| `infrastructure` | `src/infrastructure/` | Supabase 클라이언트, 목 데이터 구현, 환경 변수 로딩 |
| `presentation` | `src/presentation/` **와** `src/app/` | 컴포넌트·훅·차트·애니메이션(`src/presentation/`), 라우트·레이아웃(`src/app/`) |
| (레이어 밖) | `src/composition.ts` | 구현체 선택(Supabase 있으면 Supabase, 없으면 목)과 유스케이스 주입 |

### `src/app/` 이 presentation 인 이유 — 프레임워크 제약

Next.js App Router 는 `app/` 또는 `src/app/` 에만 둘 수 있다. `src/presentation/app/` 으로 옮기면
라우팅이 동작하지 않는다. 따라서 **`src/app/` 을 presentation 레이어의 진입점으로 취급하고,
presentation 의 나머지(공용 컴포넌트·훅·피처 컴포넌트)를 `src/presentation/` 에 둔다.**

- 레이어가 두 디렉터리로 갈리므로 금지 import 규칙도 **경로마다 하나씩** 둔다 (ARCH-013 / ARCH-014)
- RSC 경계는 레이어 경계가 아니다. 서버 컴포넌트든 클라이언트 컴포넌트든 둘 다 `presentation` 이다
- **서버 컴포넌트라고 해서 `infrastructure` 를 직접 불러도 되는 것이 아니다.** 서버에서 돈다는 사실과 어느 레이어에 속하는가는 무관하다 (ARCH-014 로 막는다)
- Route Handler(`route.ts`)와 Server Action 은 `presentation` 의 진입점이다. 그 안에서 하는 일은 유스케이스를 **부르는 것뿐**이어야 한다

이 예외의 만료 조건은 `## 예외` 표에 적었다.

## 예외

| 대상 | 허용 범위 | 만료 조건 |
|---|---|---|
| `src/app/` | presentation 레이어의 일부로 취급한다. 레이어 이름과 디렉터리 이름이 1:1로 대응하지 않는 유일한 지점이다. 라우트·레이아웃·`page.tsx`·`not-found.tsx`·Route Handler·Server Action 만 둔다. 공용 컴포넌트·훅은 `src/presentation/` 으로 뺀다 | Next.js 가 App Router 디렉터리 위치를 설정 가능하게 만들면 재검토한다. 그때 `src/presentation/app/` 으로 옮기고 ARCH-011·ARCH-012·ARCH-014 를 폐기한다 |
| `src/composition.ts` | 이 파일 **하나만** `@/infrastructure/**` 를 import 할 수 있다. 구현체를 유스케이스에 주입하는 것이 이 파일의 존재 이유다. 대신 `@/app/**`·`@/presentation/**` 와 프레임워크는 여전히 금지다 | 프레임워크 수준 DI 컨테이너를 도입해 배선이 설정으로 옮겨가면 폐기한다. 또는 이 파일이 100줄을 넘어 배선 외의 로직이 들어가기 시작하면 그때 분할하고 이 예외를 다시 판정한다 |

| `src/proxy.ts` | 환경 변수 `AUTH_DISABLED` **하나만** 읽는다. 다른 환경 변수도, 비밀값도 읽지 않는다. 이 값을 모르면 인증을 끈 로컬에서 세션 쿠키가 없어 모든 요청이 `/login` 으로 튕기고 로그인 화면은 다시 `/` 로 보내 무한 리다이렉트가 된다 | 인증 설정을 요청 헤더나 쿠키만으로 판정할 수 있게 되면 폐기한다. 또는 프록시가 사라지고 화면 가드만 남으면 함께 폐기한다 |

만료 조건이 없는 예외는 부채가 아니라 새 기본값이 된다. 위 두 건 외의 예외를 추가할 때도 만료 조건을 반드시 함께 적는다.

## 결정 로그

| 무엇을 | 왜 | 되돌릴 위치 |
|---|---|---|
| DDD 프리셋을 쓴다 | 사용자가 다른 구조를 요청하지 않았다. curvez 기본값이고, 관리 항목 미확정 상태에서 포트만 고정하고 구현체를 갈아끼우는 요구(`requirements.md` 배경)와 맞는다 | `.curvez/architecture.md:레이어 정의` |
| 레이어 4개를 전부 둔다. `application` 을 합치지 않는다 | 프리셋의 축소 판정선은 "라우트 6개 이하 **그리고** 도메인 엔티티 4개 이하" 다. 라우트는 6개(`/`, `/apps/[appId]`, `/content`, `/users`, `/activity`, `/settings`)로 선에 걸리지만, 도메인 엔티티가 App·MetricSeries·ActivityEvent·ContentItem·User 로 5개라 두 조건을 동시에 만족하지 않는다. 한쪽만 넘어도 레이어를 둔다 | `.curvez/architecture.md:레이어 정의` |
| 바운디드 컨텍스트를 나누지 않는다 | 컨텍스트 분할 판정선은 "컨텍스트 3개 이상 **그리고** 모듈당 소스 30개 이상" 이다. 이 프로젝트는 단일 관리자 도메인이고 소스가 아직 없다. 나누면 규칙만 두 벌이 되고 실익이 없다 | `.curvez/architecture.md:폴더 구조` |
| `src/app/` 을 presentation 레이어의 진입점으로 취급한다. `src/presentation/app/` 으로 옮기지 않는다 | Next.js App Router 는 `app/` 또는 `src/app/` 에만 둘 수 있는 프레임워크 제약이다. 옮기면 라우팅이 동작하지 않는다. 레이어 순수성보다 프레임워크가 동작하는 것이 먼저다 | `.curvez/architecture.md:예외` |
| `presentation` → `infrastructure` 직접 참조를 금지 규칙으로 켠다 (ARCH-013, ARCH-014) | 프리셋의 선택 규칙이다. 서버 컴포넌트에서 Supabase 를 직접 부르는 것이 Next.js 에서 가장 흔한 경계 붕괴다. 예외가 `src/composition.ts` 하나뿐이라 켤 때의 비용이 작다 | `.curvez/architecture.md:금지 import` |
| 컴포지션 루트를 `src/composition.ts` 파일 하나로 둔다. 레이어 밖이다 | 배선 지점이 여러 곳이면 ARCH-013·ARCH-014 의 예외가 늘어나고 규칙이 무력해진다. 한 파일로 좁히면 예외도 한 줄이다. AC-012(환경변수 없으면 목 데이터)의 분기도 여기 한 곳에서 판정한다 | `.curvez/architecture.md:예외` |
| 검사 경로를 한 규칙에 하나씩만 적는다 (ARCH-003/ARCH-009, ARCH-013/ARCH-014 를 나눔) | 검사 경로 칸에 공백으로 구분한 경로를 둘 이상 적으면 zsh 에서 단어 분리가 일어나지 않아 `grep` 이 경로를 못 찾고 **위반 0건으로 위장**된다. 0건이 "깨끗함" 과 구별되지 않는 것이 가장 위험하다 | `.curvez/architecture.md:금지 import` |
| `chart.js`·`react-chartjs-2`·`motion` 을 domain·application 에서 금지한다 (ARCH-015, ARCH-016) | 이 프로젝트가 실제로 설치한 표현 라이브러리다. 프리셋의 FRAMEWORK 목록에 없어 명시하지 않으면 유스케이스가 차트 데이터 구조를 직접 반환하기 시작한다. 그러면 차트 라이브러리 교체가 유스케이스 재작성이 된다 | `.curvez/architecture.md:금지 import` |
| `@supabase/supabase-js` 를 infrastructure 에서만 쓴다 | ARCH-006 이 domain 에서 이미 막고, ARCH-009·ARCH-013·ARCH-014 가 `@/infrastructure/**` 참조를 막아 간접적으로 강제된다. 별도 규칙을 추가하지 않는다 — 같은 것을 두 규칙으로 막으면 한쪽만 고쳤을 때 모순이 생긴다 | `.curvez/architecture.md:금지 import` |
| 인터뷰를 하지 않았다 | 서브에이전트는 사용자에게 직접 묻지 못한다. 오케스트레이터가 사용자 대신 프리셋·레이어 수·컨텍스트 분할·`src/app/` 예외·presentation→infrastructure 규칙을 확정해 프롬프트로 전달했다. `architecture-setup` 3단계의 "중계 경로가 없으면 인터뷰를 건너뛴다" 에 해당한다 | `.curvez/architecture.md:결정 로그` |
| `shared/` 를 최상위로 올리지 않는다. 순수 유틸은 `src/domain/shared/`, 프레임워크가 필요한 유틸은 `src/presentation/` 아래 | 프리셋 기본값이다. 최상위 `shared/` 는 분류에 실패한 코드의 하치장이 되고, 결국 모든 레이어가 그것을 의존해 경계가 무의미해진다 | `.curvez/architecture.md:폴더 구조` |
| 테스트 레이어 경계를 따로 정의하지 않는다 | `requirements.md` 가 테스트 자동화를 이번 범위에서 제외했고 `profile.json` 에 `commands.test` 가 없다. `domain` 은 런타임 없이 테스트 가능하도록 설계돼 있으므로 테스트를 붙일 때 경계를 새로 정의할 필요가 없다 | `.curvez/architecture.md:스택 매핑` |
