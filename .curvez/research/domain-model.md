# 도메인 모델 계약 — 라운드 2·3·4 공용

이 문서는 **오케스트레이터가 확정한 타입 계약**이다. 여러 에이전트가 병렬로 이 계약에 맞춰 각자
자기 레이어를 구현하므로, 이름·시그니처를 임의로 바꾸면 다른 에이전트의 코드가 조용히 깨진다.
바꿔야 하면 고치지 말고 핸드오프의 `blocked_on` 에 `who: curvez-orchestrator` 로 남긴다.

관리 항목이 아직 미정이므로(요구사항의 미결 질문 1) **엔티티 필드는 화면을 그리는 데 필요한 최소치**다.
확정되면 이 파일과 `src/domain/` 을 함께 고친다.

## 식별자·공통

```ts
// src/domain/shared/*.ts
export type AppId = string;                 // 'weather' | 'stamp' 는 데이터일 뿐 타입이 아니다
export type IsoDate = string;               // 'YYYY-MM-DD'
export type IsoDateTime = string;           // ISO 8601
export type Trend = 'up' | 'down' | 'flat';
```

**`AppId` 를 리터럴 유니온으로 만들지 마라.** 앱은 데이터에서 오고 화면은 N개를 처리해야 한다(요구사항).

## 엔티티 · 값 객체

```ts
// src/domain/app/app.ts
export type AppStatus = 'active' | 'paused' | 'error';
export interface ManagedApp {
  readonly id: AppId;
  readonly name: string;
  readonly slug: string;
  readonly status: AppStatus;
  readonly description: string;
  readonly registeredAt: IsoDateTime;
}

// src/domain/metric/metric.ts
export type MetricKey =
  | 'activeUsers' | 'sessions' | 'requests' | 'errorRate' | 'retention';
export interface MetricPoint { readonly date: IsoDate; readonly value: number; }
export interface MetricSeries {
  readonly appId: AppId;
  readonly key: MetricKey;
  readonly unit: 'count' | 'percent' | 'ms';
  readonly points: readonly MetricPoint[];
}

// src/domain/metric/kpi.ts
export interface Kpi {
  readonly key: MetricKey;
  readonly label: string;
  readonly value: number;
  readonly unit: 'count' | 'percent' | 'ms';
  readonly previousValue: number;
  readonly deltaRatio: number;   // (value - previous) / previous. previous 가 0 이면 0
  readonly trend: Trend;
  /** true 면 값이 오르는 것이 나쁘다 (예: errorRate). 화면이 색을 뒤집는 데 쓴다 */
  readonly inverted: boolean;
}

// src/domain/activity/activity-event.ts
export type ActivityLevel = 'info' | 'warning' | 'error';
export interface ActivityEvent {
  readonly id: string;
  readonly appId: AppId;
  readonly level: ActivityLevel;
  readonly kind: string;          // 'deploy' | 'stamp.issued' | ... 자유 문자열. 미정이라 좁히지 않는다
  readonly message: string;
  readonly actor: string | null;
  readonly occurredAt: IsoDateTime;
}

// src/domain/content/content-item.ts
export type ContentStatus = 'published' | 'draft' | 'archived';
export interface ContentItem {
  readonly id: string;
  readonly appId: AppId;
  readonly title: string;
  readonly type: string;          // 미정. 자유 문자열
  readonly status: ContentStatus;
  readonly updatedAt: IsoDateTime;
  readonly author: string | null;
}

// src/domain/user/user.ts
export type UserStatus = 'active' | 'dormant' | 'blocked';
export interface ManagedUser {
  readonly id: string;
  readonly appIds: readonly AppId[];
  readonly displayName: string;
  readonly email: string;
  readonly status: UserStatus;
  readonly joinedAt: IsoDateTime;
  readonly lastSeenAt: IsoDateTime | null;
}
```

## 순수 계산 (domain)

프레임워크·I/O·현재 시각 직접 호출 없음. 필요한 시각은 **인자로 받는다** (lint 가 `new Date()` 를 막는다).

```ts
// src/domain/metric/metric-calculations.ts
export function computeDelta(current: number, previous: number): { deltaRatio: number; trend: Trend };
export function sumSeries(series: readonly MetricSeries[]): readonly MetricPoint[];   // 날짜별 합산
export function latestValue(series: MetricSeries): number;                            // 없으면 0
export function averageValue(series: MetricSeries): number;                           // 없으면 0
export function sliceLastDays(series: MetricSeries, days: number, today: IsoDate): MetricSeries;
export function toKpi(input: {
  key: MetricKey; label: string; unit: Kpi['unit'];
  value: number; previousValue: number; inverted?: boolean;
}): Kpi;
```

