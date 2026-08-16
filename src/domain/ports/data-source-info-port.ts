export type DataSourceKind = "mock" | "supabase";

export interface DataSourceDescription {
  readonly kind: DataSourceKind;
  readonly detail: string;
}

/** 데이터 출처가 무엇인지 화면에 알린다 (AC-012) */
export interface DataSourceInfoPort {
  describe(): DataSourceDescription;
}
