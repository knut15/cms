# screen: settings
platform: nextjs
route(nextjs): /settings
goal: 앱 등록 정보와 연동 상태(Supabase)를 확인한다 (AC-012)
entry: 사이드바 "설정" · overview 의 빈 상태 CTA "설정으로 이동"
exit: 사이드바로 다른 화면 · 앱 행의 "상세" → /apps/[appId]

## layout
- region: header
  - fixed: true
  - role: 페이지 제목 "설정" 과 테마 토글
  - component: TopBar(title="설정")
  - tokens: bg=--color-bg-surface, height=56
- region: content
  - scroll: true
  - role: 연동 상태를 먼저 보여주고(문제가 있으면 여기서 끝난다) 그 아래에 등록된 앱 정보를 나열한다
  - tokens: padding=--space-8, gap=--space-6, max-width=960
  - region: data-source
    - role: 데이터 원본이 Supabase 인지 목 데이터인지 명시한다. AC-012 의 "목 데이터 사용 중" 이 여기 있다
    - component: Card(title="데이터 원본") > StatusBadge + 설명 텍스트 + 환경변수 체크리스트
    - priority: 1
    - note: 체크리스트 항목 = `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. 키 이름은 --font-family-mono 로, 값은 **절대 표시하지 않는다** — 설정됨/미설정만 아이콘+텍스트로 보여준다. 미설정이면 StatusBadge(variant=warning, label="목 데이터 사용 중"), 설정됨이면 StatusBadge(variant=active, label="Supabase 연결됨")
  - region: theme
    - role: 테마 설정을 한 곳에서 바꾼다. TopBar 의 토글과 같은 상태를 공유한다
    - component: Card(title="테마") > ThemeToggle(variant=segmented, options=[시스템, 라이트, 다크])
    - priority: 3
  - region: apps
    - role: 등록된 앱의 ID·이름·성격·상태를 확인한다. 앱은 데이터에서 오므로 N개를 처리한다
    - component: Card(title="등록된 앱") > DataTable(columns=[앱 ID, 이름, 계열 색, 상태, 상세])
    - priority: 2
    - note: "계열 색" 열은 색 점(12, --radius-pill) + 토큰 이름 텍스트(`--chart-series-1` 등)를 같이 쓴다. 색만으로 정보를 전달하지 않는다
  - region: schema
    - role: 이번 범위에서 확정하지 못한 것을 명시한다. 요구사항 미결 질문 2·3 이 여기 노출된다
    - component: Card(title="스키마 상태") > 텍스트 목록
    - priority: 4
    - note: 문구 "테이블 스키마는 미확정입니다. 후보 스키마는 마이그레이션 파일로만 보관 중입니다." · "지표 정의(활성 사용자 기준, 오류율 분모)는 미결정입니다."

## states
- state:default — 앱 1개 이상. data-source 는 환경변수 유무에 따라 두 갈래 중 하나로 확정 표시된다. 이 화면은 표시 전용이며 등록/수정 동작이 없다(요구사항 "이번 범위에 들어가지 않는 것")
- state:loading — apps 표 본문만 Skeleton 행 3개로 치환한다. data-source·theme·schema 는 서버에서 즉시 알 수 있는 값이라 Skeleton 을 쓰지 않는다. 200ms 미만이면 표시하지 않는다 (AC-007)
- state:empty — 등록된 앱이 0개인 경우 apps 영역만 EmptyState(variant=no-data)로 치환한다. 문구 "등록된 앱이 없습니다", 보조 문구 "앱 등록은 이번 범위에 포함되지 않습니다. 데이터 원본에 앱이 추가되면 여기에 표시됩니다.", CTA 없음. data-source·theme·schema 는 그대로 남는다. 이 화면에는 필터가 없으므로 no-result 변형은 쓰지 않는다
- state:error — apps 조회 실패 시 apps 영역만 ErrorPanel 로 치환한다. 문구 "앱 목록을 불러오지 못했습니다", 재시도 버튼 1개. data-source 는 환경변수만 보므로 조회 실패와 무관하게 유지된다 (AC-008)

## responsive
- nextjs: <640 — 모든 카드 1열, apps 표는 카드 리스트로 전환, content padding=--space-4
- nextjs: 640~1023 — 카드 1열 유지(읽기 흐름이 위에서 아래다), 사이드바 숨김 (AC-013)
- nextjs: 1024~1279 — data-source:theme 를 7:5 2열로, apps·schema 는 전체 폭, 사이드바 아이콘 레일
- nextjs: >=1280 — 동일 배치에 content max-width 960 유지, 사이드바 고정 노출 (AC-013)

## a11y
- focus-order: skip-link → sidenav.현재항목 → topbar.themeToggle → data-source.체크리스트(포커스 불가, 읽기 전용) → theme.segmented[시스템/라이트/다크] → apps.table.row[0..n].상세링크 → schema
- landmark: 사이드바 = navigation, header = banner, content = main, 각 카드 = region(aria-labelledby=카드 제목 id)
- announce: 테마 변경 시 `aria-live="polite"` 로 "테마가 <값>(으)로 바뀌었습니다". 목 데이터 상태는 정적이므로 announce 하지 않고 뱃지 텍스트로만 알린다
- motion: content 카드는 Reveal 순차 등장(4단계). ThemeToggle 의 세그먼트 인디케이터는 --motion-duration-fast · --motion-easing-standard 로 이동한다. `prefers-reduced-motion: reduce` 면 인디케이터가 이동 없이 즉시 위치를 바꾸고 카드는 즉시 최종 상태로 렌더한다 (AC-011)
