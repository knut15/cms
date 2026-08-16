# screen: overview
platform: nextjs
route(nextjs): /
goal: 두 앱을 합친 상태를 30초 안에 파악하고, 이상이 있는 앱으로 이동한다 (AC-001, AC-002)
entry: 사이드바 "개요" / 루트 URL 직접 진입 / 로고 클릭
exit: KPI 카드 또는 앱 요약 카드 클릭 → /apps/[appId] · 사이드바로 다른 화면

## layout
- region: shell
  - role: AppShell 3영역(사이드바·헤더·콘텐츠)을 감싼다. 이 화면 고유 요소는 content 안에만 있다
  - component: AppShell
  - tokens: bg=--color-bg-canvas
- region: header
  - fixed: true
  - role: 페이지 제목 "개요" 와 테마 토글
  - component: TopBar(title="개요")
  - tokens: bg=--color-bg-surface, height=56, border-bottom=--color-border-subtle
- region: content
  - scroll: true
  - role: 전체 지표 → 추이 → 앱별 요약 순서로 위에서 아래로 좁혀 읽는다
  - tokens: padding=--space-8, gap=--space-6, max-width=1440
  - region: kpi-row
    - role: 앱 수·총 활성 사용자·총 세션·평균 오류율 4개를 전일 대비 증감과 함께 보여준다 (AC-001)
    - component: KpiCard x4
    - priority: 1
    - tokens: gap=--space-6
    - note: 오류율 카드만 "증가 = 나쁨" 이다. KpiCard 의 `invertDelta` 를 true 로 준다
  - region: trend
    - role: 최근 30일 일별 추이를 앱별 선으로 겹쳐 그린다 (AC-002). 계열 색은 앱 고정 배정을 따른다
    - component: LineChartCard(title="최근 30일 일별 세션", series=앱별)
    - priority: 2
    - tokens: height=320
  - region: split
    - role: 추이 아래에서 구성과 비교를 나란히 본다. 두 카드는 서로 독립적으로 로딩/에러 상태를 갖는다
    - region: composition
      - role: 앱별 세션 구성 비율
      - component: DoughnutChartCard(title="앱별 세션 비중")
      - priority: 3
    - region: comparison
      - role: 앱별 오류 건수 비교
      - component: BarChartCard(title="앱별 오류 건수(최근 7일)")
      - priority: 3
  - region: app-summary
    - role: 등록된 앱을 카드로 나열해 이상 있는 앱으로 이동하는 출구를 만든다. 앱 수는 N개를 처리한다
    - component: Card(제목=앱 이름, 액션=상세 보기 링크) + StatusBadge + KpiCard(compact)
    - priority: 4
  - region: recent-activity
    - role: 두 앱의 최근 이벤트 8건. 더 보려면 /activity 로 이동
    - component: Card(title="최근 활동", action=전체 보기 → /activity) > ActivityFeed(limit=8)
    - priority: 5

## states
- state:default — 앱 1개 이상, KPI 4개 모두 값 있음. 각 region 은 독립 데이터 소스이므로 상태도 region 단위로 갈린다 (AC-008)
- state:loading — kpi-row/trend/split/app-summary/recent-activity 각각을 Skeleton 으로 치환한다. header·사이드바는 유지한다. KPI 는 카드 골격을 유지한 채 수치 줄만 Skeleton(폭 96, 높이 32), 차트는 카드 골격 유지 + 본문 Skeleton(높이 320). 200ms 미만이면 표시하지 않는다 (AC-007)
- state:empty — 등록된 앱이 0개일 때만 발생한다. content 전체를 EmptyState(variant=no-data)로 치환한다. 문구 "등록된 앱이 없습니다", 보조 문구 "앱을 등록하면 여기에 지표가 표시됩니다.", CTA "설정으로 이동" → /settings. 이 화면에는 필터가 없으므로 no-result 변형은 쓰지 않는다
- state:error — 실패한 region 만 ErrorPanel 로 치환하고 나머지 region 은 데이터를 그대로 유지한다 (AC-008). 문구 "지표를 불러오지 못했습니다", 재시도 버튼 1개("다시 시도"). 4개 region 이 모두 실패해도 header·사이드바는 남는다

## responsive
- nextjs: <640 — kpi-row 1열, split 1열, 카드 폭 100%, content padding=--space-4
- nextjs: 640~1023 — kpi-row 2열, split 1열, 사이드바 숨김(햄버거 → Drawer) (AC-013)
- nextjs: 1024~1279 — kpi-row 2열, split 2열, 사이드바 아이콘 레일(폭 64)
- nextjs: >=1280 — kpi-row 4열, split 2열(1:1), 사이드바 고정 노출(폭 240) (AC-013)

## a11y
- focus-order: skip-link → sidenav.현재항목 → topbar.title → topbar.themeToggle → kpi[0..3] → trend.card(표로 보기 토글) → composition.card → comparison.card → app-summary[0..n].link → recent-activity.전체보기
- landmark: 사이드바 = navigation, header = banner, content = main, 각 카드 = region(aria-labelledby=카드 제목 id)
- announce: 데이터 갱신 완료 시 `aria-live="polite"` 로 "지표가 갱신되었습니다". 로딩 시작은 announce 하지 않는다(200ms 미만이면 노이즈)
- motion: content 의 직계 region 은 Reveal 로 순차 등장한다. delay = index * --motion-stagger-step, 최대 6단계. `prefers-reduced-motion: reduce` 면 delay·translate 를 0으로 만들고 최종 상태로 즉시 렌더한다 (AC-011)
