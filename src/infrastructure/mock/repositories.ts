import type { ActivityEvent } from "@/domain/activity/activity-event";
import type { ManagedApp } from "@/domain/app/app";
import type { ContentItem } from "@/domain/content/content-item";
import type { MetricSeries } from "@/domain/metric/metric";
import type {
  ActivityRepository,
  AdminRepository,
  AppRepository,
  CmsMenuRepository,
  ContentRepository,
  DataSourceInfoPort,
  MetricRepository,
  SiteRepository,
  UserRepository,
} from "@/domain/ports";
import type { AppId, IsoDate } from "@/domain/shared";
import type { ManagedUser } from "@/domain/user/user";
import { createMockAdminRepository } from "@/infrastructure/mock/admin-store";
import { createMockCmsMenuRepository } from "@/infrastructure/mock/cms-menu-store";
import { createMockSiteRepository } from "@/infrastructure/mock/site-store";
import type { MockDataset } from "@/infrastructure/mock/dataset";
import {
  METRIC_HORIZON_DAYS,
  buildMockDataset,
} from "@/infrastructure/mock/dataset";

/**
 * 목 데이터로 6개 포트를 구현한다 (AC-012).
 *
 * **필터 규약: 빈 배열은 "전체" 다.** 이걸 어기면 화면이 전부 빈 목록이 된다.
 *
 * 기준 날짜는 주입받은 시계에서 온다. 데이터셋은 날짜별로 한 번만 만들고 캐시하므로
 * 같은 날 안에서는 몇 번을 호출해도 완전히 같은 값이 나온다.
 */

/** `Clock` 과 구조적으로 같다. application 타입을 import 하지 않으려고 함수 타입으로 받는다 */
type NowFn = () => Date;

/**
 * 목 구현이 내놓는 포트 묶음. 시계는 컴포지션 루트가 따로 넣는다.
 *
 * supabase 쪽에도 같은 모양의 타입이 따로 있다. 하나로 합치면 두 하위 폴더가 서로를
 * 참조하게 되고, 목 구현을 지울 때 supabase 구현이 함께 깨진다.
 */
export interface MockAdapters {
  readonly apps: AppRepository;
  readonly metrics: MetricRepository;
  readonly activity: ActivityRepository;
  readonly content: ContentRepository;
  readonly sites: SiteRepository;
  readonly cmsMenu: CmsMenuRepository;
  readonly admins: AdminRepository;
  readonly users: UserRepository;
  readonly dataSource: DataSourceInfoPort;
}

export interface MockAdapterOptions {
  readonly now: NowFn;
  /** 왜 목 데이터인지. `/settings` 가 그대로 보여준다 */
  readonly reason: string;
}

export function createMockAdapters(options: MockAdapterOptions): MockAdapters {
  let cache: { readonly today: IsoDate; readonly data: MockDataset } | null =
    null;

  /** 날짜가 바뀌기 전까지 같은 객체를 돌려준다 — 호출마다 다시 만들면 값이 흔들린다 */
  const dataset = (): MockDataset => {
    const today = options.now().toISOString().slice(0, 10);
    if (cache === null || cache.today !== today) {
      cache = { today, data: buildMockDataset(today) };
    }
    return cache.data;
  };

  return {
    apps: {
      listApps: (): Promise<readonly ManagedApp[]> =>
        Promise.resolve(dataset().apps),
      findApp: (id: AppId): Promise<ManagedApp | null> =>
        Promise.resolve(dataset().apps.find((app) => app.id === id) ?? null),
    },

    metrics: {
      listSeries: (query): Promise<readonly MetricSeries[]> => {
        const data = dataset();
        const appFilter = toFilterSet(query.appIds);
        const keyFilter = toFilterSet(query.keys);
        const take = clampCount(query.days, METRIC_HORIZON_DAYS);

        const result = data.series
          .filter(
            (series) =>
              matches(appFilter, series.appId) && matches(keyFilter, series.key),
          )
          .map(
            (series): MetricSeries => ({
              ...series,
              points: series.points.slice(series.points.length - take),
            }),
          );
        return Promise.resolve(result);
      },
    },

    activity: {
      listEvents: (query): Promise<readonly ActivityEvent[]> => {
        const data = dataset();
        const appFilter = toFilterSet(query.appIds);
        const items = data.events.filter((event) =>
          matches(appFilter, event.appId),
        );
        return Promise.resolve(items.slice(0, clampCount(query.limit, items.length)));
      },
    },

    content: {
      listContent: (query): Promise<readonly ContentItem[]> => {
        const data = dataset();
        const appFilter = toFilterSet(query.appIds);
        const statusFilter = toFilterSet(query.statuses);
        const items = data.content.filter(
          (item) =>
            matches(appFilter, item.appId) && matches(statusFilter, item.status),
        );
        return Promise.resolve(items);
      },
    },

    // 목 모드에서 유일하게 쓰기가 있는 포트. 상태는 모듈 밖(globalThis)에 산다
    sites: createMockSiteRepository(options.now),
    cmsMenu: createMockCmsMenuRepository(),
    admins: createMockAdminRepository(options.now),

    users: {
      listUsers: (query): Promise<readonly ManagedUser[]> => {
        const data = dataset();
        const appFilter = toFilterSet(query.appIds);
        const statusFilter = toFilterSet(query.statuses);
        const items = data.users.filter(
          (user) =>
            matchesAny(appFilter, user.appIds) &&
            matches(statusFilter, user.status),
        );
        return Promise.resolve(items);
      },
    },

    dataSource: {
      describe: () => ({ kind: "mock", detail: options.reason }),
    },
  };
}

/** 빈 배열은 "전체" 다 — 그 경우 `null` 을 돌려 필터를 걸지 않는다 */
function toFilterSet(values: readonly string[]): ReadonlySet<string> | null {
  return values.length === 0 ? null : new Set(values);
}

function matches(filter: ReadonlySet<string> | null, value: string): boolean {
  return filter === null || filter.has(value);
}

function matchesAny(
  filter: ReadonlySet<string> | null,
  values: readonly string[],
): boolean {
  if (filter === null) {
    return true;
  }
  for (const value of values) {
    if (filter.has(value)) {
      return true;
    }
  }
  return false;
}

/** 음수·초과 요청을 잘라낸다. 0 이하면 0 건이다 */
function clampCount(requested: number, available: number): number {
  if (!Number.isFinite(requested) || requested <= 0) {
    return 0;
  }
  return Math.min(Math.floor(requested), available);
}
