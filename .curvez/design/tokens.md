# 디자인 토큰 — CMS 대시보드

`stack: nextjs` 단일. 모바일(RN) 대상이 없으므로 모든 토큰은 웹 값 하나만 갖는다.
단위가 없는 숫자는 **CSS px** 이다. 폰트는 구현 시 `rem`(루트 16px)으로 환산한다 — `16 → 1rem`.

## 이름 규칙

`--<category>-<role>-<variant>` (소문자 kebab-case)

- `category` ∈ `color` | `space` | `font` | `radius` | `elevation` | `motion` | `breakpoint` | `chart`
- `role` 은 **의미**를 쓴다. `bg-canvas`, `text-primary`, `border-subtle` 처럼.
- **값-이름 금지.** `--color-blue-500`, `--color-gray-900` 같은 이름은 다크에서 이름이 거짓말을 하므로 쓰지 않는다.
- 상태 변형은 접미사로 붙인다: `--color-accent-primary-hover`, `--color-accent-primary-disabled`.

## 결정 근거

시안이 없다. `curvez-designer.md` 의 "시안이 없을 때 결정 근거" 순서를 그대로 적용했다.

1. **요구사항 흐름** — `.curvez/requirements.md` 의 AC-001~AC-013 에서 화면 6종·KPI·차트 3종·필터·상태 4종을 뽑았다.
2. **레포에 이미 있는 값** — `src/app/globals.css` 에 `--background`(`#ffffff` / `#0a0a0a`)와 `--foreground`(`#171717` / `#ededed`) 두 개뿐이었다.
   이 둘은 `create-next-app` 기본값이고 서피스·보조 텍스트·경계선이 없어 대시보드를 조립할 수 없다.
   지각 임계(명도차 5%) 안에서 `--color-bg-canvas`·`--color-text-primary` 로 흡수하고 나머지는 새로 정의했다.
   구현 시 `globals.css` 의 기존 두 변수는 아래 토큰으로 치환한다.
3. **플랫폼 관례** — 웹이므로 `hover`·`focus-visible`·브레이크포인트를 정의한다. 터치 타깃은 24x24 + 인접 8px 기준.
4. **기본 스케일** — 간격 4pt 그리드, 타이포 6단계, radius 4단계.

차트 색은 `dataviz` 스킬의 검증된 기본 팔레트(`references/palette.md`)의 hex 를 **그대로** 가져왔다.
눈대중으로 만든 값이 하나도 없으며, `scripts/validate_palette.js` 로 라이트·다크 양쪽을 실측했다(맨 아래 § 차트 팔레트 실측).

---

## color — 배경

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --color-bg-canvas | #F5F7FA | #0B0F14 | 화면 최하단 배경. `<body>` |
| --color-bg-surface | #FFFFFF | #141A21 | 카드·패널·표 배경 |
| --color-bg-elevated | #FFFFFF | #1B222B | 툴팁·드롭다운·팝오버 배경 (surface 위에 겹치는 면) |
| --color-bg-subtle | #EEF1F6 | #1B222B | 표 헤더·스켈레톤 바탕·비활성 칩 |
| --color-bg-sidebar | #FFFFFF | #0F151C | 사이드바 배경 |
| --color-bg-hover | #F0F3F8 | #1E262F | 표 행·메뉴 항목 호버 |
| --color-bg-selected | #E6EEFC | #17293F | 현재 경로/선택 항목 배경 (AC-010) |

`--color-bg-elevated` 와 `--color-bg-subtle` 는 다크에서 값이 같지만 **의미가 다르므로 나눈다**
(겹치는 면 vs 같은 면 안의 약한 영역). 라이트에서는 값이 갈린다.

## color — 텍스트

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --color-text-primary | #111827 | #E8EDF2 | 본문·제목·KPI 수치 |
| --color-text-secondary | #475467 | #A9B4C2 | 보조 설명·표 셀 부가 정보 |
| --color-text-muted | #667085 | #8A96A6 | 타임스탬프·축 라벨·placeholder |
| --color-text-on-accent | #FFFFFF | #0B0F14 | accent 배경 위 라벨 |
| --color-text-link | #1D4ED8 | #93C5FD | 인라인 링크 |

## color — accent

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --color-accent-primary | #2563EB | #60A5FA | 주요 CTA 배경·활성 표시 |
| --color-accent-primary-hover | #1D4ED8 | #93C5FD | CTA 호버 |
| --color-accent-primary-active | #1E40AF | #BFDBFE | CTA `:active` |
| --color-accent-primary-disabled | #C7D7F7 | #24354D | CTA disabled 배경 |
| --color-accent-primary-subtle | #E6EEFC | #17293F | accent 계열 약한 배경(뱃지·선택 칩) |

