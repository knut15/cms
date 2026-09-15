import type { CSSProperties } from "react";

import type { ContentSourceInfo } from "@/application";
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
  overflowWrap: "anywhere",
};

const TITLE = "콘텐츠 저장";
const DESCRIPTION = "여기서 쓴 글이 실제로 어디에 저장되는지입니다.";

export function ContentSourceSkeleton({ className }: { className?: string }) {
  return (
    <Card title={TITLE} description={DESCRIPTION} className={className}>
      <div style={BODY_STYLE}>
        <Skeleton width={160} height={24} />
        <Skeleton width="100%" height={16} shape="text" lines={2} />
      </div>
    </Card>
  );
}

/** 모드별 배지와 한 줄 설명. **토큰은 어디에도 나오지 않는다** */
const LABEL: Record<
  ContentSourceInfo["kind"],
  { badge: "active" | "warning" | "error"; text: string; note: string }
> = {
  github: {
    badge: "active",
    text: "GitHub 저장소",
    note: "저장하면 그 자리에서 커밋됩니다. 사이트가 배포되면 잠시 뒤 공개 주소에 반영됩니다.",
  },
  files: {
    badge: "warning",
    text: "로컬 파일",
    note: "이 컴퓨터의 폴더에 씁니다. 커밋과 배포는 직접 해야 하고, 배포된 CMS 에서는 동작하지 않습니다.",
  },
  none: {
    badge: "error",
    text: "저장되지 않음",
    note: "글이 메모리에만 남고 서버를 다시 켜면 사라집니다.",
  },
};

/**
 * 글이 어디로 가는지 보여 준다.
 *
 * 이 카드가 없으면 배포된 CMS 에서 글을 쓴 사람이 **그 글이 어디로 갔는지 알 수 없다.**
 * 데이터 원본(지표·사용자)과 저장 위치는 서로 다른 설정이라 카드도 나눠 둔다.
 */
export async function ContentSourceSection({
  className,
}: {
  className?: string;
}) {
  const source = await loadContentSource();
  if (source === null) {
    return (
      <Card title={TITLE} description={DESCRIPTION} className={className}>
        <SettingsErrorRegion title="저장 위치를 불러오지 못했습니다" />
      </Card>
    );
  }

  const label = LABEL[source.kind];

  return (
    <Card title={TITLE} description={DESCRIPTION} className={className}>
      <div style={BODY_STYLE}>
        <StatusBadge variant={label.badge} label={label.text} />
        <p style={DETAIL_STYLE}>{source.detail}</p>
        <p style={DETAIL_STYLE}>{label.note}</p>
      </div>
    </Card>
  );
}

/** 조회 실패를 `null` 로 바꾼다. 잡는 대상은 이 await 하나로 좁힌다 */
async function loadContentSource(): Promise<ContentSourceInfo | null> {
  try {
    const dto = await getSettings(createDashboardDeps());
    return dto.contentSource;
  } catch {
    return null;
  }
}
