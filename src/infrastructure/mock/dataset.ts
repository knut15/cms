import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { ContentItem, ContentStatus } from "@/domain/content/content-item";
import type {
  MetricKey,
  MetricPoint,
  MetricSeries,
} from "@/domain/metric/metric";
import type { AppId, IsoDate, IsoDateTime } from "@/domain/shared";
import { MILLIS_PER_DAY, addDays, isoDateToUtcMillis } from "@/domain/shared";
import type { ManagedUser, UserStatus } from "@/domain/user/user";
import type {
  AppProfile,
  EventKindProfile,
  MetricProfile,
} from "@/infrastructure/mock/profiles";
import {
  APP_PROFILES,
  GIVEN_NAMES,
  OPERATORS,
  SURNAMES,
} from "@/infrastructure/mock/profiles";
import {
  createRandom,
  distribute,
  hashSeed,
  intBetween,
  pick,
  shuffle,
} from "@/infrastructure/mock/prng";

/**
 * 목 데이터셋 생성기.
 *
 * 기준 날짜 `today` 하나만 받아 **전부 결정적으로** 만든다. 같은 `today` 면 같은 데이터다.
 * 전역 난수도, 인자 없는 `Date` 생성자도 쓰지 않는다 —
 * 시각은 리포지터리가 주입받은 시계에서 와서 `today` 로 들어온다.
 *
 * 여기 있는 것은 **값을 만드는 규칙**이고, 값 자체(앱·지표 성격·이벤트 종류)는 `profiles.ts` 에 있다.
 * 오류율·증감률 같은 도메인 계산은 하지 않는다 — 지표의 원본 시계열만 만든다.
 */

/** 지표 시계열의 보관 창. 화면이 요구하는 30일보다 길게 잡아 창을 넓혀도 데이터가 비지 않게 한다 */
export const METRIC_HORIZON_DAYS = 60;

/** 앱마다 만드는 지표. 도메인 `MetricKey` 전부다 */
const METRIC_KEY_LIST: readonly MetricKey[] = [
  "activeUsers",
  "sessions",
  "requests",
  "errorRate",
  "retention",
];

/** 앱별 활동 이벤트 건수. 두 앱 합쳐 124건 */
const EVENT_COUNTS: Readonly<Record<string, number>> = {
  weather: 66,
  stamp: 58,
};

/** 앱별 콘텐츠 건수. 두 앱 합쳐 28건 */
const CONTENT_COUNT_PER_APP = 14;

/** 사용자 총원 */
const USER_COUNT = 46;

/** 사용자 중 두 앱 모두에 속하는 인원 */
const DUAL_APP_USER_COUNT = 14;

const MILLIS_PER_HOUR = 3_600_000;
const MILLIS_PER_MINUTE = 60_000;

/** 1970-01-01 은 목요일이다. UTC 밀리초에서 요일을 뽑을 때의 보정값 */
const WEEKDAY_EPOCH_OFFSET = 4;

export interface MockDataset {
  readonly today: IsoDate;
  readonly apps: readonly ManagedApp[];
  /** 앱 × 지표 전체. 보관 창은 `METRIC_HORIZON_DAYS` 일이고 점은 날짜 오름차순 */
  readonly series: readonly MetricSeries[];
  /** 시간 내림차순 */
  readonly events: readonly ActivityEvent[];
  /** `updatedAt` 내림차순 */
  readonly content: readonly ContentItem[];
  readonly users: readonly ManagedUser[];
}

/** 기준 날짜 하나로 데이터셋 전체를 만든다. 같은 인자는 같은 결과를 낸다 */
export function buildMockDataset(today: IsoDate): MockDataset {
  const apps = APP_PROFILES.map((profile) => profile.app);

  const series: MetricSeries[] = [];
  const events: ActivityEvent[] = [];
  const content: ContentItem[] = [];

  for (const profile of APP_PROFILES) {
    for (const key of METRIC_KEY_LIST) {
      series.push(buildSeries(profile, key, today));
    }
    events.push(...buildEvents(profile, today));
    content.push(...buildContent(profile, today));
  }

  return {
    today,
    apps,
    series,
    events: events.slice().sort(byOccurredAtDesc),
    content: content.slice().sort(byUpdatedAtDesc),
    users: buildUsers(today),
  };
}

