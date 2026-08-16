import clsx from "clsx";
import type { ElementType, ReactNode } from "react";

export interface CardProps {
  /** 카드 제목. 없으면 헤더 영역 자체를 렌더하지 않는다 */
  title?: string;
  /** 제목 아래 보조 설명 1줄 */
  description?: string;
  /** 헤더 우측 슬롯. 링크·토글·필터가 들어간다 */
  action?: ReactNode;
  /** 하단 슬롯. "표로 보기" 토글·주석이 들어간다 */
  footer?: ReactNode;
  /** 본문 패딩. `0` 은 표·피드처럼 자체 패딩을 갖는 자식용 */
  padding?: 0 | 4 | 6;
  /** 카드 본문 */
  children: ReactNode;
  /** 제목의 시맨틱 레벨. 화면당 h1 은 TopBar 가 갖는다 */
  headingLevel?: 2 | 3;
  /**
   * `title` 이 없을 때의 접근 가능한 이름.
   * 스펙 a11y:label — title 도 ariaLabel 도 없으면 `<section>` 에 이름을 붙이지 않는다.
   */
  ariaLabel?: string;
  className?: string;
}

/**
 * 콘텐츠 컨테이너. 차트 카드·표 카드·설정 카드가 모두 이것을 감싼다.
 *
 * 훅도 이벤트 핸들러도 쓰지 않으므로 `"use client"` 를 붙이지 않는다.
 * (클라이언트 컴포넌트가 import 하면 그쪽 번들에 함께 들어간다 — 그래도 동작이 같다.)
 *
 * state:loading / state:error 는 이 컴포넌트가 갖지 않는다. 스펙대로 **children 이
 * Skeleton / ErrorPanel 로 바뀔 뿐**이고 카드 골격·제목·패딩은 그대로 유지된다.
 */
export function Card({
  title,
  description,
  action,
  footer,
  padding = 6,
  children,
  headingLevel = 2,
  ariaLabel,
  className,
}: CardProps) {
  const Heading: ElementType = headingLevel === 3 ? "h3" : "h2";
  const hasHeader = title !== undefined || action !== undefined;
  const divided = padding === 0 && title !== undefined;
  const accessibleName = title ?? ariaLabel;

  return (
    <section
      className={clsx("ui-card", divided && "ui-card--divided", className)}
      aria-label={accessibleName}
    >
      {hasHeader ? (
        <div className="ui-card__header">
          <div>
            {title !== undefined ? <Heading className="ui-card__title">{title}</Heading> : null}
            {description !== undefined ? (
              <p className="ui-card__desc">{description}</p>
            ) : null}
          </div>
          {action !== undefined ? <div>{action}</div> : null}
        </div>
      ) : null}

      <div className="ui-card__body" data-padding={padding}>
        {children}
      </div>

      {footer !== undefined ? <div className="ui-card__footer">{footer}</div> : null}
    </section>
  );
}
