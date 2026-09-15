import {
  THUMBNAIL_MAX_BYTES,
  THUMBNAIL_TYPES,
  validateThumbnailUpload,
} from "@/domain/site/thumbnail";

/**
 * 고른 파일을 **보내기 전에** 브라우저에서 본다. 문제가 있으면 문구, 없으면 `null`.
 *
 * 서버가 같은 판정을 다시 하지만(`validateThumbnailUpload`), 여기서 먼저 막는 이유는
 * **서버 액션의 본문 상한에 걸리면 액션에 닿지도 못하기 때문이다.** 그때는 유스케이스가
 * 돌지 않아 실패 문구를 만들 기회가 없고, 화면에는 런타임 오류가 그대로 뜬다.
 * 실제로 그렇게 됐다.
 *
 * 판정은 도메인 것을 그대로 쓴다. 문구만 여기서 만든다 — 같은 규칙이 두 벌이 되면
 * 한쪽만 고쳐졌을 때 어느 쪽이 맞는지 알 수 없다.
 */
export function checkThumbnailFile(file: File): string | null {
  const result = validateThumbnailUpload({ type: file.type, size: file.size });
  if (result.ok) return null;

  if (result.error === "too-large") {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    const max = Math.round(THUMBNAIL_MAX_BYTES / 1024 / 1024);
    return `이미지가 ${mb}MB 입니다. ${max}MB 이하로 줄여 주세요.`;
  }
  return `${Object.values(THUMBNAIL_TYPES).join(" · ")} 형식만 올릴 수 있습니다.`;
}
