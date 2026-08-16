# component: ErrorPanel
platform: nextjs
purpose: 조회 실패를 그 영역 안에서만 알리고 재시도 수단을 준다 (AC-008). **화면 전체를 지우지 않는다**

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| variant | region \| inline \| notFound | X | region | region=영역 치환, inline=기존 내용 위 한 줄 경고(부분 실패), notFound=404 전체 화면 |
| title | string | O | — | 사용자가 읽을 문구 원문. 기술 용어를 쓰지 않는다 |
| description | string | X | undefined | 보조 설명. 스택 트레이스·에러 코드 원문을 넣지 않는다 |
| onRetry | () => void | X | undefined | 재시도. 있으면 "다시 시도" 버튼 1개를 렌더한다 |
| retrying | boolean | X | false | true 면 버튼 라벨 유지 + 스피너, 클릭 무시, 버튼 폭 고정 |
| secondaryAction | { label: string; href: string } | X | undefined | 대안 경로. notFound 는 "개요로 이동" 을 갖는다 |
| digest | string | X | undefined | 서버 에러 식별자. 화면에는 --font-size-caption/--color-text-muted 로 작게, 문의용으로만 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default (region) | 영역 조회 실패 | 영역을 채우는 패널. bg=--color-status-danger-bg, border 1px --color-status-danger, radius=--radius-lg, padding=--space-6. 아이콘 24(--color-status-danger) + title(--font-size-body/--font-weight-medium/--color-text-primary) + description(--color-text-secondary) + 버튼 |
| default (inline) | 부분 실패 | 높이 40 한 줄 배너. bg=--color-status-danger-bg, radius=--radius-md, 아이콘 16 + 문구 + 우측 "다시 시도" 텍스트 버튼. **기존 데이터는 아래에 그대로 남는다** |
| default (notFound) | 존재하지 않는 리소스 | AppShell 안 main 을 채운다. 아이콘 40 + title(--font-size-heading) + description + secondaryAction 버튼. `onRetry` 를 쓰지 않는다 — 재시도해도 결과가 같다 (AC-003) |
| hover | 버튼 진입 | 주 버튼 bg=--color-accent-primary-hover, 텍스트 버튼 underline |
| pressed | `:active` | bg=--color-accent-primary-active |
| focus-visible | 키보드 포커스 | outline 2 + offset 2, color=--color-focus-ring |
| disabled | `retrying=true` | 버튼 `aria-disabled="true"`, bg=--color-accent-primary-disabled, fg=--color-text-muted(대비 3.43 라이트 / 4.13 다크), 클릭 무시 |
| loading | `retrying=true` | 버튼 라벨 "다시 시도" 를 유지한 채 우측에 스피너 16. **버튼 폭을 고정해 레이아웃 점프를 막는다.** 패널 전체를 Skeleton 으로 바꾸지 않는다 — 재시도 중이라는 맥락이 사라진다 |
| error | 재시도도 실패 | 같은 패널을 유지하고 description 을 "다시 시도했지만 실패했습니다. 잠시 후 다시 시도해 주세요." 로 교체한다. 재시도 버튼은 그대로 둔다. 실패 횟수를 화면에 세지 않는다 |

## a11y
- a11y:label — title 이 보이는 텍스트이므로 `aria-label` 을 중복 지정하지 않는다. 아이콘은 `aria-hidden="true"`. "다시 시도" 버튼은 한 화면에 여러 개 있을 수 있으므로 `aria-label="<영역 이름> 다시 시도"` 로 구분한다
- a11y:focus — 패널이 나타날 때 포커스를 **자동으로 옮기지 않는다**(사용자 조작을 가로챈다). 대신 `role="alert"` 로 문구를 읽는다. 예외는 notFound — 라우트 전환이므로 AppShell 이 h1 으로 포커스를 옮긴다. 재시도 성공 후에는 포커스가 있던 버튼이 사라지므로 포커스를 그 영역의 컨테이너(`tabindex="-1"`)로 옮기고 `aria-live` 로 "영역을 다시 불러왔습니다" 를 읽는다
- a11y:contrast — title `#111827/#FDECEA`(약 15.4) · `#E8EDF2/#2E1512`(약 12.9), 아이콘·강조 `#B42318/#FDECEA`(5.75) · `#FDA29B/#2E1512`(8.78), description `#475467/#FDECEA`(약 6.7) · `#A9B4C2/#2E1512`(약 7.3). 모두 4.5:1 이상. disabled 버튼은 3:1 이상
- a11y:target — 주 버튼 높이 40 x 최소 폭 96, inline 의 텍스트 버튼 높이 32 x 최소 폭 72. 버튼 간 간격 --space-3(12)
- a11y:role — 컨테이너 `role="alert"`(region/inline) — 등장 자체가 즉시 알려야 할 사건이다. notFound 는 `role="alert"` 를 쓰지 않는다(라우트 전환이라 이미 문맥이 바뀐다). 버튼은 `<button>`, secondaryAction 은 `next/link`

## responsive
- nextjs: <640 — region 패딩 --space-4, 버튼 폭 100%. inline 은 2줄(문구 / 버튼)로 접힌다
- nextjs: 640~1023 — region 패딩 --space-6, 버튼 고유 폭. inline 1줄
- nextjs: 1024~1279 — 동일
- nextjs: >=1280 — 동일. region 패널 높이는 치환하는 영역의 높이를 그대로 물려받아 레이아웃 점프를 막는다

## platform-diff
- nextjs: App Router 의 `error.tsx` 에서 `reset` 을 `onRetry` 로, `error.digest` 를 `digest` 로 연결한다. `not-found.tsx` 는 `variant="notFound"` 를 쓴다. `rn` 대상 없음
- motion: 패널은 --motion-duration-fast 로 fade 만 하며 이동하지 않는다 — 에러가 미끄러져 들어오면 읽기 시작이 늦어진다. `prefers-reduced-motion: reduce` 면 fade 없이 즉시 표시. 스피너는 reduce 에서도 계속 돈다(진행 중임을 알리는 유일한 신호이므로) (AC-011)
