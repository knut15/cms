import { getSettings } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { ManagedApp } from "@/domain/app/app";
import { USER_STATUSES } from "@/domain/user/user";
import type { FilterDefinition } from "@/presentation/components/types";
import { UserFilterBar } from "@/presentation/features/users/UserFilterBar";
import { FILTER_ALL } from "@/presentation/hooks/use-search-param-sync";
import { USER_STATUS_LABEL } from "@/presentation/view-model/labels";
import {
  FILTER_PARAM_APP,
  FILTER_PARAM_STATUS,
} from "@/presentation/view-model/search-params";

const ALL_OPTION = { value: FILTER_ALL, label: "전체" };

/** 상태 옵션은 데이터가 아니라 계약이 고정한다 (D-002) */
const STATUS_FILTER: FilterDefinition = {
  key: FILTER_PARAM_STATUS,
  label: "상태",
  options: [
    ALL_OPTION,
    ...USER_STATUSES.map((status) => ({
      value: status,
      label: USER_STATUS_LABEL[status],
    })),
  ],
};

export function UserFilterSkeleton() {
  return (
    <UserFilterBar
      filters={[{ key: FILTER_PARAM_APP, label: "앱", options: [ALL_OPTION] }, STATUS_FILTER]}
      fieldState={{ [FILTER_PARAM_APP]: "loading" }}
    />
  );
}

/**
 * 필터 옵션을 서버에서 읽어 필터 바에 넘긴다.
 * 표와 다른 Suspense 경계라 필터가 바뀌어도 이 영역은 fallback 으로 돌아가지 않는다.
 */
export async function UserFilterSection() {
  const apps = await loadApps();

  if (apps === null) {
    return (
      <UserFilterBar
        filters={[{ key: FILTER_PARAM_APP, label: "앱", options: [ALL_OPTION] }, STATUS_FILTER]}
        fieldState={{ [FILTER_PARAM_APP]: "error" }}
      />
    );
  }

  return (
    <UserFilterBar
      filters={[
        {
          key: FILTER_PARAM_APP,
          label: "앱",
          options: [ALL_OPTION, ...apps.map((app) => ({ value: app.id, label: app.name }))],
        },
        STATUS_FILTER,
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
