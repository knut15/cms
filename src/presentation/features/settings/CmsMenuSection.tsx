import { getCmsMenu, resolveMenuOrder } from "@/application";
import { createDashboardDeps } from "@/composition";
import { Card } from "@/presentation/components/Card";
import { Skeleton } from "@/presentation/components/Skeleton";
import {
  LOCKED_NAV_KEYS,
  NAV_CATALOG,
  NAV_CATALOG_KEYS,
  findNavCatalogItem,
} from "@/presentation/components/nav-catalog";
import { SettingsErrorRegion } from "@/presentation/features/settings/SettingsErrorRegion";
import type { CmsMenuFormItem } from "@/presentation/features/settings/CmsMenuForm";
import { CmsMenuForm } from "@/presentation/features/settings/CmsMenuForm";

const DESCRIPTION =
  "왼쪽 사이드바에 어떤 메뉴를 어떤 순서로 보일지 정합니다. 메뉴 자체는 화면이 있는 만큼 고정입니다.";

export function CmsMenuSkeleton({ className }: { className?: string }) {
  return (
    <Card title="CMS 메뉴" description={DESCRIPTION} className={className}>
      <Skeleton height={40} />
      <Skeleton height={40} />
      <Skeleton height={40} />
    </Card>
  );
}

/**
 * CMS 사이드바 구성 섹션.
 *
 * **카탈로그(코드)와 저장된 구성(데이터)을 여기서 합친다.** 저장된 값에 없는 항목은
 * 표시 상태로 목록 뒤에 붙는다 — 화면을 새로 만들었을 때 옛 구성 때문에
 * 그 화면이 영영 안 보이는 일을 막는다.
 */
export async function CmsMenuSection({ className }: { className?: string }) {
  const items = await loadMenuItems();
  if (items === null) {
    // 이 영역만 치환한다. 다른 설정 카드는 그대로 남는다 (AC-008)
    return (
      <Card title="CMS 메뉴" description={DESCRIPTION} className={className}>
        <SettingsErrorRegion title="메뉴 구성을 불러오지 못했습니다" />
      </Card>
    );
  }

  // key 에 현재 구성을 넣어 **저장할 때마다 폼을 다시 마운트한다.**
  // 폼은 순서·표시를 `useState` 로 들고 있고 그 초기값은 첫 마운트에만 적용되므로,
  // key 가 고정이면 저장 뒤 화면의 체크 상태가 실제 저장값과 어긋난 채 남는다
  const signature = items
    .map((item) => `${item.key}:${item.visible ? "1" : "0"}`)
    .join("|");

  return (
    <Card title="CMS 메뉴" description={DESCRIPTION} className={className}>
      <CmsMenuForm key={signature} items={items} />
    </Card>
  );
}

/** 조회 실패를 `null` 로 바꾼다. 잡는 대상은 이 await 하나로 좁힌다 */
async function loadMenuItems(): Promise<readonly CmsMenuFormItem[] | null> {
  try {
    const dto = await getCmsMenu(createDashboardDeps());
    const visibleKeys = new Set(
      resolveMenuOrder(dto.settings, NAV_CATALOG_KEYS),
    );
    const savedOrder = new Map(
      dto.settings.map((setting) => [setting.key, setting.order]),
    );

    // 저장된 순서대로, 저장되지 않은 항목은 카탈로그 순서로 뒤에 붙인다
    const ordered = [...NAV_CATALOG]
      .map((item, index) => ({
        item,
        order: savedOrder.get(item.id) ?? NAV_CATALOG.length + index,
      }))
      .sort((left, right) => left.order - right.order)
      .map(({ item }) => item);

    return ordered.flatMap((item): CmsMenuFormItem[] => {
      const catalog = findNavCatalogItem(item.id);
      if (catalog === undefined) return [];
      return [
        {
          key: catalog.id,
          label: catalog.label,
          visible: visibleKeys.has(catalog.id),
          locked: LOCKED_NAV_KEYS.includes(catalog.id),
        },
      ];
    });
  } catch {
    return null;
  }
}
