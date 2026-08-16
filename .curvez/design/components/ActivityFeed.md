# component: ActivityFeed
platform: nextjs
purpose: 이벤트를 시간순 내림차순으로 나열한다. overview/app-detail 의 요약 목록과 /activity 의 전체 목록이 같은 컴포넌트를 쓴다

## props
| 이름 | 타입 | 필수 | 기본값 | 의미 |
|---|---|---|---|---|
| items | { id: string; appId: string; appName: string; appColorToken: string; kind: string; message: string; at: string }[] | O | — | 이벤트. `at` 은 ISO 문자열. 정렬은 호출부 책임이며 컴포넌트는 받은 순서를 그대로 그린다 |
| grouped | none \| byDay | X | none | byDay 면 날짜가 바뀌는 지점에 sticky 날짜 헤더를 넣는다. /activity 가 쓴다 |
| limit | number | X | undefined | 표시 상한. 넘치면 하단에 "최근 <limit>건만 표시합니다" 를 --color-text-muted 로 남긴다 |
| showAppLink | boolean | X | true | 앱 이름을 `/apps/[appId]` 링크로 만든다. app-detail 안에서는 false(자기 자신으로의 링크) |
| density | comfortable \| compact | X | comfortable | comfortable=항목 높이 최소 56, compact=최소 44 |

## states
| state | 트리거 | 시각 변화 |
|---|---|---|
| default | items 1개 이상 | 항목 = kind 아이콘 20 + 앱 색 점 8(bg=var(appColorToken), radius=--radius-pill) + 앱 이름(링크) + 본문(--font-size-body-sm/--color-text-primary) + 상대 시각(--font-size-caption/--color-text-muted/--font-numeric-tabular). 항목 사이 1px --color-divider |
| grouped-header | `grouped="byDay"` | 날짜 헤더 height 32, bg=--color-bg-subtle, sticky top, --font-size-caption/--font-weight-medium/--color-text-secondary. 문구 "오늘"/"어제"/"2026년 8월 14일" |
| hover | 앱 링크 진입 | 링크 fg=--color-text-link + underline. **항목 행 전체는 호버에 반응하지 않는다** — 행은 클릭 대상이 아니다 |
| pressed | 앱 링크 `:active` | fg=--color-accent-primary-active |
| focus-visible | 앱 링크 포커스 | outline 2 + offset 2, color=--color-focus-ring |
| disabled | 없음 | 이벤트를 비활성화하지 않는다 |
| loading | items 미도착 | 항목 자리에 Skeleton 행 6개(원형 20 + 텍스트 2줄: 폭 40%/70%)로 치환한다. 날짜 헤더는 그리지 않는다(어느 날짜인지 모른다). 200ms 미만이면 표시하지 않는다 (AC-007) |
| error | 조회 실패 | 피드 전체를 ErrorPanel(variant=region)로 치환한다. 부분 실패(일부 앱만 실패)면 성공한 항목을 그대로 두고 상단에 ErrorPanel(variant=inline)을 얹는다 (AC-008) |

## a11y
- a11y:label — 상대 시각("3시간 전")은 모호하므로 `<time dateTime={at} title={절대시각}>` 로 감싸고 `aria-label` 에 절대 시각 원문("2026년 8월 16일 14시 12분")을 넣는다. 앱 색 점은 `aria-hidden="true"` — 앱 이름 텍스트가 항상 옆에 있어 색이 유일한 식별 수단이 아니다. kind 아이콘도 `aria-hidden="true"` 이고 종류는 본문 문구가 말한다
- a11y:focus — 포커스 대상은 항목당 앱 링크 하나뿐이며 DOM 순서와 같다. 날짜 헤더는 포커스 대상이 아니다. 목록이 갱신되어도 포커스를 이동시키지 않는다
- a11y:contrast — 본문 `#111827/#FFFFFF`(17.74) · `#E8EDF2/#141A21`(14.86), 시각 `#667085/#FFFFFF`(4.97) · `#8A96A6/#141A21`(5.83), 앱 링크 `#1D4ED8/#FFFFFF`(6.70) · `#93C5FD/#141A21`(9.71), 날짜 헤더 `#475467/#EEF1F6`(6.79) · `#A9B4C2/#1B222B`(약 6.7). 모두 4.5:1 이상. 앱 색 점은 장식이므로 3:1 대상이 아니다
- a11y:target — 앱 링크 높이 24(텍스트 + 상하 --space-1) x 내용 폭으로 24x24 를 만족하고, 같은 행의 다른 링크와 --space-2(8) 이상 떨어진다. 항목 전체는 클릭 대상이 아니다
- a11y:role — `<ol>` + `<li>`. `grouped="byDay"` 면 `<section>` > `<h2>`(날짜) > `<ol>` 로 중첩한다. `role="feed"` 를 쓰지 않는다 — 무한 스크롤·실시간 추가가 없어 feed 패턴의 키보드 계약을 만족시킬 수 없다

## responsive
- nextjs: <640 — 2줄 레이아웃(1줄: 아이콘 + 앱 이름 + 본문 / 2줄: 상대 시각). density=compact 권장
- nextjs: 640~1023 — 1줄 레이아웃, 상대 시각 우측 정렬
- nextjs: 1024~1279 — 동일
- nextjs: >=1280 — 동일. 컨테이너 max-width 960(/activity) 또는 카드 폭(overview/app-detail)

## platform-diff
- nextjs: 상대 시각은 서버/클라이언트 시각 차이로 하이드레이션 불일치를 만든다. 서버에서 절대 시각만 렌더하고 클라이언트 마운트 후 상대 시각으로 바꾼다(`suppressHydrationWarning` 대신 2단계 렌더). `rn` 대상 없음
- motion: 항목은 Reveal 로 등장하되 **상위 6항목까지만 stagger**(--motion-stagger-step)하고 나머지는 지연 0. 날짜 헤더는 stagger 대상이 아니다. `prefers-reduced-motion: reduce` 면 translate·delay 를 0으로 만들어 즉시 최종 상태로 렌더한다 (AC-011)
