# 조사 브리프 — 이 프로젝트의 Next.js 16.3.1 실측 사실

출처는 전부 **이 저장소에 설치된 패키지의 문서**다: `node_modules/next/dist/docs/`.
학습 데이터의 Next.js 지식과 다를 수 있으므로, 아래와 어긋나는 코드를 쓰지 마라.

## 1. `error.tsx` 의 두 번째 prop 은 `reset` 이 아니라 `retry` 다

출처: `01-app/01-getting-started/10-error-handling.md`

```tsx
'use client' // error boundary 는 반드시 클라이언트 컴포넌트다

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <button onClick={() => retry()}>Try again</button>
}
```

**`reset` 으로 쓰면 undefined 다.** 이전 버전 기억으로 쓰지 마라.

## 2. `PageProps` / `LayoutProps` 는 전역 헬퍼다 — import 하지 않는다

출처: `01-app/03-api-reference/03-file-conventions/page.md:125`, `layout.md:93`

```tsx
export default async function Page(props: PageProps<'/apps/[appId]'>) {
  const { appId } = await props.params
}

export default function Layout(props: LayoutProps<'/'>) { ... }
```

- 타입 생성 이후 전역으로 쓸 수 있다. `import type { PageProps } from 'next'` 같은 것은 없다.
- 라우트 리터럴 문자열이 실제 App Router 경로와 정확히 일치해야 한다.
- 이미 `src/app/layout.tsx` 가 `LayoutProps<"/">` 를 쓰고 있다.

## 3. `params` 와 `searchParams` 는 Promise 다

출처: `01-app/01-getting-started/03-layouts-and-pages.md:217-272`

```tsx
const { slug } = await params
const filters = (await searchParams).filters
```

`searchParams` 를 읽으면 그 페이지는 **동적 렌더링**으로 넘어간다. 정적 라우트에서 `params` 는 `{}` 로 해석된다.

## 4. 캐싱 — Cache Components 는 꺼져 있다

출처: `01-app/01-getting-started/08-caching.md`

- `use cache` / `cacheLife` / `cacheComponents` 는 `next.config.ts` 에 `cacheComponents: true` 를 **켰을 때만** 쓰는 모델이다.
- 이 프로젝트는 켜지 않았다. **`'use cache'` 를 쓰지 마라.**
- `fetch` 는 기본적으로 캐시되지 않는다.
- 이번 범위의 데이터는 전부 요청 시점 데이터다. 캐시 전략을 정할 근거가 없으면 **캐시하지 않는 쪽**을 고른다.

## 5. 스트리밍은 `loading.tsx` 또는 `<Suspense>` 다

출처: `01-app/01-getting-started/06-fetching-data.md:118-270`

- `loading.js` 는 그 세그먼트를 `<Suspense>` 로 감싼다.
- 문서 권고: **캐시되지 않는 데이터 접근 지점에 가까운 곳에 `<Suspense>` 를 두는 쪽**이 낫다.
  이 프로젝트는 KPI 영역·차트 영역·목록 영역이 각각 독립적으로 로딩되어야 하므로
  (요구사항 AC-007, AC-008) **영역 단위 `<Suspense>` 를 쓴다.**
- 에러도 마찬가지로 영역 단위 경계가 필요하다 — 화면 전체가 사라지면 AC-008 위반이다.

## 6. 404

출처: `10-error-handling.md:151-195`

`notFound()` 를 호출하고 같은(또는 상위) 세그먼트에 `not-found.tsx` 를 둔다.
`/apps/[appId]` 의 잘못된 appId 처리(AC-003)가 여기 해당한다.

## 7. Tailwind v4 (`@tailwindcss/postcss`)

출처: `01-app/01-getting-started/11-css.md`

- `globals.css` 는 `@import "tailwindcss";` 한 줄로 시작한다. v3 의 `@tailwind base/components/utilities` 가 아니다.
- 설정 파일(`tailwind.config.js`)이 없다. 테마는 CSS 의 `@theme inline { ... }` 블록에서 정의한다.
- 즉 **디자인 토큰을 `:root` 의 CSS 변수로 선언하고 `@theme inline` 에서 Tailwind 유틸리티로 노출하는 것**이
  이 프로젝트의 토큰 적용 방식이다. `postcss.config.mjs` 는 이미 그렇게 설정돼 있다.

## 8. 확인하지 않은 것

- `motion` v13 과 React 19.2 의 실제 런타임 호환은 빌드로만 확인한다. peerDependencies 는 `react: ^18 || ^19` 로 선언돼 있다(npm registry 조회).
- `react-chartjs-2` 5.3.1 의 peer 는 `chart.js: ^4.1.1`, `react: ... || ^19.0.0` (npm registry 조회). 설치된 chart.js 는 4.5.1.
- 위 둘 다 서버 컴포넌트에서 쓸 수 없다. 반드시 `"use client"` 잎 컴포넌트 안에서만 쓴다.
