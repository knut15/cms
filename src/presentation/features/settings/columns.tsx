import Link from "next/link";
import type { CSSProperties } from "react";

import type { AppStatus, ManagedApp } from "@/domain/app/app";
import { StatusBadge } from "@/presentation/components/StatusBadge";
import type {
  StatusVariant,
  TableColumn,
  TableRow,
} from "@/presentation/components/types";
import { buildAppSeriesTokens } from "@/presentation/features/activity/app-series-token";
import { APP_STATUS_LABEL } from "@/presentation/view-model/labels";

/**
 * `/settings` 등록 앱 표의 **열 정의 단일 지점**
 * (`.curvez/design/screens/settings.md` 의 apps region).
 */

const ROW_ID_KEY = "id";

export const SETTINGS_APP_COLUMNS: TableColumn[] = [
  { key: "appId", header: "앱 ID", align: "left" },
  { key: "name", header: "이름", align: "left" },
  { key: "series", header: "계열 색", align: "left" },
  { key: "status", header: "상태", align: "left" },
  { key: "detail", header: "상세", align: "left" },
];

/** 값은 계약(`AppStatus`)이, 라벨은 `labels.ts` 가 정본이다 (D-002·D-003) */
const APP_STATUS_VARIANT: Readonly<Record<AppStatus, StatusVariant>> = {
  active: "active",
  paused: "paused",
  error: "error",
};

const MONO_STYLE: CSSProperties = {
  fontFamily: "var(--font-family-mono)",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const SERIES_CELL_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--space-2)",
};

/** 색 점은 12px · radius pill. **색만으로 정보를 전달하지 않으므로** 토큰 이름을 함께 쓴다 */
function seriesDotStyle(token: string): CSSProperties {
  return {
    width: 12,
    height: 12,
    borderRadius: "var(--radius-pill)",
    backgroundColor: `var(${token})`,
    flex: "0 0 auto",
  };
}

export function settingsAppRowKey(row: TableRow): string {
  const value = row[ROW_ID_KEY];
  return typeof value === "string" ? value : "";
}

export function toSettingsAppRows(apps: readonly ManagedApp[]): TableRow[] {
  const seriesToken = buildAppSeriesTokens(apps);

  return apps.map((app) => {
    const token = seriesToken.get(app.id) ?? "--chart-series-1";
    return {
      [ROW_ID_KEY]: app.id,
      appId: <span style={MONO_STYLE}>{app.id}</span>,
      name: app.name,
      series: (
        <span style={SERIES_CELL_STYLE}>
          <span style={seriesDotStyle(token)} aria-hidden="true" />
          <span style={MONO_STYLE}>{token}</span>
        </span>
      ),
      status: (
        <StatusBadge
          variant={APP_STATUS_VARIANT[app.status]}
          label={APP_STATUS_LABEL[app.status]}
          size="sm"
          srPrefix
        />
      ),
      detail: (
        <Link className="ui-link" href={`/apps/${app.id}`}>
          {`${app.name} 상세`}
        </Link>
      ),
    };
  });
}
