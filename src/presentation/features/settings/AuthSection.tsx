import type { CSSProperties } from "react";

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
  margin: 0,
  fontSize: "var(--font-size-body-sm)",
  color: "var(--color-text-secondary)",
  lineHeight: 1.6,
};

export function AuthSkeleton({ className }: { className?: string }) {
  return (
    <Card title="인증" className={className}>
      <div style={BODY_STYLE}>
        <Skeleton width={140} height={24} />
        <Skeleton width="100%" height={16} shape="text" lines={2} />
      </div>
    </Card>
  );
}

/**
 * 인증이 실제로 걸려 있는지 화면이 명시한다.
 *
 * **관리자 주소를 나열하지 않는다.** 등록된 수만 보여준다 — 목록을 뿌리면
 * 그 화면 자체가 표적 목록이 되고, 관리자가 아닌 사람이 이 화면을 보게 되는
 * 상황(설정 실수)에서 피해가 커진다.
 */
export async function AuthSection({ className }: { className?: string }) {
  let settings;
  try {
    settings = await getSettings(createDashboardDeps());
  } catch {
    return (
      <Card title="인증" className={className}>
        <SettingsErrorRegion title="인증 상태를 불러오지 못했습니다" />
      </Card>
    );
  }

  const { auth } = settings;
  const enabled = auth.mode === "supabase";

  return (
    <Card title="인증" className={className}>
      <div style={BODY_STYLE}>
        <StatusBadge
          variant={enabled ? "success" : "error"}
          label={enabled ? "매직 링크 로그인 사용 중" : "인증 꺼짐"}
        />
        <p style={DETAIL_STYLE}>{auth.detail}</p>
        <p style={DETAIL_STYLE}>
          등록된 관리자 <strong>{auth.allowlistCount}명</strong>
          {auth.allowlistCount === 0
            ? " — 비어 있으면 아무도 로그인할 수 없습니다."
            : null}
        </p>
      </div>
    </Card>
  );
}
