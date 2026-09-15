"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";

import { THUMBNAIL_MAX_BYTES, THUMBNAIL_TYPES } from "@/domain/site/thumbnail";
import {
  FIELD,
  HINT,
  LABEL,
  SECONDARY_BUTTON,
  messageStyle,
} from "@/presentation/features/site/form-styles";
import { checkThumbnailFile } from "@/presentation/features/site/thumbnail-guard";

export interface ThumbnailFieldProps {
  /** 미리보기 주소를 만들 때 쓴다 */
  siteSlug: string;
  /** 저장된 썸네일 경로. 아직 없으면 `null` */
  current: string | null;
  /** 입력의 id 를 만드는 함수. 한 화면에 폼이 여럿이라 이름만으로는 겹친다 */
  fieldId: (name: string) => string;
  disabled: boolean;
}

/** `image/png,image/jpeg,…` — 파일 선택 창이 걸러 주는 목록이다 */
const ACCEPT = Object.keys(THUMBNAIL_TYPES).join(",");
/** `png · jpg · webp · avif` */
const EXTENSIONS = Object.values(THUMBNAIL_TYPES).join(" · ");
const MAX_MB = Math.round(THUMBNAIL_MAX_BYTES / 1024 / 1024);

/**
 * 파일 입력을 **화면에서만** 숨긴다.
 *
 * `display: none` 을 쓰지 않는 이유는 그러면 폼 검증과 보조 기술이 이 입력을 놓치기
 * 때문이다. 자리를 1px 로 줄이고 잘라 내면 DOM 에는 그대로 있으면서 눈에만 안 보인다.
 */
const VISUALLY_HIDDEN: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};

const FRAME_SIZE: CSSProperties = {
  display: "block",
  width: 260,
  maxWidth: "100%",
  aspectRatio: "16 / 9",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--color-border-strong)",
  background: "var(--color-bg-canvas)",
};

/**
 * **자르지 않는다** (`contain`). 액자는 16:9 인데 올리는 그림은 세로로 길 수도 있고,
 * `cover` 로 채우면 그 그림의 위아래가 잘린 채 미리보기에 뜬다 — 등록한 사람이
 * 실제로 저장된 것과 다른 그림을 보게 된다. 남는 자리는 액자 바탕이 채운다.
 */
const IMAGE: CSSProperties = { ...FRAME_SIZE, objectFit: "contain" };

const EMPTY_FRAME: CSSProperties = {
  ...FRAME_SIZE,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "var(--space-3)",
  textAlign: "center",
  lineHeight: 1.5,
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-muted)",
};

const CONTROLS: CSSProperties = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "var(--space-2)",
};

const FILE_NAME: CSSProperties = {
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: "var(--font-size-caption)",
  color: "var(--color-text-secondary)",
};

/** 경로에서 파일 이름만 — `/thumbnails/works/agent-lab.png` → `agent-lab.png` */
function baseName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/**
 * 썸네일 등록 칸.
 *
 * **등록하지 않아도 된다.** 비워 두면 사이트가 지금처럼 주소에서 만든 그림을 그린다.
 * 그래서 이 칸의 기본 상태는 "미등록" 이고, 빈 자리에 그 사실을 적어 둔다 —
 * 비어 있는 액자만 보이면 올려야 하는 것으로 읽힌다.
 *
 * **파일 입력을 눈에서 감추고 버튼으로 연다.** 브라우저가 그리는 파일 위젯은 운영체제마다
 * 모양이 다르고, 이 폼의 다른 입력과 크기·테두리·글꼴이 전부 어긋난다. 입력 자체는
 * DOM 에 남으므로 폼 제출과 키보드 조작은 그대로다.
 *
 * 폼에 나가는 값은 둘이다.
 * - `thumbnailFile` — 이번에 고른 이미지. 안 골랐으면 크기 0 이고 서버가 무시한다
 * - `thumbnail` — 지금 등록돼 있는 경로. **제거를 누르면 빈 문자열로 보낸다**
 *
 * 제거를 따로 둔 이유는 파일 입력을 비우는 것과 "등록된 것을 지운다" 가 다른 뜻이기 때문이다.
 * 파일을 안 고른 것은 "그대로 두라" 이고, 그 둘을 한 입력으로 표현할 수 없다.
 */
