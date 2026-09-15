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
import type { AppId } from "@/domain/shared";
import { addDays } from "@/domain/shared";
import type { ManagedUser } from "@/domain/user/user";
import type { MappedRows } from "@/infrastructure/mapper";
import {
  mapActivityRow,
  mapAppRow,
  mapContentRow,
  mapMetricRow,
  mapRows,
  mapUserAppRow,
  mapUserRow,
  toMetricSeries,
} from "@/infrastructure/mapper";
import type { ServerSupabaseClient } from "@/infrastructure/supabase/client";
import { createSupabaseAdminRepository } from "@/infrastructure/supabase/admin-repository";
import { createSupabaseCmsMenuRepository } from "@/infrastructure/supabase/cms-menu-repository";
import { createSupabaseSiteRepository } from "@/infrastructure/supabase/site-repository";
import {
  createServerSupabaseClient,
  describeProjectHost,
} from "@/infrastructure/supabase/client";

/**
 * `supabase/migrations/0001_dashboard_schema.sql` 의 테이블에 대고 조회하는 포트 구현.
 *
 * **응답은 외부 입력이다.** `as` 로 통과시키지 않고 `unknown` 으로 받아 `mapper/` 의
 * 타입 가드로 좁힌다. 형태가 어긋난 행은 버리고 버린 개수를 경고로 남긴다 —
 * 조용히 삼키면 화면이 비었을 때 스키마 문제인지 데이터가 없는 것인지 구분할 수 없다.
 *
 * **필터 규약: 빈 배열은 "전체" 다.** 빈 배열을 `.in()` 에 그대로 넘기면 0건이 나온다.
 *
 * ⚠️ 이 코드는 **실제 Supabase 인스턴스에 대고 검증한 적이 없다.** 프로젝트가 아직 없다.
 * 타입체크와 린트만 통과한 상태다.
 */

const TABLE = {
  apps: "apps",
  metrics: "app_metrics",
  events: "activity_events",
  content: "content_items",
  users: "managed_users",
  userApps: "managed_user_apps",
} as const;

const COLUMNS = {
  apps: "id,name,slug,status,description,registered_at",
  metrics: "app_id,key,unit,day,value",
  events: "id,app_id,level,kind,message,actor,occurred_at",
  content: "id,app_id,title,type,status,author,updated_at",
  users: "id,display_name,email,status,joined_at,last_seen_at",
  userApps: "user_id,app_id",
} as const;

/** `Clock` 과 구조적으로 같다. application 타입을 import 하지 않으려고 함수 타입으로 받는다 */
type NowFn = () => Date;

