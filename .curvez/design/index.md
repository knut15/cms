# 디자인 스펙 — CMS 대시보드

`stack: nextjs` 단일. 모바일(RN) 대상이 없으므로 모든 스펙의 `platform:` 은 `nextjs` 이고 `route(rn)` 줄은 없다.
시안은 없다. 값의 근거는 `tokens.md` § 결정 근거에 있다.

| 문서 | 담는 것 |
|---|---|
| [tokens.md](tokens.md) | 토큰 표(라이트/다크 동시) · 이름 규칙 · 차트 팔레트 실측 · 대비 검증 |
| `screens/*.md` | 화면 6종의 layout / states / responsive / a11y |
| `components/*.md` | 컴포넌트 18종의 props / states / a11y / responsive / platform-diff |

## 화면 목록

| screen-id | route(nextjs) | 목표 | 관련 AC |
|---|---|---|---|
| [overview](screens/overview.md) | `/` | 두 앱을 합친 상태를 30초 안에 파악하고 이상이 있는 앱으로 이동 | AC-001, AC-002, AC-007, AC-008 |
| [app-detail](screens/app-detail.md) | `/apps/[appId]` | 한 앱의 추이·최근 이벤트로 문제 구간을 짚는다 | AC-003, AC-004 |
| [content](screens/content.md) | `/content` | 콘텐츠를 필터로 좁혀 상태 확인 | AC-005, AC-006 |
| [users](screens/users.md) | `/users` | 사용자를 앱·상태로 좁혀 확인 | AC-005, AC-006 |
| [activity](screens/activity.md) | `/activity` | 두 앱의 이벤트를 시간순으로 훑는다 | AC-007, AC-008 |
| [settings](screens/settings.md) | `/settings` | 앱 등록 정보와 Supabase 연동 상태 확인 | AC-012 |

## 컴포넌트 목록

| 컴포넌트 | 역할 |
|---|---|
| [AppShell](components/AppShell.md) | 사이드바 + 헤더 + 콘텐츠 3영역 레이아웃 |
| [SideNav](components/SideNav.md) | 좌측 네비게이션. 현재 경로 표시 (AC-010) |
| [TopBar](components/TopBar.md) | 상단 바. 페이지 제목·브레드크럼·테마 토글 |
| [ThemeToggle](components/ThemeToggle.md) | 라이트/다크/시스템 전환 |
| [KpiCard](components/KpiCard.md) | 지표 1개 + 전일 대비 증감(증가/감소/변화없음) |
| [Card](components/Card.md) | 콘텐츠 컨테이너. 제목·설명·액션 슬롯 |
| [LineChartCard](components/LineChartCard.md) | Chart.js 선 그래프 (추이) |
| [BarChartCard](components/BarChartCard.md) | Chart.js 막대 그래프 |
| [DoughnutChartCard](components/DoughnutChartCard.md) | Chart.js 도넛 그래프 (구성 비율) |
| [DataTable](components/DataTable.md) | 목록 표. 정렬·페이지네이션 없음 |
| [FilterBar](components/FilterBar.md) | 앱·상태 필터. URL 검색 파라미터 동기화 (AC-005) |
| [StatusBadge](components/StatusBadge.md) | 상태 뱃지 (active/paused/error/draft 등) |
| [Skeleton](components/Skeleton.md) | 로딩 자리표시자 (AC-007) |
| [EmptyState](components/EmptyState.md) | 빈 상태. `no-data` / `no-result` (AC-006) |
| [ErrorPanel](components/ErrorPanel.md) | 에러 + 재시도 (AC-008) |
| [ActivityFeed](components/ActivityFeed.md) | 이벤트 시간순 목록 |
| [PageTransition](components/PageTransition.md) | 라우트 전환 애니메이션 래퍼 (AC-011) |
| [Reveal](components/Reveal.md) | 요소 등장 애니메이션 래퍼 (AC-011) |

## 커버리지 — 화면 x 컴포넌트

`O` = 직접 사용, `-` = 사용하지 않음. AppShell/SideNav/TopBar/ThemeToggle/PageTransition/Reveal 은 전 화면 공통이다.

| 컴포넌트 | overview | app-detail | content | users | activity | settings |
|---|---|---|---|---|---|---|
| AppShell | O | O | O | O | O | O |
| SideNav | O | O | O | O | O | O |
| TopBar | O | O | O | O | O | O |
| ThemeToggle | O | O | O | O | O | O |
| PageTransition | O | O | O | O | O | O |
| Reveal | O | O | O | O | O | O |
| Card | O | O | - | - | O | O |
| KpiCard | O | O | - | - | - | - |
| LineChartCard | O | O | - | - | - | - |
| BarChartCard | O | O | - | - | - | - |
| DoughnutChartCard | O | O | - | - | - | - |
| DataTable | - | - | O | O | - | O |
| FilterBar | - | - | O | O | O | - |
| StatusBadge | O | O | O | O | - | O |
| ActivityFeed | O | O | - | - | O | - |
| Skeleton | O | O | O | O | O | O |
| EmptyState | O | O | O | O | O | O |
| ErrorPanel | O | O | O | O | O | O |

