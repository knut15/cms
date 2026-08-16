import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

import { formatDayLabel, dayKey } from "@/presentation/components/datetime";
import { ErrorPanel } from "@/presentation/components/ErrorPanel";
import { IconEvent } from "@/presentation/components/icons";
import { RelativeTime } from "@/presentation/components/RelativeTime";
import { Skeleton } from "@/presentation/components/Skeleton";
import type { ActivityItem, CssVarStyle } from "@/presentation/components/types";
import { Reveal } from "@/presentation/motion/Reveal";

/** 상위 6항목까지만 stagger 하고 나머지는 지연 0 이다 */
const STAGGER_LIMIT = 6;
const SKELETON_ROWS = 6;

export interface ActivityFeedProps {
  /** 이벤트. `at` 은 ISO 문자열. 정렬은 호출부 책임이며 받은 순서를 그대로 그린다 */
  items: ActivityItem[];
  /** byDay 면 날짜가 바뀌는 지점에 sticky 날짜 헤더를 넣는다 */
  grouped?: "none" | "byDay";
  /** 표시 상한. 넘치면 하단에 안내를 남긴다 */
  limit?: number;
  /** 앱 이름을 `/apps/[appId]` 링크로 만든다. app-detail 안에서는 false */
  showAppLink?: boolean;
  /** comfortable=항목 높이 최소 56, compact=최소 44 */
  density?: "comfortable" | "compact";
  /**
   * states 표의 loading / error. props 표에는 없지만 `items` 만으로는
   * "아직 안 왔다" 를 표현할 수 없다.
   */
  state?: "default" | "loading" | "error";
  /** state="error" 일 때 피드 전체를 치환할 노드 */
  errorPanel?: ReactNode;
  className?: string;
}

function FeedRow({
  item,
  index,
  showAppLink,
}: {
  item: ActivityItem;
  index: number;
  showAppLink: boolean;
}) {
  const dotStyle: CssVarStyle = { backgroundColor: `var(${item.appColorToken})` };

  return (
    <Reveal
      as="li"
      className="ui-feed__item"
      index={index < STAGGER_LIMIT ? index : 0}
    >
      <div className="ui-feed__main">
        <IconEvent className="ui-feed__icon" />
        <span className="ui-feed__dot" style={dotStyle} aria-hidden="true" />
        {showAppLink ? (
          <Link className="ui-feed__app" href={`/apps/${item.appId}`}>
            {item.appName}
          </Link>
        ) : (
          <span className="ui-feed__app ui-feed__app--plain">{item.appName}</span>
        )}
        <span className="ui-feed__msg">{item.message}</span>
      </div>
      <RelativeTime at={item.at} className="ui-feed__time" />
    </Reveal>
  );
}

/**
 * 이벤트를 시간순으로 나열한다. overview/app-detail 의 요약 목록과 /activity 의
 * 전체 목록이 같은 컴포넌트를 쓴다.
 *
 * 훅이 없으므로 서버 컴포넌트다. 상대 시각만 잎 클라이언트 컴포넌트(`RelativeTime`)로
 * 잘라냈다 — 서버 렌더 시각과 클라이언트 시각이 달라 2단계 렌더가 필요한 부분이다.
 *
 * `role="feed"` 를 쓰지 않는다 — 무한 스크롤·실시간 추가가 없어 feed 패턴의
 * 키보드 계약을 만족시킬 수 없다.
 */
export function ActivityFeed({
  items,
  grouped = "none",
  limit,
  showAppLink = true,
  density = "comfortable",
  state = "default",
  errorPanel,
  className,
}: ActivityFeedProps) {
  if (state === "error") {
    return (
      <>
        {errorPanel ?? (
          <ErrorPanel
            title="활동 내역을 불러오지 못했습니다"
            description="잠시 후 다시 시도해 주세요."
          />
        )}
      </>
    );
  }

  if (state === "loading") {
    // 날짜 헤더는 그리지 않는다 — 어느 날짜인지 모른다
    return (
      <ol className={clsx("ui-feed", className)} data-density={density} aria-busy="true">
        {Array.from({ length: SKELETON_ROWS }, (_, row) => (
          <li key={row} className="ui-feed__item">
            <div className="ui-feed__main">
              <Skeleton width={20} height={20} shape="circle" />
              <Skeleton width="40%" height={16} shape="text" lines={2} />
            </div>
          </li>
        ))}
      </ol>
    );
  }

  const shown = limit !== undefined ? items.slice(0, limit) : items;
  const truncated = limit !== undefined && items.length > limit;
  const note = truncated ? (
    <p className="ui-feed__note">최근 {limit}건만 표시합니다</p>
  ) : null;

  if (grouped === "byDay") {
    const now = new Date();
    const groups: { key: string; label: string; items: ActivityItem[] }[] = [];
    for (const item of shown) {
      const key = dayKey(item.at);
      const last = groups.at(-1);
      if (last !== undefined && last.key === key) {
        last.items.push(item);
      } else {
        groups.push({ key, label: formatDayLabel(item.at, now), items: [item] });
      }
    }

    return (
      <div className={className}>
        {groups.map((group) => (
          <section key={group.key} className="ui-feed__section">
            <h2 className="ui-feed__dayheader">{group.label}</h2>
            <ol className="ui-feed" data-density={density}>
              {group.items.map((item, index) => (
                <FeedRow
                  key={item.id}
                  item={item}
                  index={index}
                  showAppLink={showAppLink}
                />
              ))}
            </ol>
          </section>
        ))}
        {note}
      </div>
    );
  }

  return (
    <div className={className}>
      <ol className="ui-feed" data-density={density}>
        {shown.map((item, index) => (
          <FeedRow key={item.id} item={item} index={index} showAppLink={showAppLink} />
        ))}
      </ol>
      {note}
    </div>
  );
}