export function ThumbnailField({
  siteSlug,
  current,
  fieldId,
  disabled,
}: ThumbnailFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  /** 등록된 경로. 제거를 누르면 `null` 이 되고 hidden 값도 비워진다 */
  const [saved, setSaved] = useState(current);
  /** 이번에 고른 파일. 고르지 않았으면 `null` */
  const [picked, setPicked] = useState<{ url: string; name: string } | null>(
    null,
  );
  /** 받을 수 없는 파일을 골랐을 때의 문구. 서버로 보내기 전에 여기서 막는다 */
  const [rejected, setRejected] = useState<string | null>(null);

  /*
   * `URL.createObjectURL` 은 브라우저가 잡아 둔 자원이라 **직접 놓아 줘야 한다.**
   * 파일을 여러 번 바꿔 고르는 동안 쌓이면 그 탭이 든 메모리가 늘어난다.
   */
  useEffect(() => {
    if (picked === null) return;
    return () => URL.revokeObjectURL(picked.url);
  }, [picked]);

  const preview =
    picked?.url ??
    (saved === null
      ? null
      : `/sites/${siteSlug}/thumbnail?path=${encodeURIComponent(saved)}`);

  const fileName = picked?.name ?? (saved === null ? null : baseName(saved));

  const clear = () => {
    setSaved(null);
    setPicked(null);
    setRejected(null);
    if (inputRef.current !== null) {
      inputRef.current.value = "";
    }
  };

  return (
    <div style={FIELD}>
      <span style={LABEL}>썸네일</span>

      {/* 제거했으면 빈 문자열이 나간다. 그 값이 "등록 없음" 이다 */}
      <input type="hidden" name="thumbnail" value={saved ?? ""} />

      {preview === null ? (
        <span style={EMPTY_FRAME}>
          등록하지 않으면
          <br />
          사이트가 주소로 만든 그림을 씁니다
        </span>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element --
           blob: 과 이 앱의 route 를 함께 그린다. next/image 는 blob: 을 최적화하지 못하고,
           최적화할 이유도 없다 — 편집 중에만 보이는 미리보기다 */
        <img src={preview} alt="등록된 썸네일" style={IMAGE} />
      )}

      <div style={CONTROLS}>
        <input
          ref={inputRef}
          id={fieldId("thumbnailFile")}
          name="thumbnailFile"
          type="file"
          accept={ACCEPT}
          disabled={disabled}
          // 버튼이 포커스를 받는다. 숨긴 입력까지 탭 순서에 두면 빈 자리에 한 번 더 멈춘다
          tabIndex={-1}
          style={VISUALLY_HIDDEN}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file === undefined) {
              setPicked(null);
              setRejected(null);
              return;
            }

            /*
             * **보내기 전에 본다.** 너무 큰 파일은 서버 액션의 본문 상한에 걸려
             * 액션에 닿지도 못하고, 그때는 실패 문구를 만들 기회조차 없다.
             */
            const problem = checkThumbnailFile(file);
            if (problem !== null) {
              setRejected(problem);
              setPicked(null);
              event.target.value = "";
              return;
            }

            setRejected(null);
            setPicked({ url: URL.createObjectURL(file), name: file.name });
          }}
        />

        <button
          type="button"
          style={SECONDARY_BUTTON}
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {preview === null ? "이미지 선택" : "이미지 바꾸기"}
        </button>

        {preview === null ? null : (
          <button
            type="button"
            style={SECONDARY_BUTTON}
            disabled={disabled}
            onClick={clear}
          >
            제거
          </button>
        )}

        {fileName === null ? null : <span style={FILE_NAME}>{fileName}</span>}
      </div>

      {rejected === null ? null : (
        <p role="status" aria-live="polite" style={messageStyle(false)}>
          {rejected}
        </p>
      )}

      <p style={HINT}>
        {EXTENSIONS} · 최대 {MAX_MB}MB · <strong>16:9 권장</strong>(예 1600×900).
        다른 비율도 잘리지 않고 그대로 들어가며, 남는 자리는 카드 바탕이 채웁니다.
        저장하면 사이트의 <code>public/thumbnails/</code> 아래에 들어갑니다.
      </p>
    </div>
  );
}
