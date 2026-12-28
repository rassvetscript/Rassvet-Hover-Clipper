# Rassvet Hover Clipper

[English](README.md) · [Chrome 웹 스토어](https://chromewebstore.google.com/detail/rassvet-hover-clipper/kecmcejecfcjflefddacapgjfjhegapp) · [변경 기록](CHANGELOG.md) · [개인정보처리방침](Privacy%20Policy)

링크에 마우스를 올리고 Shift를 누르면 URL이 복사되는 Chromium 확장 프로그램입니다.

Hitomi Downloader의 보조 도구로 시작했습니다. 매개변수만 바뀌어도 같은 페이지를 다른 URL로
인식해 중복으로 내려받는 문제가 있었고, Clean URL 모드는 이를 막기 위한 기능입니다.

## 사용법

| 동작 | 결과 |
| --- | --- |
| 링크에 마우스를 올리고 `Shift` | URL 복사 |
| 링크가 없는 이미지에 마우스를 올리고 `Shift` | 이미지 URL 복사 |
| `Alt+Shift`(macOS는 `Option+Shift`) | 마크다운 `[텍스트](URL)` 또는 `![설명](URL)`로 복사 |
| `Alt+C` 또는 `Alt+Shift+C` | Clean URL 모드 켜기/끄기 |

한 번 누를 때 한 번만 복사하며, `Shift`를 누른 채 커서를 움직여도 복사되지 않습니다.
입력창에 글을 쓰는 동안에는 `Shift`만 단독으로 눌렀다 뗄 때만 복사합니다.

**Clean URL 모드**는 기본으로 켜져 있으며 첫 `?`부터 뒤를 모두 제거합니다.
`https://example.com/post/1?from=feed`는 `https://example.com/post/1`이 됩니다.
`watch?v=...`처럼 매개변수로 페이지를 구분하는 사이트에서는 꺼 주세요.
이미지 URL의 매개변수는 항상 유지됩니다.

`Alt+C`가 동작하지 않으면 `chrome://extensions/shortcuts`에서 직접 지정하세요.

## 소스로 설치하기

1. 이 저장소를 내려받습니다.
2. `chrome://extensions`에서 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 누르고 `extension` 폴더를 선택합니다.

## 개발

| 경로 | 역할 |
| --- | --- |
| `extension/core.js` | 기본 설정, URL·마크다운 형식 처리 |
| `extension/content.js` | 링크 감지, 복사, 페이지 위 알림 |
| `extension/popup.*` | 설정 팝업 |
| `extension/background.js` | `Alt+C` 명령과 첫 설치 안내 |
| `tools/source.yaml` | 12개 언어 문구 원본. `_locales/` 대신 이 파일을 수정 |

Node.js 22 이상과 Python 3(PyYAML)이 필요합니다. 따로 설치할 npm 패키지는 없습니다.

```sh
npm test              # 단위 테스트
npm run test:browser  # 화면 없는 Comet(없으면 Chrome, Edge)에 실제로 설치해 테스트
npm run i18n          # extension/_locales 다시 생성
npm run build         # 스토어 제출용 dist/hover-clipper-<버전>.zip 생성
```

배포할 때는 `extension/manifest.json`의 `version`과 `CHANGELOG.md`를 고친 뒤
`npm run build`를 실행합니다. 스토어가 직접 연결하므로 `Privacy Policy` 파일 이름은 바꾸지 마세요.

## 라이선스

[MIT](LICENSE)
