# screen: app-detail
platform: nextjs
route(nextjs): /apps/[appId]
goal: 한 앱의 지표 추이와 최근 이벤트를 보고 문제 구간을 짚는다 (AC-003, AC-004)
entry: overview 의 KPI/앱 요약 카드 클릭 · 사이드바 앱 목록 · URL 직접 진입
exit: 뒤로 → overview · 사이드바로 다른 화면 · "이 앱의 콘텐츠 보기" → /content?app=<appId>

## layout
- region: header
  - fixed: true
  - role: 앱 이름을 페이지 제목으로 보여주고 상태 뱃지를 붙인다
  - component: TopBar(title=앱 이름, breadcrumb="개요 / <앱 이름>") + StatusBadge
  - tokens: bg=--color-bg-surface, height=56
- region: content
  - scroll: true
  - role: 이 앱 하나의 지표만 다룬다. 계열 색은 앱 고정 배정을 따르므로 overview 와 같은 색이다
  - tokens: padding=--space-8, gap=--space-6, max-width=1440
  - region: kpi-row
    - role: 이 앱의 활성 사용자·세션·오류율·평균 응답시간 4개 KPI 를 전일 대비 증감과 함께 (AC-004)
    - component: KpiCard x4
    - priority: 1
  - region: trend
    - role: 최근 30일 추이. 계열 1개(이 앱)만 그리므로 범례를 두지 않는다. 카드 제목이 계열 이름이다
    - component: LineChartCard(title="<앱 이름> 최근 30일 세션", legend=false)
    - priority: 2
    - tokens: height=320
  - region: composition
    - role: 구성 비율(이 앱의 이벤트 종류별 비중) (AC-004)
    - component: DoughnutChartCard(title="이벤트 종류 비중")
    - priority: 3
  - region: volume
    - role: 요일별 이벤트 건수 비교
    - component: BarChartCard(title="요일별 이벤트 건수")
    - priority: 3
  - region: events
    - role: 이 앱의 최근 이벤트 목록. 시간순 내림차순, 최대 20건 (AC-004)
    - component: Card(title="최근 이벤트", action="활동 전체 보기" → /activity?app=<appId>) > ActivityFeed(limit=20)
    - priority: 4

## states
- state:default — appId 가 존재하는 앱이고 지표 데이터가 있다. region 단위로 상태가 갈린다
- state:loading — kpi-row/trend/composition/volume/events 각각을 Skeleton 으로 치환. header 는 앱 이름을 이미 알고 있으면 유지하고, 모르면 제목 자리에 Skeleton(폭 160, 높이 24). 200ms 미만이면 표시하지 않는다 (AC-007)
- state:empty — 앱은 존재하는데 지표 데이터가 0건인 경우. kpi-row 는 값 0 과 "전일 대비 변화 없음" 으로 표시하고, trend/composition/volume/events 만 EmptyState(variant=no-data)로 치환한다. 문구 "아직 수집된 데이터가 없습니다", 보조 문구 "앱에서 이벤트가 발생하면 여기에 표시됩니다.", CTA 없음. 이 화면에는 필터가 없으므로 no-result 변형은 쓰지 않는다
- state:error — 존재하지 않는 appId 는 Next.js `notFound()` 로 404 화면을 띄운다 (AC-003). 404 화면은 AppShell 안에 ErrorPanel(variant=notFound)로 그리고 문구 "요청한 앱을 찾을 수 없습니다", 보조 문구 "주소의 앱 ID 를 확인해 주세요.", CTA "개요로 이동" → /. 데이터 조회 실패는 다르다 — 실패한 region 만 ErrorPanel 로 바뀌고 문구 "이 영역을 불러오지 못했습니다" + "다시 시도" 버튼, 나머지 region 은 유지된다 (AC-008)

## responsive
- nextjs: <640 — 모든 region 1열, content padding=--space-4, KPI 1열
- nextjs: 640~1023 — KPI 2열, composition/volume 1열, 사이드바 숨김 (AC-013)
- nextjs: 1024~1279 — KPI 2열, composition/volume 2열, 사이드바 아이콘 레일
- nextjs: >=1280 — KPI 4열, trend 전체 폭, composition:volume = 5:7 2열, events 전체 폭, 사이드바 고정 (AC-013)

## a11y
- focus-order: skip-link → sidenav.현재항목 → topbar.breadcrumb.개요 → topbar.themeToggle → kpi[0..3] → trend.card → composition.card → volume.card → events.전체보기 → events.item[0..n]
- landmark: 사이드바 = navigation, header = banner, content = main, 각 카드 = region(aria-labelledby)
- announce: 404 진입 시 `aria-live="assertive"` 로 "요청한 앱을 찾을 수 없습니다". region 재시도 성공 시 `polite` 로 "영역을 다시 불러왔습니다"
- motion: PageTransition 이 overview → app-detail 전환을 --motion-duration-slow 로 감싼다. content region 은 Reveal 순차 등장(stagger 최대 6단계). `prefers-reduced-motion: reduce` 면 전환·등장 모두 즉시 최종 상태 (AC-011)