## color — 상태

`dataviz` 규칙: 상태색은 계열색으로 재사용하지 않는다. 항상 **아이콘 + 라벨**과 같이 쓴다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --color-status-success | #027A48 | #6CE9A6 | 정상·증가(good) 전경 |
| --color-status-success-bg | #E7F6EF | #10281E | 정상 뱃지 배경 |
| --color-status-warning | #B54708 | #FEC84B | 경고·일시중지 전경 |
| --color-status-warning-bg | #FDF3E7 | #2B2110 | 경고 뱃지 배경 |
| --color-status-danger | #B42318 | #FDA29B | 오류·감소(bad) 전경 |
| --color-status-danger-bg | #FDECEA | #2E1512 | 오류 뱃지 배경 |
| --color-status-neutral | #475467 | #A9B4C2 | 초안·변화없음 전경 |
| --color-status-neutral-bg | #EEF1F6 | #1E262F | 중립 뱃지 배경 |

## color — 경계

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --color-border-subtle | #E4E7EC | #2B3440 | 카드·패널 테두리 |
| --color-border-strong | #CDD3DC | #3A4553 | 입력·셀렉트 테두리 |
| --color-divider | #EEF1F6 | #232C36 | 표 행 구분선·사이드바 그룹 구분 |
| --color-focus-ring | #2563EB | #93C5FD | `:focus-visible` 링 |

`--color-border-subtle` 와 `--color-divider` 는 값이 가깝지만 **의미가 다르므로 나눈다**
(면의 외곽 vs 면 내부의 항목 구분). 구현자가 표 안에서 카드 테두리 색을 쓰는 것을 막는 것이 목적이다.

## space

4pt 그리드. 중간값을 임의로 만들지 않는다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --space-1 | 4 | 4 | 아이콘과 라벨 사이 |
| --space-2 | 8 | 8 | 밀착 간격·뱃지 내부 좌우 |
| --space-3 | 12 | 12 | 표 셀 상하 패딩 |
| --space-4 | 16 | 16 | 카드 내부 패딩(기본) |
| --space-6 | 24 | 24 | 카드 사이 간격·섹션 내부 여백 |
| --space-8 | 32 | 32 | 섹션 사이 간격 |
| --space-12 | 48 | 48 | 페이지 상단 여백·빈 상태 상하 여백 |

## font

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --font-family-sans | system-ui, -apple-system, "Segoe UI", sans-serif | system-ui, -apple-system, "Segoe UI", sans-serif | 전체 UI |
| --font-family-mono | ui-monospace, SFMono-Regular, Menlo, monospace | ui-monospace, SFMono-Regular, Menlo, monospace | ID·환경변수 키 표시 |
| --font-size-caption | 12 | 12 | 뱃지·타임스탬프·축 눈금 |
| --font-size-body-sm | 14 | 14 | 표 셀·보조 설명·네비 라벨 |
| --font-size-body | 16 | 16 | 본문 |
| --font-size-title | 20 | 20 | 카드 제목 |
| --font-size-heading | 24 | 24 | 페이지 제목 |
| --font-size-display | 32 | 32 | KPI 수치 |
| --font-weight-regular | 400 | 400 | 본문 |
| --font-weight-medium | 500 | 500 | 라벨·표 헤더·네비 활성 |
| --font-weight-bold | 700 | 700 | KPI 수치·페이지 제목 |
| --font-line-tight | 1.25 | 1.25 | 제목·KPI |
| --font-line-normal | 1.5 | 1.5 | 본문·표 |
| --font-numeric-tabular | tabular-nums | tabular-nums | 표 숫자 열·축 눈금 (KPI 수치에는 쓰지 않는다) |

## radius

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --radius-sm | 4 | 4 | 뱃지·차트 막대 끝 |
| --radius-md | 8 | 8 | 버튼·입력·스켈레톤 |
| --radius-lg | 12 | 12 | 카드·패널 |
| --radius-pill | 999 | 999 | 필터 칩·아바타 |

## elevation

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --elevation-flat | none | none | 기본 카드(테두리로만 구분) |
| --elevation-card | 0 1 2 0 rgba(16,24,40,0.06) | 0 1 2 0 rgba(0,0,0,0.40) | 호버된 카드·KPI 카드 |
| --elevation-popover | 0 8 24 -4 rgba(16,24,40,0.14) | 0 8 24 -4 rgba(0,0,0,0.60) | 툴팁·드롭다운 |

값은 `box-shadow` 의 `offset-x offset-y blur spread color` 이다(px 단위 생략).

## motion