`content`/`users` 는 표 카드를 DataTable 이 자체 렌더하므로 Card 를 직접 쓰지 않는다(`settings` 는 카드 안에 표를 넣는다).
`activity` 는 FilterBar 를 쓰지만 AC-005 의 대상 화면은 아니다 — app-detail 에서 `?app=` 를 달고 들어오므로 같은 URL 동기화 방식을 적용했다.

## 수용 기준 커버리지

| AC | 어디서 값으로 확정했나 |
|---|---|
| AC-001 | `screens/overview.md` § kpi-row · `components/KpiCard.md` (증가/감소/변화없음 3상태) |
| AC-002 | `screens/overview.md` § trend · `components/LineChartCard.md` |
| AC-003 | `screens/app-detail.md` § state:error(404) · `components/ErrorPanel.md` variant=notFound |
| AC-004 | `screens/app-detail.md` § kpi-row/trend/composition/events |
| AC-005 | `components/FilterBar.md` § platform-diff (`useSearchParams` + `router.replace`) |
| AC-006 | `components/EmptyState.md` variant 표 · `screens/content.md`·`users.md` state:empty (a)(b) |
| AC-007 | `components/Skeleton.md`(delay 200) · 전 화면 state:loading |
| AC-008 | `components/ErrorPanel.md`(region/inline) · 전 화면 state:error |
| AC-009 | `tokens.md` § 대비 검증 (라이트 11쌍 / 다크 11쌍 실측 전부 통과) |
| AC-010 | `components/SideNav.md` state:current (인디케이터 바 + 굵기 + `aria-current`) |
| AC-011 | `tokens.md` § motion · `components/Reveal.md`·`PageTransition.md` + 전 컴포넌트 `## platform-diff` 의 motion 줄 |
| AC-012 | `screens/settings.md` § data-source (환경변수 체크리스트 + "목 데이터 사용 중" 뱃지) |
| AC-013 | `tokens.md` § breakpoint · 전 화면 `## responsive` |

## 미결 질문

오케스트레이터를 통해 확인이 필요한 것만 남긴다. 지어낸 값은 없다.

1. **KPI 라벨과 단위의 원문** — 요구사항 미결 질문 3(지표 정의: "활성 사용자" 기준, "오류율" 분모)이 미확정이라
   `KpiCard.hint` 를 비워 뒀다. 정의가 확정되면 `screens/overview.md` § kpi-row 의 note 와 `hint` 문구를 채운다.
   담당: `curvez-requirements`
2. **콘텐츠·사용자 표의 실제 열** — 요구사항 미결 질문 1(관리 항목 미정)이라 열 구성을 잠정으로 잡았다.
   콘텐츠 = [제목, 앱, 상태, 작성자, 수정일], 사용자 = [사용자, 앱, 상태, 마지막 활동, 가입일].
   확정되면 `screens/content.md`·`users.md` 의 table region note 만 고치면 된다. 컴포넌트 스펙은 열 정의를 prop 으로 받으므로 바뀌지 않는다.
   담당: `curvez-requirements`
3. **AC-013 의 1024~1280 구간** — 요구사항이 "1280 이상 고정 / 1024 미만 숨김" 만 말하고 사이에를 말하지 않아
   아이콘 전용 레일(폭 64)로 채웠다. 다르게 가려면 `tokens.md` § breakpoint 의 해석 문단과 각 화면 `## responsive` 의 1024~1279 줄만 고친다.
   담당: `curvez-orchestrator`
4. **라우트 exit 애니메이션 라이브러리** — App Router 는 exit 애니메이션을 기본 지원하지 않는다.
   `PageTransition.md` 는 진입만 필수로 두고 exit 를 선택으로 남겼다. 라이브러리 도입 여부는 구현 에이전트가 정하고 자기 핸드오프에 남긴다.
   담당: `curvez-nextjs`
5. **차트 계열 3·4·5 의 라이트 대비** — `dataviz` 기본 팔레트를 그대로 쓰면 라이트 서피스에서 2.17~2.82 로 3:1 미만이다.
   relief 규칙(범례 + "표로 보기")으로 대응했다. 앱이 3개 이상 등록되면 실제 화면에서 확인이 필요하다.
   이번 범위의 앱 2개는 계열 1·2 만 쓰므로 영향이 없다. 담당: `curvez-orchestrator`
