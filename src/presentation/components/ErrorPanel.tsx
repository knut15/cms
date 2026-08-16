"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { IconAlertCircle } from "@/presentation/components/icons";

const RETRY_FAILED_DESCRIPTION = "다시 시도했지만 실패했습니다. 잠시 후 다시 시도해 주세요.";

export interface ErrorPanelProps {
  /** region=영역 치환, inline=기존 내용 위 한 줄 경고, notFound=404 전체 화면 */
  variant?: "region" | "inline" | "notFound";
  /** 사용자가 읽을 문구 원문. 기술 용어를 쓰지 않는다 */
  title: string;
  /** 보조 설명. 스택 트레이스·에러 코드 원문을 넣지 않는다 */
  description?: string;
  /** 재시도. 있으면 "다시 시도" 버튼 1개를 렌더한다 */
  onRetry?: () => void;
  /** true 면 버튼 라벨 유지 + 스피너, 클릭 무시, 버튼 폭 고정 */
  retrying?: boolean;
  /** 대안 경로. notFound 는 "개요로 이동" 을 갖는다 */
  secondaryAction?: { label: string; href: string };
  /** 서버 에러 식별자. 문의용으로만 작게 표시한다 */
  digest?: string;
  className?: string;
}

/**
 * 조회 실패를 그 영역 안에서만 알리고 재시도 수단을 준다 (AC-008). **화면 전체를 지우지 않는다.**
 *
 * `"use client"` 인 이유: `onRetry` 가 함수 prop 이다.
 *
 * state:error(재시도도 실패) — `retrying` 이 true → false 로 돌아왔는데 패널이 아직
 * 살아 있다면 재시도가 실패한 것이다(성공했다면 부모가 이 노드를 치환했을 것이다).
 * 그때 description 만 교체하고 재시도 버튼은 그대로 둔다. 실패 횟수는 세지 않는다.
 *
 * 포커스를 자동으로 옮기지 않는다 — 사용자 조작을 가로챈다. 대신 `role="alert"` 로 읽힌다.
 * notFound 는 라우트 전환이라 이미 문맥이 바뀌므로 `role="alert"` 를 쓰지 않는다.
 */
export function ErrorPanel({
  variant = "region",
  title,
  description,
  onRetry,
  retrying = false,
  secondaryAction,
  digest,
  className,
}: ErrorPanelProps) {
  const wasRetrying = useRef(false);
  const [retryFailed, setRetryFailed] = useState(false);

  useEffect(() => {
    if (wasRetrying.current && !retrying) setRetryFailed(true);
    wasRetrying.current = retrying;
  }, [retrying]);

  const shownDescription = retryFailed ? RETRY_FAILED_DESCRIPTION : description;
  const iconSize = variant === "inline" ? 16 : variant === "notFound" ? 40 : 24;

  const retryButton =
    variant !== "notFound" && onRetry !== undefined ? (
      <button
        type="button"
        className={variant === "inline" ? "ui-button--text" : "ui-button"}
        aria-label={`${title} 다시 시도`}
        aria-disabled={retrying ? "true" : undefined}
        onClick={retrying ? undefined : onRetry}
      >
        다시 시도
        {retrying ? <span className="ui-spinner" aria-hidden="true" /> : null}
      </button>
    ) : null;

  return (
    <div
      className={clsx("ui-error", className)}
      data-variant={variant}
      role={variant === "notFound" ? undefined : "alert"}
    >
      <IconAlertCircle className="ui-error__icon" width={iconSize} height={iconSize} />

      <div>
        <p className="ui-error__title">{title}</p>
        {shownDescription !== undefined ? (
          <p className="ui-error__desc">{shownDescription}</p>
        ) : null}
        {digest !== undefined ? <p className="ui-error__digest">{digest}</p> : null}
      </div>

      {variant === "inline" ? <span className="ui-error__inline-spacer" /> : null}

      {retryButton !== null || secondaryAction !== undefined ? (
        <div className="ui-error__actions">
          {retryButton}
          {secondaryAction !== undefined ? (
            <Link className="ui-button" href={secondaryAction.href}>
              {secondaryAction.label}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
