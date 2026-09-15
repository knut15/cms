import {
  IconActivity,
  IconContent,
  IconOverview,
  IconSettings,
  IconSites,
  IconUsers,
} from "@/presentation/components/icons";
import type { NavItem } from "@/presentation/components/types";

/**
 * 사이드바에 **존재할 수 있는** 항목 전부.
 *
 * 경로·라벨·아이콘은 라우트의 성질이라 코드가 정의한다. 사용자가 설정 화면에서
 * 고르는 것은 **그중 무엇을 어떤 순서로 볼지**이고, 그 선택만 저장소에 남는다
 * (`@/domain/cms-menu/menu-setting` 의 주석 참조).
 *
 * 항목을 새로 만들 때 여기에 한 줄을 더하면 설정 화면에도 자동으로 나타난다.
 */
export type NavCatalogItem = Omit<NavItem, "children">;

export const NAV_CATALOG: readonly NavCatalogItem[] = [
  { id: "overview", label: "개요", href: "/", icon: <IconOverview /> },
  { id: "content", label: "콘텐츠", href: "/content", icon: <IconContent /> },
  { id: "sites", label: "사이트", href: "/sites", icon: <IconSites /> },
  { id: "users", label: "사용자", href: "/users", icon: <IconUsers /> },
  { id: "activity", label: "활동", href: "/activity", icon: <IconActivity /> },
  { id: "settings", label: "설정", href: "/settings", icon: <IconSettings /> },
];

export const NAV_CATALOG_KEYS: readonly string[] = NAV_CATALOG.map(
  (item) => item.id,
);

/**
 * 숨길 수 없는 항목.
 *
 * **설정 화면 자신을 숨기면 되돌릴 방법이 사라진다.** 주소를 직접 쳐서 들어올 수는
 * 있지만, 그 주소를 아는 사람만 CMS 를 복구할 수 있는 상태는 잠금장치가 아니라 사고다.
 */
export const LOCKED_NAV_KEYS: readonly string[] = ["settings"];

/** 카탈로그에서 키로 항목을 찾는다. 없는 키는 조용히 버린다 */
export function findNavCatalogItem(key: string): NavCatalogItem | undefined {
  return NAV_CATALOG.find((item) => item.id === key);
}
