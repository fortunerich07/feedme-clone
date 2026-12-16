# URL to Markdown 변환과 LLM 전달

## Decisions

- 변환은 서버에서 `defuddle` 라이브러리(`defuddle/node` 진입점, `markdown: true`)로 한다. 결과 Markdown은 defuddle이 돌려준 `content`를 그대로 쓴다.
- defuddle 호스팅 API(`defuddle.md/<url>`)는 쓰지 않는다.
- 서버가 사용자가 준 URL을 가져올 때는 다음을 지킨다.
  - `http`·`https`만 허용한다.
  - 호스트 이름을 해석한 주소가 loopback, 사설 대역, link-local(클라우드 메타데이터 주소 포함)이면 거절한다. redirect를 따라간 각 단계에도 같은 검사를 적용한다.
  - 응답을 기다리는 시간과 읽는 크기에 상한을 둔다.
- ChatGPT·Claude로 넘길 때 본문을 잘라서 넘기지 않는다. 링크 한도를 넘으면 전체 텍스트를 클립보드에 복사하고 빈 새 채팅을 연다.
- 변환 기록, 직접 입력 프롬프트, 계정을 저장하지 않는다. 브라우저에 남기는 것은 테마 선택 하나뿐이다.

## Boundaries

- 링크 한도 값, 요청 시간·크기 상한의 구체적인 숫자는 구현 기본값이며 이 계약이 고정하지 않는다.
- 로그인이 필요하거나 JavaScript로만 본문을 그리는 페이지는 지원하지 않는다. 서버는 정적 HTML만 가져온다.

## Why

- 브라우저는 CORS 때문에 다른 사이트의 HTML을 읽을 수 없어 서버에서 가져와야 한다. 호스팅 API는 유료 키가 필요하고, 사용자가 라이브러리 사용을 필수로 정했다.
- 서버가 임의 URL을 대신 요청하므로, 주소를 제한하지 않으면 내부망과 클라우드 메타데이터 탐색에 악용된다.
- 잘라서 넘기면 긴 글의 뒷부분이 사용자 모르게 사라진다. 항상 복사하는 방식은 짧은 글에도 붙여넣기를 한 번 더 요구한다. 사용자가 두 안을 모두 보고 "짧으면 링크, 길면 복사"를 골랐다.

## Reconsider when

- defuddle이 `defuddle/node` 진입점이나 결과 필드(`title`, `author`, `content`)를 바꾸는 메이저 릴리스를 낼 때

## Evidence worth preserving

- `chatgpt.com/?q=`와 `claude.ai/new?q=`는 비공식 파라미터다. 한글은 URL 인코딩하면 길이가 약 6배가 되어, 인코딩 전 6,000자가 50KB를 넘는다. 한도는 인코딩 후 길이로 재야 한다.
