# screen: content
platform: nextjs
route(nextjs): /content
goal: 앱별 콘텐츠 항목을 필터로 좁혀 상태를 확인한다 (AC-005, AC-006)
entry: 사이드바 "콘텐츠" · app-detail 의 "이 앱의 콘텐츠 보기" (`?app=<appId>` 가 붙어 들어온다)
exit: 사이드바로 다른 화면. 이번 범위에는 상세 화면·생성/수정/삭제가 없다 (요구사항 "이번 범위에 들어가지 않는 것")

## layout
- region: header
  - fixed: true
  - role: 페이지 제목 "콘텐츠" 와 테마 토글
  - component: TopBar(title="콘텐츠")
  - tokens: bg=--color-bg-surface, height=56
- region: content
  - scroll: true
  - role: 필터로 범위를 좁히고 표에서 상태를 확인한다
  - tokens: padding=--space-8, gap=--space-6, max-width=1440
  - region: filter
    - sticky: true
    - role: 앱 필터·상태 필터를 한 줄에 둔다. 값은 URL 검색 파라미터(`?app=&status=`)와 양방향 동기화한다 (AC-005)
    - component: FilterBar(filters=[app, status])
    - priority: 1
    - tokens: bg=--color-bg-surface, padding=--space-4, radius=--radius-lg, border=--color-border-subtle
    - note: 필터 항목 = 앱(전체 · weather · stamp · …N개), 상태(전체 · draft · active · paused · error). 선택 시 `router.replace` 로 URL 만 바꾸고 스크롤 위치는 유지한다
  - region: result-count
    - role: 현재 필터에서 몇 건이 잡혔는지 알린다. 빈 상태 두 종류를 구분하는 근거이기도 하다
    - component: 텍스트 1줄
    - tokens: font-size=--font-size-body-sm, color=--color-text-secondary
    - note: 문구 "총 <n>건" · 필터가 걸려 있으면 "필터 적용 · 총 <n>건"
  - region: table
    - role: 콘텐츠 목록 표. 정렬·페이지네이션은 이번 범위 밖이다
    - component: DataTable(columns=[제목, 앱, 상태, 작성자, 수정일]) + StatusBadge(상태 열)
    - priority: 2
    - note: 열 정렬 — 제목 left, 앱 left, 상태 left(뱃지), 작성자 left, 수정일 right(tabular-nums). 행 높이 48, 행 구분선 --color-divider

## states
- state:default — 필터 결과 1건 이상. filter · result-count · table 이 모두 보인다
- state:loading — table 본문만 Skeleton 행 8개(행 높이 48, 셀별 폭 60~40~20~24~16%)로 치환한다. filter·result-count·header 는 유지한다 — 필터를 바꾼 직후에도 필터 자체는 조작 가능해야 한다. 200ms 미만이면 표시하지 않는다 (AC-007)
- state:empty — **두 가지로 나눈다 (AC-006).** (a) 필터가 전부 "전체" 인데 0건 → EmptyState(variant=no-data), 문구 "등록된 콘텐츠가 없습니다", 보조 문구 "콘텐츠가 추가되면 여기에 표시됩니다.", CTA 없음. (b) 필터가 하나라도 걸린 상태에서 0건 → EmptyState(variant=no-result), 문구 "조건에 맞는 콘텐츠가 없습니다", 보조 문구 "필터를 바꾸거나 초기화해 보세요.", CTA "필터 초기화" → 검색 파라미터 전부 제거. 두 경우 모두 filter 영역은 유지한다
- state:error — table 영역만 ErrorPanel 로 치환한다. filter·result-count·header 는 남는다 (AC-008). 문구 "콘텐츠 목록을 불러오지 못했습니다", 재시도 버튼 1개("다시 시도"). 재시도는 현재 URL 검색 파라미터를 그대로 유지한 채 다시 조회한다

## responsive
- nextjs: <640 — FilterBar 세로 스택(각 필터 폭 100%), 표는 카드 리스트로 전환(행 하나 = 제목/앱·상태/수정일 3줄), content padding=--space-4
- nextjs: 640~1023 — FilterBar 한 줄, 표 가로 스크롤 허용(min-width 720), 사이드바 숨김 (AC-013)
- nextjs: 1024~1279 — 표 전체 열 노출, 사이드바 아이콘 레일
- nextjs: >=1280 — 표 전체 열 노출, 사이드바 고정 노출 (AC-013)

## a11y
- focus-order: skip-link → sidenav.현재항목 → topbar.themeToggle → filter.app → filter.status → filter.초기화 → table.헤더 → table.row[0..n] → empty/error 의 CTA
- landmark: 사이드바 = navigation, header = banner, content = main, filter = search(`role="search"`), table = table(`<table>` 시맨틱 유지)
- announce: 필터 변경 후 결과 건수를 `aria-live="polite"` 로 "총 <n>건" 이라고 읽는다. 0건이면 해당 EmptyState 의 제목 문구를 읽는다
- motion: 표 행은 Reveal 로 등장하되 stagger 는 상위 6행까지만 적용하고 나머지는 지연 0이다(긴 목록에서 마지막 행이 늦게 뜨는 것을 막는다). 필터 변경 시 표 본문만 --motion-duration-fast 로 교체(fade). `prefers-reduced-motion: reduce` 면 stagger·fade 를 모두 끄고 즉시 교체한다 (AC-011)
