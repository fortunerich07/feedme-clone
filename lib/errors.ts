export type ConvertErrorCode =
  | "invalid_url"
  | "forbidden_address"
  | "fetch_failed"
  | "not_html"
  | "no_content";

export class ConvertError extends Error {
  constructor(
    public readonly code: ConvertErrorCode,
    message?: string
  ) {
    super(message ?? code);
    this.name = "ConvertError";
  }
}

/** 화면에 보여 줄 오류 문구. 서버 응답의 `code`로 고른다. */
export const ERROR_COPY: Record<ConvertErrorCode, { title: string; body: string }> = {
  invalid_url: {
    title: "올바른 주소가 아닙니다",
    body: "http 또는 https로 시작하는 웹 주소를 입력하세요.",
  },
  forbidden_address: {
    title: "이 주소는 변환할 수 없습니다",
    body: "내부망이나 로컬 주소는 보안상 가져오지 않습니다.",
  },
  fetch_failed: {
    title: "페이지를 가져오지 못했습니다",
    body: "사이트가 응답하지 않거나 접근을 막았습니다. 주소를 확인하고 다시 시도하세요.",
  },
  not_html: {
    title: "웹 페이지가 아닙니다",
    body: "PDF나 이미지 같은 파일은 변환할 수 없습니다. HTML 웹 페이지 주소를 입력하세요.",
  },
  no_content: {
    title: "본문을 찾지 못했습니다",
    body: "로그인이 필요하거나 JavaScript로만 내용을 그리는 페이지일 수 있습니다.",
  },
};
