import clsx from "clsx";
import type { ComponentType, SVGProps } from "react";

import {
  IconCheck,
  IconCircleOutline,
  IconDotFilled,
  IconPause,
  IconSlashCircle,
  IconWarningTriangle,
  IconXCircle,
} from "@/presentation/components/icons";
import type { StatusVariant } from "@/presentation/components/types";

interface VariantSpec {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone: "success" | "warning" | "danger" | "neutral";
}

/** 매핑표의 정본은 `.curvez/design/components/StatusBadge.md` § variant 매핑 이다. */
const VARIANTS: Record<StatusVariant, VariantSpec> = {
  active: { label: "활성", icon: IconDotFilled, tone: "success" },
  success: { label: "정상", icon: IconCheck, tone: "success" },
  paused: { label: "일시중지", icon: IconPause, tone: "warning" },
  warning: { label: "주의", icon: IconWarningTriangle, tone: "warning" },
  error: { label: "오류", icon: IconXCircle, tone: "danger" },
  blocked: { label: "차단됨", icon: IconSlashCircle, tone: "danger" },
  draft: { label: "초안", icon: IconCircleOutline, tone: "neutral" },
  inactive: { label: "비활성", icon: IconCircleOutline, tone: "neutral" },
};

function isStatusVariant(value: string): value is StatusVariant {
  return Object.prototype.hasOwnProperty.call(VARIANTS, value);
}

export interface StatusBadgeProps {
  /** 상태 종류. 매핑표가 정본이다 */
  variant: StatusVariant;
  /** 표시 문구. 없으면 매핑표의 한글 기본값 */
  label?: string;
  /** sm=height 20, md=height 24 */
  size?: "sm" | "md";
  /** false 로 두려면 같은 열에 다른 식별 수단이 있어야 한다 */
  showIcon?: boolean;
  /** 열 문맥이 모호한 곳에서만 "상태: " 접두를 스크린리더에 붙인다 */
  srPrefix?: boolean;
  className?: string;
}

/**
 * 상태 뱃지. **색만으로 상태를 전달하지 않는다** — 항상 아이콘 + 라벨 텍스트를 함께 쓴다.
 *
 * 마크업만 조립하므로 서버 컴포넌트로 남는다.
 * 포커스 대상이 아니다 — `tabindex` 와 이벤트 핸들러를 붙이지 않는다.
 *
 * state:error(알 수 없는 variant) — `draft` 로 폴백하고 받은 라벨 원문을 그대로 표시한다.
 * 렌더를 실패시키지 않는다. 상태 하나 때문에 표 전체가 무너지면 안 된다.
 */
export function StatusBadge({
  variant,
  label,
  size = "md",
  showIcon = true,
  srPrefix = false,
  className,
}: StatusBadgeProps) {
  const known = isStatusVariant(variant);
  const spec = known ? VARIANTS[variant] : VARIANTS.draft;
  const Icon = spec.icon;
  const text = label ?? (known ? spec.label : String(variant));

  return (
    <span className={clsx("ui-badge", className)} data-size={size} data-tone={spec.tone}>
      {srPrefix ? <span className="sr-only">상태: </span> : null}
      {showIcon ? <Icon className="ui-badge__icon" /> : null}
      {text}
    </span>
  );
}
