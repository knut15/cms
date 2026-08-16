import { getSettings } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { ManagedApp } from "@/domain/app/app";
import { ActivityFilterBar } from "@/presentation/features/activity/ActivityFilterBar";
import { FILTER_ALL } from "@/presentation/hooks/use-search-param-sync";
import { FILTER_PARAM_APP } from "@/presentation/view-model/search-params";

const ALL_OPTION = { value: FILTER_ALL, label: "전체" };

export function ActivityFilterSkeleton() {
  return (
    <ActivityFilterBar
      filters={[{ key: FILTER_PARAM_APP, label: "앱", options: [ALL_OPTION] }]}
      fieldState={{ [FILTER_PARAM_APP]: "loading" }}
    />
  );
}

/** 앱 필터 옵션을 서버에서 읽는다. 피드와는 다른 Suspense 경계다 */
export async function ActivityFilterSection() {
  const apps = await loadApps();

  if (apps === null) {
    return (
      <ActivityFilterBar
        filters={[{ key: FILTER_PARAM_APP, label: "앱", options: [ALL_OPTION] }]}
        fieldState={{ [FILTER_PARAM_APP]: "error" }}
      />
    );
  }

  return (
    <ActivityFilterBar
      filters={[
        {
          key: FILTER_PARAM_APP,
          label: "앱",
          options: [ALL_OPTION, ...apps.map((app) => ({ value: app.id, label: app.name }))],
        },
      ]}
    />
  );
}

/** 조회 실패를 `null` 로 바꾼다. JSX 를 try/catch 안에서 만들지 않는다 */
async function loadApps(): Promise<readonly ManagedApp[] | null> {
  try {
    return (await getSettings(createDashboardDeps())).apps;
  } catch {
    return null;
  }
}
