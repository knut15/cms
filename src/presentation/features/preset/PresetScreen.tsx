import type { CSSProperties } from "react";
import { notFound } from "next/navigation";

import { getPresetScreen } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { requireSession } from "@/presentation/features/auth/require-session";
import { AboutForm } from "@/presentation/features/preset/AboutForm";
import { PresetForm } from "@/presentation/features/preset/PresetForm";

const PAGE_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
};

const BODY_STYLE: CSSProperties = { padding: "var(--space-4)" };

/**
 * `/sites/[site]/presets` — 사진 프리셋과 소개 글을 고치는 화면.
 *
 * **이 데이터를 가진 사이트에만 있다.** 없으면 not-found 다 — 메뉴처럼 목록에 두고
 * 비어 있다고 알리는 것보다, 해당 없는 사이트에서는 아예 없는 편이 덜 헷갈린다.
 *
 * 글 목록(`/sites/[site]/[menu]`)과 나란한 화면이지만 다루는 것이 다르다. 저쪽은
 * 사람이 늘리고 줄이는 목록이고 이쪽은 자리가 정해진 레코드와 화면 하나의 문구다.
 */
export async function PresetScreen({ siteSlug }: { siteSlug: string }) {
  await requireSession();

  const dto = await getPresetScreen(createDashboardDeps(), siteSlug);
  if (dto === null) {
    notFound();
  }

  return (
    <div style={PAGE_STYLE}>
      <Card
        title="프리셋"
        description={`${dto.siteName} · 열두 색 가운데 하나를 골라 고칩니다.`}
      >
        <div style={BODY_STYLE}>
          <PresetForm
            siteSlug={dto.siteSlug}
            presets={dto.presets}
            canUploadPhoto={dto.canUploadPhoto}
          />
        </div>
      </Card>

      <Card
        title="소개 글"
        description="사이트의 /about 화면에 나오는 제목과 설명입니다."
      >
        <div style={BODY_STYLE}>
          <AboutForm siteSlug={dto.siteSlug} about={dto.about} />
        </div>
      </Card>
    </div>
  );
}
