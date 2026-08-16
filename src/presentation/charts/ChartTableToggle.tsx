"use client";

export interface ChartTableToggleProps {
  open: boolean;
  onToggle: () => void;
  /** 열리는 표의 id. `aria-controls` 로 연결한다 */
  controls: string;
}

/**
 * "표로 보기" 토글.
 *
 * 캔버스 안의 텍스트는 스크린리더가 읽지 못한다. 이 토글이 여는 `<table>` 이
 * **실제 대체 수단**이다. 라이트 테마에서 계열 3·4·5 는 서피스 대비 3:1 미만이라
 * (`tokens.md` § 차트 팔레트 실측) 이 relief 가 필수다.
 */
export function ChartTableToggle({ open, onToggle, controls }: ChartTableToggleProps) {
  return (
    <button
      type="button"
      className="ui-button--text ui-chart__toggle"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
    >
      {open ? "표 닫기" : "표로 보기"}
    </button>
  );
}