/* ------------------------------------------------------------------ 지표 */

/**
 * 지표 계열 하나를 만든다.
 *
 * 값은 네 겹으로 쌓는다: **완만한 우상향 추세 × 주간 리듬(주말 감소) × 파동 × 잡음**,
 * 그리고 창 안에서 한두 번의 스파이크. 밋밋한 난수를 쓰면 차트가 의미를 잃는다.
 */
function buildSeries(
  profile: AppProfile,
  key: MetricKey,
  today: IsoDate,
): MetricSeries {
  const metric: MetricProfile = profile.metrics[key];
  const random = createRandom(hashSeed(`${profile.app.id}:${key}:${today}`));
  const from = addDays(today, -(METRIC_HORIZON_DAYS - 1));
  const spikes = pickSpikeIndices(random, METRIC_HORIZON_DAYS, metric.spikeCount);

  const points: MetricPoint[] = [];
  for (let index = 0; index < METRIC_HORIZON_DAYS; index += 1) {
    const date = addDays(from, index);
    const progress = index / (METRIC_HORIZON_DAYS - 1);

    let value = metric.base * (1 + metric.growth * progress);

    const weekday = weekdayOf(date);
    if (weekday === 0 || weekday === 6) {
      value *= metric.weekendFactor;
    }

    value *= 1 + metric.wave * Math.sin((index / 5.5) * Math.PI);
    value *= 1 + (random() * 2 - 1) * metric.noise;

    if (spikes.has(index)) {
      value *= metric.spikeFactor;
    }

    points.push({
      date,
      value: round(clamp(value, metric.min, metric.max), metric.decimals),
    });
  }

  return { appId: profile.app.id, key, unit: metric.unit, points };
}

/**
 * 스파이크가 앉을 인덱스.
 *
 * 창의 앞뒤 끝은 피한다 — 마지막 날이 스파이크면 KPI 의 전일 대비 증감이 항상 극단값이 되고,
 * 화면이 "매일 폭등" 처럼 보인다.
 */
function pickSpikeIndices(
  random: () => number,
  days: number,
  count: number,
): ReadonlySet<number> {
  const picked = new Set<number>();
  if (count <= 0 || days < 12) {
    return picked;
  }
  const low = 5;
  const high = days - 4;
  let guard = 0;
  while (picked.size < count && guard < count * 20) {
    picked.add(intBetween(random, low, high));
    guard += 1;
  }
  return picked;
}

/* --------------------------------------------------------------- 활동 이벤트 */

function buildEvents(
  profile: AppProfile,
  today: IsoDate,
): readonly ActivityEvent[] {
  const count = EVENT_COUNTS[profile.app.id] ?? 40;
  const random = createRandom(hashSeed(`${profile.app.id}:events:${today}`));
  const bag = expandByWeight(profile.eventKinds);
  const fallback = profile.eventKinds[0];

  // 가장 최근 이벤트를 오늘 10시(UTC)에 두고 과거로 거슬러 올라간다.
  // 미래 시각이 섞이면 "방금 일어난 일" 목록에 아직 오지 않은 시각이 뜬다.
  let at = isoDateToUtcMillis(today) + 10 * MILLIS_PER_HOUR;

  const events: ActivityEvent[] = [];
  for (let index = 0; index < count; index += 1) {
    const kind: EventKindProfile = pick(random, bag, fallback);
    const token = pick(random, profile.tokens, profile.app.name);

    events.push({
      id: `evt-${profile.app.id}-${String(index + 1).padStart(4, "0")}`,
      appId: profile.app.id,
      level: kind.level,
      kind: kind.kind,
      message: fillTemplate(kind.template, token, random),
      actor: resolveActor(kind.actor, random),
      occurredAt: toIsoDateTime(at),
    });

    at -= intBetween(random, 25, 320) * MILLIS_PER_MINUTE;
  }
  return events;
}

