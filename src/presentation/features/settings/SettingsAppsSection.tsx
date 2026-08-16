import type { ManagedApp } from "@/domain/app/app";
import { getSettings } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { DataTable } from "@/presentation/components/DataTable";
import { EmptyState } from "@/presentation/components/EmptyState";
import {
  SETTINGS_APP_COLUMNS,
  settingsAppRowKey,
  toSettingsAppRows,
} from "@/presentation/features/settings/columns";
import { SettingsErrorRegion } from "@/presentation/features/settings/SettingsErrorRegion";

/** apps 표 본문만 Skeleton 으로 치환한다 (settings.md state:loading) */
export function SettingsAppsSkeleton({ className }: { className?: string }) {
  return (
    <Card title="등록된 앱" padding={0} className={className}>
      <DataTable
        columns={SETTINGS_APP_COLUMNS}
        rows={[]}
        rowKey={settingsAppRowKey}
        caption="등록된 앱 목록"
        state="loading"
      />
    </Card>
  );
}

/**
 * 등록된 앱 목록. 앱은 데이터에서 오므로 N개를 처리한다.
 * 조회 실패는 이 영역만 `ErrorPanel` 로 치환하고 data-source·theme·schema 는 남긴다 (AC-008).
 */
export async function SettingsAppsSection({ className }: { className?: string }) {
  const apps = await loadApps();

  if (apps === null) {
    return (
      <Card title="등록된 앱" className={className}>
        <SettingsErrorRegion title="앱 목록을 불러오지 못했습니다" />
      </Card>
    );
  }

  return <SettingsAppsCard apps={apps} className={className} />;
}

/** 조회 실패를 `null` 로 바꾼다. JSX 를 try/catch 안에서 만들지 않는다 */
async function loadApps(): Promise<readonly ManagedApp[] | null> {
  try {
    return (await getSettings(createDashboardDeps())).apps;
  } catch {
    return null;
  }
}

function SettingsAppsCard({
  apps,
  className,
}: {
  apps: readonly ManagedApp[];
  className?: string;
}) {
  return (
    <Card title="등록된 앱" padding={0} className={className}>
      <DataTable
        columns={SETTINGS_APP_COLUMNS}
        rows={toSettingsAppRows(apps)}
        rowKey={settingsAppRowKey}
        caption="등록된 앱 목록"
        emptyState={
          // 이 화면에는 필터가 없으므로 no-result 변형을 쓰지 않는다 (settings.md state:empty)
          <EmptyState
            variant="no-data"
            title="등록된 앱이 없습니다"
            description="앱 등록은 이번 범위에 포함되지 않습니다. 데이터 원본에 앱이 추가되면 여기에 표시됩니다."
            size="sm"
          />
        }
      />
    </Card>
  );
}
