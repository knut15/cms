import { getSettings } from "@/application";
import { createDashboardDeps } from "@/composition";
import type { ManagedApp } from "@/domain/app/app";
import { CONTENT_STATUSES } from "@/domain/content/content-item";
import type { FilterDefinition } from "@/presentation/components/types";
import { ContentFilterBar } from "@/presentation/features/content/ContentFilterBar";
import { FILTER_ALL } from "@/presentation/hooks/use-search-param-sync";
import { CONTENT_STATUS_LABEL } from "@/presentation/view-model/labels";
import {
  FILTER_PARAM_APP,
  FILTER_PARAM_STATUS,
} from "@/presentation/view-model/search-params";

const ALL_OPTION = { value: FILTER_ALL, label: "전체" };

/** 상태 옵션은 데이터와 무관하게 계약이 고정한다 (D-002) */
const STATUS_FILTER: FilterDefinition = {
  key: FILTER_PARAM_STATUS,
  label: "상태",
  options: [
    ALL_OPTION,
    ...CONTENT_STATUSES.map((status) => ({
      value: status,
      label: CONTENT_STATUS_LABEL[status],
    })),
  ],
};

/** 로딩 fallback. 필터 바 골격을 그대로 두고 select 자리만 스켈레톤이 된다 */
export function ContentFilterSkeleton() {
  return (
    <ContentFilterBar
      filters={[{ key: FILTER_PARAM_APP, label: "앱", options: [ALL_OPTION] }, STATUS_FILTER]}
      fieldState={{ [FILTER_PARAM_APP]: "loading" }}
    />
  );
}

/**
 * 필터 옵션을 서버에서 읽어 필터 바에 넘긴다.
 *
 * 앱 목록만 필요하지만 `@/application` 이 노출한 유스케이스 중 앱 목록을 단독으로 주는 것이
 * `getSettings` 뿐이라 그것을 쓴다(핸드오프 `blocked_on` 참고).
 * 표와 **다른 Suspense 경계**에 두어, 필터가 바뀌어도 이 영역은 fallback 으로 돌아가지 않는다.
 */
export async function ContentFilterSection() {
  const apps = await loadApps();

  // 옵션 조회가 실패해도 화면 전체를 죽이지 않는다 (AC-008).
  // FilterBar 자체의 fieldState=error 로 그 필드만 비활성화한다
  if (apps === null) {
    return (
      <ContentFilterBar
        filters={[{ key: FILTER_PARAM_APP, label: "앱", options: [ALL_OPTION] }, STATUS_FILTER]}
        fieldState={{ [FILTER_PARAM_APP]: "error" }}
      />
    );
  }

  return (
    <ContentFilterBar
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
