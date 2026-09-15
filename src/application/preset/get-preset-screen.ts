import { requireAdmin } from "@/application/auth/session";
import type { PresetScreenDto } from "@/application/preset/dto";
import type { DashboardDeps } from "@/application/ports";

/**
 * `/sites/[site]/presets` 화면의 데이터를 만든다.
 *
 * 사이트가 없거나 **그 사이트에 프리셋 데이터가 없으면 `null`** 이다. 주소를 잘못 친 것과
 * 프리셋을 쓰지 않는 사이트를 구별하지 않는다 — 둘 다 화면이 없는 것이 맞고,
 * 그 판정은 라우트가 not-found 로 옮긴다.
 */
export async function getPresetScreen(
  deps: DashboardDeps,
  siteSlug: string,
): Promise<PresetScreenDto | null> {
  await requireAdmin(deps);

  const repository = deps.presets;
  if (repository === null) return null;

  const site = await deps.sites.findSiteBySlug(siteSlug);
  if (site === null) return null;

  const presets = await repository.listPresets(site.id);
  if (presets.length === 0) return null;

  return {
    siteSlug: site.slug,
    siteName: site.name,
    presets,
    about: await repository.readAbout(site.id),
    canUploadPhoto: deps.thumbnails !== null,
  };
}
