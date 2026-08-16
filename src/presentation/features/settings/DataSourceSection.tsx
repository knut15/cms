import type { CSSProperties } from "react";

import type { DataSourceDto } from "@/application";
import { getSettings } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { Skeleton } from "@/presentation/components/Skeleton";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import { SettingsErrorRegion } from "@/presentation/features/settings/SettingsErrorRegion";

const BODY_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
  alignItems: "flex-start",
};

const DETAIL_STYLE: CSSProperties = {
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
};

/** 로딩 fallback. `Skeleton` 의 delay 200ms 안에 데이터가 오면 아무것도 그리지 않는다 (AC-007) */
export function DataSourceSkeleton({ className }: { className?: string }) {
  return (
    <Card title="데이터 원본" className={className}>
      <div style={BODY_STYLE}>
        <Skeleton width={160} height={24} />
        <Skeleton width="100%" height={16} shape="text" lines={2} />
      </div>
    </Card>
  );
}

/**
 * AC-012 — 데이터 원본이 목 데이터인지 Supabase 인지 **화면이 명시한다.**
 *
 * **키 값을 표시하지 않는다.** DTO 에 애초에 값이 없다 — `kind` 와 사람이 읽는 `detail`
 * 문장만 온다(`getSettings` → `DataSourceDto`). `detail` 은 어느 환경 변수가 비었는지까지 담는다.
 */
export async function DataSourceSection({ className }: { className?: string }) {
  const dataSource = await loadDataSource();

  if (dataSource === null) {
    return (
      <Card title="데이터 원본" className={className}>
        <SettingsErrorRegion title="데이터 원본 정보를 불러오지 못했습니다" />
      </Card>
    );
  }

  return <DataSourceCard dataSource={dataSource} className={className} />;
}

/** 조회 실패를 `null` 로 바꾼다. JSX 를 try/catch 안에서 만들지 않는다 */
async function loadDataSource(): Promise<DataSourceDto | null> {
  try {
    return (await getSettings(createDashboardDeps())).dataSource;
  } catch {
    return null;
  }
}

function DataSourceCard({
  dataSource,
  className,
}: {
  dataSource: DataSourceDto;
  className?: string;
}) {
  const isMock = dataSource.kind === "mock";

  return (
    <Card title="데이터 원본" className={className}>
      <div style={BODY_STYLE}>
        {isMock ? (
          <StatusBadge variant="warning" label="목 데이터 사용 중" />
        ) : (
          <StatusBadge variant="active" label="Supabase 연결됨" />
        )}
        <p style={DETAIL_STYLE}>{dataSource.detail}</p>
      </div>
    </Card>
  );
}