애니메이션은 제품 요구사항이다(AC-011). **모든 모션 토큰은 `prefers-reduced-motion: reduce` 에서 duration 을 `0`으로 치환하고 이동 거리를 `0`으로 만든다. 요소는 최종 상태로 즉시 나타난다 — 사라지지 않는다.**

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --motion-duration-instant | 80 | 80 | 호버·포커스 링 (ms) |
| --motion-duration-fast | 150 | 150 | 뱃지·칩 상태 변화, 툴팁 등장 (ms) |
| --motion-duration-base | 220 | 220 | 요소 등장(Reveal)·카드 전환 (ms) |
| --motion-duration-slow | 320 | 320 | 라우트 전환(PageTransition)·차트 초기 그리기 (ms) |
| --motion-easing-standard | cubic-bezier(0.2, 0, 0, 1) | cubic-bezier(0.2, 0, 0, 1) | 기본. 등장·이동 |
| --motion-easing-decelerate | cubic-bezier(0, 0, 0, 1) | cubic-bezier(0, 0, 0, 1) | 진입 전용(화면에 들어옴) |
| --motion-easing-accelerate | cubic-bezier(0.3, 0, 1, 1) | cubic-bezier(0.3, 0, 1, 1) | 이탈 전용(화면에서 나감) |
| --motion-distance-reveal | 12 | 12 | Reveal 의 translateY 시작 거리 (px) |
| --motion-stagger-step | 60 | 60 | 형제 요소 순차 등장 간격 (ms). 최대 6개까지만 누적 |

## breakpoint

데스크톱 1순위. `min-width` 기준으로 쓴다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --breakpoint-sm | 640 | 640 | 단일 열 → 2열 전환 하한 |
| --breakpoint-md | 1024 | 1024 | 사이드바 노출 하한 (AC-013: 미만이면 숨김) |
| --breakpoint-lg | 1280 | 1280 | 사이드바 고정 노출 (AC-013) · 4열 KPI |

**AC-013 해석 확정:** `<1024` 사이드바 숨김(햄버거 → 오버레이 Drawer), `1024~1279` 아이콘 전용 레일(폭 64)로 노출,
`>=1280` 라벨 포함 고정 사이드바(폭 240). 요구사항은 1024~1280 구간을 명시하지 않아 레일로 채웠다.

## chart

`--chart-*` 는 Chart.js 옵션에 그대로 들어가는 값이다.

| 토큰 | 라이트 | 다크 | 용도 |
|---|---|---|---|
| --chart-surface | #FFFFFF | #141A21 | 차트가 그려지는 면. 대비 계산의 기준 배경 |
| --chart-grid | #E4E7EC | #2B3440 | 격자선(hairline 1px) |
| --chart-axis | #CDD3DC | #3A4553 | 축·베이스라인 |
| --chart-tick-label | #667085 | #8A96A6 | 축 눈금 라벨 |
| --chart-tooltip-bg | #111827 | #1B222B | 툴팁 배경 |
| --chart-tooltip-text | #FFFFFF | #E8EDF2 | 툴팁 본문 |
| --chart-series-1 | #2A78D6 | #3987E5 | **앱 `weather` 고정 배정** |
| --chart-series-2 | #EB6834 | #D95926 | **앱 `stamp` 고정 배정** |
| --chart-series-3 | #1BAF7A | #199E70 | 3번째로 등록되는 앱 / 구성 비율 3번째 조각 |
| --chart-series-4 | #EDA100 | #C98500 | 4번째 계열 |
| --chart-series-5 | #E87BA4 | #D55181 | 5번째 계열 |
| --chart-series-6 | #008300 | #008300 | 6번째 계열 |
| --chart-fill-opacity | 0.12 | 0.18 | 선 그래프 영역 채우기 불투명도 |
| --chart-line-width | 2 | 2 | 선 두께 (px) |
| --chart-point-radius | 0 | 0 | 기본 점 반경. 호버 시 4 |
| --chart-bar-radius | 4 | 4 | 막대 데이터 끝 rounding (px) |
| --chart-doughnut-cutout | 68% | 68% | 도넛 안쪽 지름 비율 |
| --chart-segment-gap | 2 | 2 | 인접 채움 사이 서피스 간격 (px). 도넛 `borderWidth` 로 구현 |

### 계열 색 배정 규칙 (고정)

- **색은 엔티티를 따른다. 순위를 따르지 않는다.** 필터로 앱이 하나 빠져도 남은 앱의 색은 바뀌지 않는다.
- `weather` = 계열 1, `stamp` = 계열 2 로 **하드 고정**. 이후 등록되는 앱은 `appId` 사전순으로 계열 3→6 을 받는다.
- 7번째 앱부터는 새 색을 만들지 않는다. `기타` 로 접고 계열 6 을 재사용한다.
- **이중 y축을 만들지 않는다.** 척도가 다른 두 지표는 차트를 둘로 나눈다.
- 계열이 2개 이상이면 범례를 항상 둔다. 계열이 1개면 범례를 두지 않는다(카드 제목이 이름이다).

