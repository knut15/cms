# 오케스트레이터 판정 — 라운드 간 충돌 해소

에이전트가 `decisions`/`blocked_on` 으로 올린 충돌 중 **오케스트레이터가 판정한 것**을 남긴다.
이후 라운드의 담당은 이 문서를 계약과 동급으로 취급한다.

## D-001 — `MetricKey` 에 "평균 응답시간" 을 추가하지 않는다

- **올린 곳:** 도메인·애플리케이션 담당. `.curvez/design/screens/app-detail.md` 의 KPI 중
  "평균 응답시간" 에 대응하는 `MetricKey` 가 계약(`.curvez/research/domain-model.md`)에 없다.
- **판정:** 추가하지 않는다. `retention` 으로 대체한 구현을 그대로 둔다.
- **이유:** 지표 정의가 아직 미결이다(`.curvez/requirements.md` 미결 질문 3). 지금 키를 늘리면
  의미가 정해지지 않은 값이 하나 더 생기고, 목 데이터가 그 값을 그럴듯하게 지어내게 된다.
  화면에는 실제로 정의된 지표만 올린다.
- **되돌릴 위치:** `src/domain/metric/metric.ts` 의 `MetricKey`, `.curvez/research/domain-model.md`,
  목 데이터 생성기. 세 곳을 함께 고친다.

## D-002 — 상태 값의 단일 출처는 도메인 계약이다. 화면은 라벨만 매핑한다

- **올린 곳:** 도메인·애플리케이션 담당. `.curvez/design/screens/content.md` 와 `users.md` 의 상태 필터 항목이
  `ContentStatus`/`UserStatus` 와 어긋난다.
  - content: 디자인 `draft·active·paused·error` vs 계약 `published·draft·archived`
  - user: 디자인 `inactive` vs 계약 `dormant`
- **판정:** **계약이 이긴다.** 값은 `published | draft | archived`, `active | dormant | blocked` 다.
  디자인 문서는 고치지 않는다(디자이너 라운드는 끝났고 검증 통과 상태다) — 대신
  **presentation 레이어에서 값 → 한글 라벨 매핑**을 둔다.
- **이유:** 값과 라벨은 다른 것이다. 값은 도메인·DB·URL 검색 파라미터가 공유하는 식별자라 하나여야 하고,
  라벨은 화면 언어라 바뀌어도 아무것도 안 깨진다. 디자인 문서의 항목명은 라벨 초안으로 읽는다.
- **매핑을 둘 위치:** `src/presentation/view-model/` (라우트 담당 소유).
- **되돌릴 위치:** `src/domain/content/content-item.ts`, `src/domain/user/user.ts` 의 union 타입.

## D-003 — 화면 라벨 한글 표기

D-002 의 매핑 값이다. 라우트 담당이 `src/presentation/view-model/` 에 이대로 넣는다.

| 값 | 라벨 |
|---|---|
| `ContentStatus.published` | 게시됨 |
| `ContentStatus.draft` | 초안 |
| `ContentStatus.archived` | 보관됨 |
| `UserStatus.active` | 활성 |
| `UserStatus.dormant` | 휴면 |
| `UserStatus.blocked` | 차단 |
| `AppStatus.active` | 정상 |
| `AppStatus.paused` | 일시중지 |
| `AppStatus.error` | 오류 |
| `ActivityLevel.info` | 정보 |
| `ActivityLevel.warning` | 경고 |
| `ActivityLevel.error` | 오류 |

## D-004 — URL 검색 파라미터 규약 (AC-005)

`/content` 와 `/users` 의 필터는 URL 에 남아야 새로고침에도 유지된다. 형식을 여기서 고정한다.

- 파라미터 이름: `app`, `status`
- 다중 선택은 **쉼표 구분**: `?app=weather,stamp&status=published,draft`
- **파라미터가 없거나 빈 문자열이면 "전체"** 로 해석한다 (계약의 "빈 배열 = 전체" 와 일치)
- 계약에 없는 값이 오면 **무시하고 전체로 떨어뜨린다.** 400 을 내거나 예외를 던지지 않는다
  — 관리자가 URL 을 손으로 고칠 수 있고, 오타 하나로 화면이 죽으면 안 된다
- `searchParams` 를 읽는 페이지는 동적 렌더링이 된다. 그것으로 충분하다 — 캐시하지 않는다
