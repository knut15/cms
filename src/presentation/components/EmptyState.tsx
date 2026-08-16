"use client";

import clsx from "clsx";
import Link from "next/link";

import { IconEmptyBox, IconSearchOff } from "@/presentation/components/icons";
import type { EmptyStateAction } from "@/presentation/components/types";

export interface EmptyStateProps {
  /** no-data=아직 데이터가 없다, no-result=필터를 걸었더니 0건이다 (AC-006) */
  variant: "no-data" | "no-result";
  /** 제목 문구 원문 */
  title: string;
  /** 보조 문구 1~2줄 */
  description?: string;
  /** 다음 행동. no-result 는 "필터 초기화" 를 거의 항상 갖는다 */
  action?: EmptyStateAction;
  /** sm=표 셀 안, md=화면 전체 */
  size?: "sm" | "md";
  className?: string;
}

/**
 * 결과가 0건일 때의 화면. **"아직 없음" 과 "필터 결과 없음" 을 구분한다** (AC-006).
 *
 * **variant 판정을 이 컴포넌트에 넣지 않는다.** 화면마다 "필터가 걸렸다" 의 정의가 다르므로
 * 호출 화면이 필터 값으로 판정해 넘긴다.
 *
 * `"use client"` 인 이유: `action.onClick` 이 함수 prop 이라 서버 경계를 넘지 못한다.
 *
 * 로딩·에러 상태를 갖지 않는다. 빈 상태와 로딩은 상호 배타이고(부모가 Skeleton 을 보여준다),
 * 조회 실패는 ErrorPanel 이 맡는다.
 */
export function EmptyState({
  variant,
  title,
  description,
  action,
  size = "md",
  className,
}: EmptyStateProps) {
  const Icon = variant === "no-result" ? IconSearchOff : IconEmptyBox;

  return (
    <div className={clsx("ui-empty", className)} data-size={size} data-variant={variant}>
      <Icon className="ui-empty__icon" />
      <p className="ui-empty__title">{title}</p>
      {description !== undefined ? <p className="ui-empty__desc">{description}</p> : null}
      {action !== undefined ? (
        action.href !== undefined ? (
          <Link className="ui-button ui-empty__cta" href={action.href}>
            {action.label}
          </Link>
        ) : (
          <button
            type="button"
            className="ui-button ui-empty__cta"
            onClick={action.onClick}
          >
            {action.label}
          </button>
        )
      ) : null}
    </div>
  );
}
