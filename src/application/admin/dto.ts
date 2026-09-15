import type { AdminEntry } from "@/domain/admin/admin-entry";

/** 설정 화면의 관리자 카드가 받는 전부 */
export interface AdminListDto {
  readonly entries: readonly AdminEntry[];
  /** 저장소를 쓸 수 있는가. 목 모드면 추가해도 재시작 때 사라진다 */
  readonly persistent: boolean;
}

/** 쓰기 결과. 다른 쓰기 유스케이스와 같은 모양이다 */
export interface AdminActionResult {
  readonly ok: boolean;
  readonly message: string;
}
