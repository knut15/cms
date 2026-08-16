# screen: activity
platform: nextjs
route(nextjs): /activity
goal: 두 앱에서 발생한 이벤트를 시간순으로 훑는다
entry: 사이드바 "활동" · overview 의 "최근 활동 전체 보기" · app-detail 의 "활동 전체 보기"(`?app=<appId>` 가 붙어 들어온다)
exit: 사이드바로 다른 화면 · 이벤트 항목의 앱 이름 클릭 → /apps/[appId]

## layout
- region: header
  - fixed: true
  - role: 페이지 제목 "활동" 과 테마 토글
  - component: TopBar(title="활동")
  - tokens: bg=--color-bg-surface, height=56
- region: content
  - scroll: true
  - role: 시간순 이벤트를 위에서 아래로 훑는다. 날짜 경계에서 그룹을 나눠 스캔 비용을 줄인다
  - tokens: padding=--space-8, gap=--space-6, max-width=960
  - region: filter
    - sticky: true
    - role: 앱 필터만 둔다. 요구사항 AC-005 는 /content 와 /users 만 URL 동기화를 요구하지만, app-detail 에서 `?app=` 를 달고 들어오므로 이 화면도 같은 방식으로 URL 을 읽고 쓴다
    - component: FilterBar(filters=[app])
    - priority: 2
    - note: 상태 필터는 두지 않는다. 이벤트에는 상태 개념이 없다
  - region: feed
    - role: 이벤트를 시간순 내림차순으로 나열한다. 날짜가 바뀌는 지점에 sticky 날짜 구분 헤더를 넣는다
    - component: Card(padding=0) > ActivityFeed(grouped=byDay, limit=50)
    - priority: 1
    - tokens: gap=--space-3, 구분선=--color-divider
    - note: 항목 하나 = 아이콘(20, 이벤트 종류) + 앱 색 점(8, --chart-series-* 앱 고정 배정) + 본문 1줄 + 상대 시각(--color-text-muted, --font-size-caption, title 속성에 절대 시각). 이벤트 종류 아이콘은 색만으로 구분하지 않는다 — 앱 이름 텍스트를 항상 함께 쓴다

## states
- state:default — 이벤트 1건 이상. 최대 50건까지 표시하고 그 이상은 자르며 하단에 "최근 50건만 표시합니다" 를 --color-text-muted 로 남긴다. 더 불러오기는 이번 범위 밖이다
- state:loading — feed 본문만 Skeleton 행 6개(각 행: 원형 20 + 텍스트 2줄)로 치환한다. header·filter 는 유지한다. 200ms 미만이면 표시하지 않는다 (AC-007)
- state:empty — 두 가지로 나눈다. (a) 앱 필터가 "전체" 인데 0건 → EmptyState(variant=no-data), 문구 "아직 활동이 없습니다", 보조 문구 "앱에서 이벤트가 발생하면 여기에 표시됩니다.", CTA 없음. (b) 특정 앱으로 좁힌 상태에서 0건 → EmptyState(variant=no-result), 문구 "이 앱의 활동이 없습니다", 보조 문구 "다른 앱을 선택하거나 필터를 초기화해 보세요.", CTA "필터 초기화"
- state:error — feed 영역만 ErrorPanel 로 치환한다. 문구 "활동을 불러오지 못했습니다", 재시도 버튼 1개. header·filter 는 남는다 (AC-008). 부분 실패(일부 앱만 실패)면 성공한 앱의 이벤트를 그대로 두고 feed 상단에 ErrorPanel(variant=inline) 을 얹어 "일부 앱의 활동을 불러오지 못했습니다" 를 표시한다

## responsive
- nextjs: <640 — 상대 시각을 본문 아래 줄로 내린다(2줄 레이아웃), content padding=--space-4
- nextjs: 640~1023 — 상대 시각을 우측 정렬 1줄 레이아웃으로, 사이드바 숨김 (AC-013)
- nextjs: 1024~1279 — 동일, 사이드바 아이콘 레일
- nextjs: >=1280 — content max-width 960 유지(읽기 폭 제한), 사이드바 고정 노출 (AC-013)

## a11y
- focus-order: skip-link → sidenav.현재항목 → topbar.themeToggle → filter.app → filter.초기화 → feed.item[0..n].앱링크 → empty/error 의 CTA
- landmark: 사이드바 = navigation, header = banner, content = main, filter = search, feed = list(`<ol>` + `<li>`, 날짜 그룹은 `<h2>` + 중첩 `<ol>`)
- announce: 필터 변경 후 `aria-live="polite"` 로 "총 <n>건". 실시간 갱신은 이번 범위에 없으므로 스트리밍 announce 는 정의하지 않는다
- motion: feed 항목은 Reveal 로 등장하되 stagger 는 상위 6항목까지만. 날짜 그룹 헤더는 stagger 대상이 아니다. `prefers-reduced-motion: reduce` 면 translate·delay 를 0으로 만들어 즉시 최종 상태로 렌더한다 (AC-011)