/** supabase 구현이 내놓는 포트 묶음. 시계는 컴포지션 루트가 따로 넣는다 */
export interface SupabaseAdapters {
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

export interface SupabaseAdapterOptions {
  readonly url: string;
  /** secret 키 (옛 이름 service_role) */
  readonly secretKey: string;
  readonly now: NowFn;
}

export function createSupabaseAdapters(
  options: SupabaseAdapterOptions,
): SupabaseAdapters {
  const client = createServerSupabaseClient(options.url, options.secretKey);

  return {
    apps: createAppRepository(client),
    metrics: createMetricRepository(client, options.now),
    activity: createActivityRepository(client),
    content: createContentRepository(client),
    sites: createSupabaseSiteRepository(client, options.now),
    cmsMenu: createSupabaseCmsMenuRepository(client),
    admins: createSupabaseAdminRepository(client, options.now),
    users: createUserRepository(client),
    dataSource: {
      // 키를 넣지 않는다. 호스트만 남긴다
      describe: () => ({
        kind: "supabase",
        detail: describeProjectHost(options.url),
      }),
    },
  };
}

/* -------------------------------------------------------------------- 앱 */

function createAppRepository(client: ServerSupabaseClient): AppRepository {
  return {
    async listApps(): Promise<readonly ManagedApp[]> {
      const { data, error } = await client
        .from(TABLE.apps)
        .select(COLUMNS.apps)
        .order("registered_at", { ascending: true });

      failOnError(TABLE.apps, error);
      return collect(TABLE.apps, mapRows(data, mapAppRow));
    },

    async findApp(id: AppId): Promise<ManagedApp | null> {
      const { data, error } = await client
        .from(TABLE.apps)
        .select(COLUMNS.apps)
        .eq("id", id)
        .limit(1);

      failOnError(TABLE.apps, error);
      const apps = collect(TABLE.apps, mapRows(data, mapAppRow));
      // 없으면 null 이다. 예외를 던지지 않는다 — 404 판정은 라우트가 한다 (AC-003)
      return apps.length === 0 ? null : apps[0];
    },
  };
}

/* ------------------------------------------------------------------ 지표 */

function createMetricRepository(
  client: ServerSupabaseClient,
  now: NowFn,
): MetricRepository {
  return {
    async listSeries(query): Promise<readonly MetricSeries[]> {
      const days = Math.max(1, Math.floor(query.days));
      const today = now().toISOString().slice(0, 10);
      const from = addDays(today, -(days - 1));

      let request = client
        .from(TABLE.metrics)
        .select(COLUMNS.metrics)
        .gte("day", from)
        .lte("day", today);

      if (query.appIds.length > 0) {
        request = request.in("app_id", [...query.appIds]);
      }
      if (query.keys.length > 0) {
        request = request.in("key", [...query.keys]);
      }

      const { data, error } = await request.order("day", { ascending: true });
      failOnError(TABLE.metrics, error);

      const rows = collect(TABLE.metrics, mapRows(data, mapMetricRow));
      return toMetricSeries(rows);
    },
  };
}

/* ------------------------------------------------------------- 활동 이벤트 */

function createActivityRepository(
  client: ServerSupabaseClient,
): ActivityRepository {
  return {
    async listEvents(query): Promise<readonly ActivityEvent[]> {
      if (query.limit <= 0) {
        return [];
      }

      let request = client.from(TABLE.events).select(COLUMNS.events);
      if (query.appIds.length > 0) {
        request = request.in("app_id", [...query.appIds]);
      }

      const { data, error } = await request
        .order("occurred_at", { ascending: false })
        .limit(Math.floor(query.limit));

      failOnError(TABLE.events, error);
      return collect(TABLE.events, mapRows(data, mapActivityRow));
    },
  };
}

/* ------------------------------------------------------------------ 콘텐츠 */

function createContentRepository(
  client: ServerSupabaseClient,
): ContentRepository {
  return {
    async listContent(query): Promise<readonly ContentItem[]> {
      let request = client.from(TABLE.content).select(COLUMNS.content);
      if (query.appIds.length > 0) {
        request = request.in("app_id", [...query.appIds]);
      }
      if (query.statuses.length > 0) {
        request = request.in("status", [...query.statuses]);
      }

      const { data, error } = await request.order("updated_at", {
        ascending: false,
      });

      failOnError(TABLE.content, error);
      return collect(TABLE.content, mapRows(data, mapContentRow));
    },
  };
}

/* ------------------------------------------------------------------ 사용자 */

function createUserRepository(client: ServerSupabaseClient): UserRepository {
  return {
    async listUsers(query): Promise<readonly ManagedUser[]> {
      // 소속 앱은 조인 테이블에 있다. 전부 읽어 사용자별로 묶는다 —
      // 앱 필터가 걸려도 **그 사용자가 속한 앱 전부**를 화면에 보여줘야 하므로
      // 필터를 조인 질의에 밀어넣지 않는다.
      const { data: linkData, error: linkError } = await client
        .from(TABLE.userApps)
        .select(COLUMNS.userApps);

      failOnError(TABLE.userApps, linkError);
      const links = collect(TABLE.userApps, mapRows(linkData, mapUserAppRow));

      const appIdsByUser = new Map<string, AppId[]>();
      for (const link of links) {
        const found = appIdsByUser.get(link.userId);
        if (found === undefined) {
          appIdsByUser.set(link.userId, [link.appId]);
          continue;
        }
        found.push(link.appId);
      }

      let request = client.from(TABLE.users).select(COLUMNS.users);
      if (query.statuses.length > 0) {
        request = request.in("status", [...query.statuses]);
      }
      if (query.appIds.length > 0) {
        request = request.in("id", matchingUserIds(appIdsByUser, query.appIds));
      }

      const { data, error } = await request.order("joined_at", {
        ascending: false,
      });

      failOnError(TABLE.users, error);
      return collect(
        TABLE.users,
        mapRows(data, (row) => mapUserRow(row, appIdsByUser)),
      );
    },
  };
}

/** 요청한 앱 중 하나라도 속한 사용자의 id */
function matchingUserIds(
  appIdsByUser: ReadonlyMap<string, readonly AppId[]>,
  appIds: readonly AppId[],
): readonly string[] {
  const wanted = new Set(appIds);
  const matched: string[] = [];
  for (const [userId, owned] of appIdsByUser) {
    for (const appId of owned) {
      if (wanted.has(appId)) {
        matched.push(userId);
        break;
      }
    }
  }
  return matched;
}

/* -------------------------------------------------------------------- 공용 */

/**
 * 조회 실패는 던진다.
 *
 * 빈 배열로 삼키면 화면이 "아직 없음" 을 보여주고 관리자는 장애를 눈치채지 못한다.
 * 던지면 라우트의 에러 경계가 받아 해당 영역만 에러 패널로 바꾼다 (AC-008).
 */
function failOnError(table: string, error: { message: string } | null): void {
  if (error !== null) {
    throw new Error(`Supabase 조회 실패 (${table}): ${error.message}`);
  }
}

/** 매핑 결과에서 항목만 꺼내고, 버린 행이 있으면 개수를 남긴다 */
function collect<T>(table: string, mapped: MappedRows<T>): readonly T[] {
  if (mapped.dropped > 0) {
    console.warn(
      `[infrastructure/supabase] ${table}: 형태가 맞지 않아 버린 행 ${mapped.dropped}건 (통과 ${mapped.items.length}건)`,
    );
  }
  return mapped.items;
}