### 차트 팔레트 실측 (`dataviz` 검증기 출력 원문)

라이트(surface `#FFFFFF`):

```
[PASS] Lightness band         all 6 inside L 0.43–0.77
[PASS] Chroma floor           all 6 >= 0.1
[PASS] CVD separation         worst adjacent #eda100↔#1baf7a ΔE 9.1 (protan) · tritan 5.8
[PASS] Normal-vision floor    worst adjacent #e87ba4↔#eda100 ΔE 19.6 (normal)
[WARN] Contrast vs surface    below 3:1 — relief required: [["#1baf7a",2.82],["#eda100",2.17],["#e87ba4",2.69]]
→ ALL CHECKS PASS
```

다크(surface `#141A21`):

```
[PASS] Lightness band         all 6 inside L 0.48–0.67
[PASS] Chroma floor           all 6 >= 0.1
[PASS] CVD separation         worst adjacent #c98500↔#199e70 ΔE 8.4 (protan) · tritan 8.7
[PASS] Normal-vision floor    worst adjacent #d55181↔#c98500 ΔE 19.3 (normal)
[PASS] Contrast vs surface    all 6 >= 3:1
→ ALL CHECKS PASS
```

**라이트의 WARN 은 무시하지 않는다.** 계열 3·4·5 는 라이트 서피스에서 3:1 미만이므로
`dataviz` 의 relief 규칙을 적용한다 — 이 세 계열이 화면에 나오는 카드는
(a) 범례를 항상 노출하고, (b) 마지막 데이터 포인트에 직접 라벨을 붙이거나 카드 하단에 표 보기(`표로 보기` 토글)를 제공한다.
relief 없이 이 색만으로 값을 읽게 하는 구현은 실패다. 이번 범위의 앱 2개(`weather`, `stamp`)는 계열 1·2 만 쓰므로 라이트에서도 3:1 을 넘는다.

---

## 대비 검증

- fg=#111827 bg=#FFFFFF mode=light min=4.5   # 본문/서피스
- fg=#111827 bg=#F5F7FA mode=light min=4.5   # 본문/캔버스
- fg=#475467 bg=#FFFFFF mode=light min=4.5   # 보조/서피스
- fg=#667085 bg=#FFFFFF mode=light min=4.5   # 최약 텍스트(muted)/서피스
- fg=#FFFFFF bg=#2563EB mode=light min=4.5   # CTA 라벨/CTA 배경
- fg=#B42318 bg=#FDECEA mode=light min=4.5   # 에러 뱃지 전경/배경
- fg=#1D4ED8 bg=#E6EEFC mode=light min=4.5   # 현재 경로 네비 라벨/선택 배경
- fg=#667085 bg=#C7D7F7 mode=light min=3     # disabled CTA 라벨/배경 (WCAG 1.4.11)
- fg=#2A78D6 bg=#FFFFFF mode=light min=3     # 차트 계열1(weather)/차트 캔버스
- fg=#EB6834 bg=#FFFFFF mode=light min=3     # 차트 계열2(stamp)/차트 캔버스
- fg=#008300 bg=#FFFFFF mode=light min=3     # 차트 계열6/차트 캔버스
- fg=#E8EDF2 bg=#0B0F14 mode=dark  min=4.5   # 본문/캔버스
- fg=#E8EDF2 bg=#141A21 mode=dark  min=4.5   # 본문/서피스
- fg=#A9B4C2 bg=#141A21 mode=dark  min=4.5   # 보조/서피스
- fg=#8A96A6 bg=#141A21 mode=dark  min=4.5   # 최약 텍스트(muted)/서피스
- fg=#0B0F14 bg=#60A5FA mode=dark  min=4.5   # CTA 라벨/CTA 배경
- fg=#FDA29B bg=#2E1512 mode=dark  min=4.5   # 에러 뱃지 전경/배경
- fg=#93C5FD bg=#17293F mode=dark  min=4.5   # 현재 경로 네비 라벨/선택 배경
- fg=#8A96A6 bg=#24354D mode=dark  min=3     # disabled CTA 라벨/배경 (WCAG 1.4.11)
- fg=#3987E5 bg=#141A21 mode=dark  min=3     # 차트 계열1(weather)/차트 캔버스
- fg=#D95926 bg=#141A21 mode=dark  min=3     # 차트 계열2(stamp)/차트 캔버스
- fg=#008300 bg=#141A21 mode=dark  min=3     # 차트 계열6/차트 캔버스