function fillTemplate(
  template: string,
  token: string,
  random: () => number,
): string {
  return template
    .replace("{token}", token)
    .replace("{n}", String(intBetween(random, 2, 48)))
    .replace("{v}", `v1.${intBetween(random, 4, 19)}.${intBetween(random, 0, 9)}`);
}

function resolveActor(
  actor: EventKindProfile["actor"],
  random: () => number,
): string | null {
  if (actor === "ci") {
    return "ci-bot";
  }
  if (actor === "operator") {
    return pick(random, OPERATORS, "운영자");
  }
  return null;
}

/** 가중치만큼 항목을 복제한 뽑기 통. 균등 추첨 한 번으로 가중 추첨이 된다 */
function expandByWeight(
  kinds: readonly EventKindProfile[],
): readonly EventKindProfile[] {
  const bag: EventKindProfile[] = [];
  for (const kind of kinds) {
    for (let index = 0; index < kind.weight; index += 1) {
      bag.push(kind);
    }
  }
  return bag;
}

/* ------------------------------------------------------------------ 콘텐츠 */

const CONTENT_STATUS_WEIGHTS: readonly {
  readonly value: ContentStatus;
  readonly weight: number;
}[] = [
  { value: "published", weight: 8 },
  { value: "draft", weight: 4 },
  { value: "archived", weight: 2 },
];

function buildContent(
  profile: AppProfile,
  today: IsoDate,
): readonly ContentItem[] {
  const random = createRandom(hashSeed(`${profile.app.id}:content:${today}`));
  const statuses = distribute(
    CONTENT_COUNT_PER_APP,
    CONTENT_STATUS_WEIGHTS,
    random,
  );
  const todayMillis = isoDateToUtcMillis(today);

  const items: ContentItem[] = [];
  for (let index = 0; index < CONTENT_COUNT_PER_APP; index += 1) {
    // 곱셈 계수로 돌려 제목 조합이 겹치지 않게 한다 (10 과 6 의 최소공배수는 30 > 14)
    const token = profile.tokens[(index * 3 + 1) % profile.tokens.length];
    const suffix =
      profile.contentTitleSuffixes[
        (index * 5 + 2) % profile.contentTitleSuffixes.length
      ];

    const daysAgo = intBetween(random, 0, 58);
    const updatedAt =
      todayMillis -
      daysAgo * MILLIS_PER_DAY +
      intBetween(random, 1, 23) * MILLIS_PER_HOUR;

    items.push({
      id: `cnt-${profile.app.id}-${String(index + 1).padStart(3, "0")}`,
      appId: profile.app.id,
      title: `${token} ${suffix}`,
      type: profile.contentTypes[(index * 2 + 1) % profile.contentTypes.length],
      status: statuses[index] ?? "draft",
      updatedAt: toIsoDateTime(updatedAt),
      author: random() < 0.15 ? null : pick(random, OPERATORS, "운영자"),
    });
  }
  return items;
}

/* ------------------------------------------------------------------ 사용자 */

const USER_STATUS_WEIGHTS: readonly {
  readonly value: UserStatus;
  readonly weight: number;
}[] = [
  { value: "active", weight: 14 },
  { value: "dormant", weight: 6 },
  { value: "blocked", weight: 3 },
];

