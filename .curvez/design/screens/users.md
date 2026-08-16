# screen: users
platform: nextjs
route(nextjs): /users
goal: 사용자 목록을 앱·상태로 좁혀 확인한다 (AC-005, AC-006)
entry: 사이드바 "사용자"
exit: 사이드바로 다른 화면. 사용자 상세·정지·삭제는 이번 범위 밖이다(요구사항 미결 질문 1)

## layout
- region: header
  - fixed: true
  - role: 페이지 제목 "사용자" 와 테마 토글
  - component: TopBar(title="사용자")
  - tokens: bg=--color-bg-surface, height=56
- region: content
  - scroll: true
  - role: 필터로 범위를 좁히고 표에서 사용자 상태를 확인한다. content 화면과 같은 구조를 의도적으로 재사용한다
  - tokens: padding=--space-8, gap=--space-6, max-width=1440
  - region: filter
    - sticky: true
    - role: 앱 필터·상태 필터. 값은 URL 검색 파라미터(`?app=&status=`)와 양방향 동기화한다 (AC-005)
    - component: FilterBar(filters=[app, status])
    - priority: 1
    - note: 상태 항목 = 전체 · active · inactive · blocked. 앱 항목은 content 화면과 동일하게 데이터에서 온다
  - region: result-count
    - role: 현재 필터에서 몇 건인지 알린다
    - component: 텍스트 1줄
    - tokens: font-size=--font-size-body-sm, color=--color-text-secondary
  - region: table
    - role: 사용자 목록 표. 정렬·페이지네이션은 이번 범위 밖이다
    - component: DataTable(columns=[사용자, 앱, 상태, 마지막 활동, 가입일]) + StatusBadge(상태 열)
    - priority: 2
    - note: 사용자 열은 아바타(24, --radius-pill) + 표시 이름 + 식별자(--font-family-mono, --font-size-caption, --color-text-muted) 2줄. 마지막 활동·가입일은 right + tabular-nums

## states
- state:default — 필터 결과 1건 이상
- state:loading — table 본문만 Skeleton 행 8개로 치환. filter·result-count·header 유지. 200ms 미만이면 표시하지 않는다 (AC-007)
- state:empty — **두 가지로 나눈다 (AC-006).** (a) 필터가 전부 "전체" 인데 0건 → EmptyState(variant=no-data), 문구 "등록된 사용자가 없습니다", 보조 문구 "앱에서 사용자가 생기면 여기에 표시됩니다.", CTA 없음. (b) 필터가 걸린 상태에서 0건 → EmptyState(variant=no-result), 문구 "조건에 맞는 사용자가 없습니다", 보조 문구 "필터를 바꾸거나 초기화해 보세요.", CTA "필터 초기화" → 검색 파라미터 전부 제거. 두 경우 모두 filter 는 유지한다
- state:error — table 영역만 ErrorPanel 로 치환. 문구 "사용자 목록을 불러오지 못했습니다", 재시도 버튼 1개. filter·header 는 남는다 (AC-008)

## responsive
- nextjs: <640 — FilterBar 세로 스택, 표는 카드 리스트로 전환(사용자/앱·상태/마지막 활동 3줄), content padding=--space-4
- nextjs: 640~1023 — FilterBar 한 줄, 표 가로 스크롤(min-width 760), 사이드바 숨김 (AC-013)
- nextjs: 1024~1279 — 전체 열 노출, 사이드바 아이콘 레일
- nextjs: >=1280 — 전체 열 노출, 사이드바 고정 노출 (AC-013)

## a11y
- focus-order: skip-link → sidenav.현재항목 → topbar.themeToggle → filter.app → filter.status → filter.초기화 → table.헤더 → table.row[0..n] → empty/error 의 CTA
- landmark: 사이드바 = navigation, header = banner, content = main, filter = search, table = table
- announce: 필터 변경 후 `aria-live="polite"` 로 "총 <n>건". 0건이면 해당 EmptyState 제목 문구를 읽는다
- motion: 표 행 Reveal(상위 6행까지 stagger), 필터 변경 시 본문만 --motion-duration-fast fade 교체. `prefers-reduced-motion: reduce` 면 전부 끄고 즉시 교체 (AC-011)