## 포트 (domain 이 선언, infrastructure 가 구현)

```ts
// src/domain/ports/*.ts
export interface AppRepository {
  listApps(): Promise<readonly ManagedApp[]>;
  findApp(id: AppId): Promise<ManagedApp | null>;
}

export interface MetricRepository {
  /** appIds 가 비면 전체 앱 */
  listSeries(query: {
    appIds: readonly AppId[];
    keys: readonly MetricKey[];
    days: number;
  }): Promise<readonly MetricSeries[]>;
}

export interface ActivityRepository {
  listEvents(query: {
    appIds: readonly AppId[];
    limit: number;
  }): Promise<readonly ActivityEvent[]>;
}

export interface ContentRepository {
  listContent(query: {
    appIds: readonly AppId[];
    statuses: readonly ContentStatus[];
  }): Promise<readonly ContentItem[]>;
}

export interface UserRepository {
  listUsers(query: {
    appIds: readonly AppId[];
    statuses: readonly UserStatus[];
  }): Promise<readonly ManagedUser[]>;
}

/** 데이터 출처가 무엇인지 화면에 알린다 (요구사항 AC-012) */
export interface DataSourceInfoPort {
  describe(): { kind: 'mock' | 'supabase'; detail: string };
}
```

**필터가 빈 배열이면 "전체"** 로 해석한다. 이 규칙을 구현·화면 양쪽이 동일하게 지킨다.

## 유스케이스 (application) — 화면이 부르는 유일한 진입점

```ts
// src/application/**/*.ts
export interface Clock { now(): Date }        // domain 이 아니라 application 이 선언. 주입받는다

export interface DashboardDeps {
  apps: AppRepository; metrics: MetricRepository; activity: ActivityRepository;
  content: ContentRepository; users: UserRepository; dataSource: DataSourceInfoPort;
  clock: Clock;
}

export function getOverview(deps: DashboardDeps): Promise<OverviewDto>;
export function getAppDashboard(deps: DashboardDeps, appId: AppId): Promise<AppDashboardDto | null>;
export function getContentList(deps: DashboardDeps, filter: ListFilter): Promise<ContentListDto>;
export function getUserList(deps: DashboardDeps, filter: ListFilter): Promise<UserListDto>;
export function getActivityFeed(deps: DashboardDeps, filter: { appIds: readonly AppId[] }): Promise<ActivityFeedDto>;
export function getSettings(deps: DashboardDeps): Promise<SettingsDto>;
```

`ListFilter` 는 `{ appIds: readonly AppId[]; statuses: readonly string[] }` 다.
DTO 는 **직렬화 가능한 값만** 담는다 (클라이언트 컴포넌트로 내려간다). `Date` 객체를 넣지 마라 — `IsoDateTime` 문자열이다.

각 목록 DTO 는 빈 상태 두 종을 구분하기 위해(AC-006) 아래를 함께 담는다:

```ts
interface ListDtoBase { readonly totalBeforeFilter: number; readonly filterApplied: boolean; }
```

- `items.length === 0 && totalBeforeFilter === 0` → `EmptyState variant="no-data"`
- `items.length === 0 && totalBeforeFilter > 0` → `EmptyState variant="no-result"`

## 컴포지션 루트

`src/composition.ts` 하나. 여기서만 `@/infrastructure/**` 를 import 한다.

```ts
export function createDashboardDeps(): DashboardDeps;
```

환경변수 `NEXT_PUBLIC_SUPABASE_URL` 과 `SUPABASE_SERVICE_ROLE_KEY`(또는 anon key)가 **둘 다 있으면** supabase 구현,
아니면 목 구현을 고른다. 이 판정은 `src/infrastructure/config/` 에서 하고 컴포지션 루트가 읽는다.

## 목 데이터 규칙

- **`Math.random()` 을 쓰지 마라.** 시드 기반 결정적 의사난수를 쓴다.
  이유: 서버에서 렌더한 값과 이후 렌더 값이 달라지면 화면이 새로고침마다 흔들리고, 스크린샷 비교가 불가능해진다.
- 앱 2개(`weather`, `stamp`)를 등록 데이터로 넣는다. 하드코딩 위치는 `src/infrastructure/mock/` 한 곳이다.
- 최근 30일 시계열을 만든다. 기준 날짜는 **주입받은 `Clock`** 에서 온다.