function buildUsers(today: IsoDate): readonly ManagedUser[] {
  const random = createRandom(hashSeed(`users:${today}`));
  const statuses = distribute(USER_COUNT, USER_STATUS_WEIGHTS, random);
  const memberships = buildMemberships(random);
  const todayMillis = isoDateToUtcMillis(today);

  const users: ManagedUser[] = [];
  for (let index = 0; index < USER_COUNT; index += 1) {
    const surname = SURNAMES[(index * 7 + 3) % SURNAMES.length];
    const given = GIVEN_NAMES[(index * 5 + 1) % GIVEN_NAMES.length];
    const status = statuses[index] ?? "active";
    const serial = String(index + 1).padStart(3, "0");

    const joinedAt =
      todayMillis - intBetween(random, 20, 400) * MILLIS_PER_DAY;
    const lastSeenAt = resolveLastSeenAt(status, todayMillis, joinedAt, random);

    users.push({
      id: `usr-${serial}`,
      appIds: memberships[index] ?? ["weather"],
      displayName: `${surname.korean}${given.korean}`,
      email: `${given.roman}.${surname.roman}${serial}@example.com`,
      status,
      joinedAt: toIsoDateTime(joinedAt),
      lastSeenAt: lastSeenAt === null ? null : toIsoDateTime(lastSeenAt),
    });
  }
  return users;
}

/**
 * 마지막 접속 시각.
 *
 * 상태와 어긋나지 않게 만든다 — `dormant` 인데 어제 접속한 사용자가 있으면
 * 화면의 상태 배지가 데이터와 모순된다. 가입일보다 앞서지 않도록 잘라낸다.
 */
function resolveLastSeenAt(
  status: UserStatus,
  todayMillis: number,
  joinedAt: number,
  random: () => number,
): number | null {
  if (status === "blocked" && random() < 0.5) {
    return null;
  }
  const daysAgo =
    status === "active"
      ? intBetween(random, 0, 7)
      : status === "dormant"
        ? intBetween(random, 45, 150)
        : intBetween(random, 20, 90);
  const at =
    todayMillis -
    daysAgo * MILLIS_PER_DAY +
    intBetween(random, 1, 23) * MILLIS_PER_HOUR;
  return at < joinedAt ? joinedAt : at;
}

/**
 * 사용자별 소속 앱.
 *
 * 일부는 두 앱 모두에 속한다 — 앱 필터가 "합집합" 으로 도는지 화면에서 확인할 수 있어야 한다.
 */
function buildMemberships(random: () => number): readonly (readonly AppId[])[] {
  const primary = APP_PROFILES[0].app.id;
  const secondary = APP_PROFILES[1].app.id;
  const single = USER_COUNT - DUAL_APP_USER_COUNT;
  const primaryOnly = Math.ceil(single / 2);

  const plan: (readonly AppId[])[] = [];
  for (let index = 0; index < USER_COUNT; index += 1) {
    if (index < DUAL_APP_USER_COUNT) {
      plan.push([primary, secondary]);
    } else if (index < DUAL_APP_USER_COUNT + primaryOnly) {
      plan.push([primary]);
    } else {
      plan.push([secondary]);
    }
  }
  return shuffle(plan, random);
}

/* -------------------------------------------------------------------- 공용 */

function weekdayOf(date: IsoDate): number {
  const days = Math.floor(isoDateToUtcMillis(date) / MILLIS_PER_DAY);
  return (((days + WEEKDAY_EPOCH_OFFSET) % 7) + 7) % 7;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** 인자가 있는 Date 생성자다 — 현재 시각을 읽지 않는다 */
function toIsoDateTime(millis: number): IsoDateTime {
  return new Date(millis).toISOString();
}

function byOccurredAtDesc(
  a: { readonly occurredAt: IsoDateTime },
  b: { readonly occurredAt: IsoDateTime },
): number {
  if (a.occurredAt === b.occurredAt) {
    return 0;
  }
  return a.occurredAt < b.occurredAt ? 1 : -1;
}

function byUpdatedAtDesc(
  a: { readonly updatedAt: IsoDateTime },
  b: { readonly updatedAt: IsoDateTime },
): number {
  if (a.updatedAt === b.updatedAt) {
    return 0;
  }
  return a.updatedAt < b.updatedAt ? 1 : -1;
}
