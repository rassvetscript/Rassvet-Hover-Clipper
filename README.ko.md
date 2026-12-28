# Rassvet Hover Clipper

[English](README.md) · [Chrome 웹 스토어](https://chromewebstore.google.com/detail/rassvet-hover-clipper/kecmcejecfcjflefddacapgjfjhegapp) · [변경 기록](CHANGELOG.md) · [개인정보처리방침](Privacy%20Policy)

링크에 마우스를 올리고 Shift를 누르면 URL이 복사되는 Chromium 확장 프로그램입니다.

Hitomi Downloader의 보조 도구로 시작했습니다. 매개변수만 바뀌어도 같은 페이지를 다른 URL로
인식해 중복으로 내려받는 문제가 있었고, Clean URL 모드는 이를 막기 위한 기능입니다.

## 사용법

| 동작 | 결과 |
| --- | --- |
| 링크에 마우스를 올리고 `Shift` | URL 복사 |
| `Alt`(macOS는 `Option`)를 누른 채 `Shift` | `[텍스트](URL)` 형식으로 복사 |
| `Alt+C` | Clean URL 모드 켜기/끄기 |

**Clean URL 모드**는 기본으로 켜져 있으며 첫 `?`부터 뒤를 모두 제거합니다.
`https://example.com/post/1?from=feed`는 `https://example.com/post/1`이 됩니다.
`watch?v=...`처럼 매개변수로 페이지를 구분하는 사이트에서는 꺼 주세요.

`Alt+C`가 동작하지 않으면 `chrome://extensions/shortcuts`에서 직접 지정하세요.

## 소스로 설치하기

1. 이 저장소를 내려받습니다.
2. `chrome://extensions`에서 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 누르고 이 폴더를 선택합니다.

## 개발

| 파일 | 역할 |
| --- | --- |
| `content.js`, `styles.css` | 웹페이지의 링크 감지, 복사, 알림 |
| `popup.html`, `popup.css`, `popup.js` | 설정 팝업 |
| `background.js` | `Alt+C` 명령과 첫 설치 안내 |
| `source.yaml` | 12개 언어 문구 원본 |
| `build_i18n.py` | `source.yaml`로 `_locales/` 생성 (PyYAML 필요) |
| `prepare_release.py` | 주석을 뺀 배포용 복사본 생성 |

## 라이선스

MIT (제작자 선언 기준)
