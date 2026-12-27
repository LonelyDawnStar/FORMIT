# FORMIT · 3D 스튜디오

[AI 기능이 포함된 공개 체험판 열기](https://formit-studio-7b730a.smg090527.chatgpt.site/)

컵, 키보드, 의자의 부품을 직접 편집하고 가상 공간에 배치하는 3D 제품 디자인 웹 앱입니다. 제품을 고른 뒤 색상과 크기를 조절하고, 사진을 표면에 입혀 보세요. 완성한 디자인은 GLB 모델 또는 PNG 이미지로 저장할 수 있습니다.

## GitHub Pages

저장소의 Settings → Pages → Deploy from a branch에서 main과 /docs를 선택하고 저장합니다. docs 폴더 안에 정적 배포용 파일이 들어 있습니다. 별도 빌드나 API 키가 필요하지 않습니다. AI 체험판은 새 탭에서 열리며 편집 내용은 자동으로 이동하지 않습니다.

## 구성

- app.js, rooms.js, region.js, fallback.js에서 Three.js 기반 제품 편집, 방 배치, 영역 선택 및 화면 표시를 처리합니다.
- worker.js는 AI 요청을 처리합니다. 서버에만 비밀값을 설정하며 공개 체험판은 전체 방문자가 사용 한도를 공유합니다.
- drizzle 폴더에는 사용량을 기록하는 데이터베이스의 초기 스키마가 있습니다.
- docs는 GitHub Pages 배포용으로 별도 생성한 정적 버전입니다. 서버용 코드를 수정하거나 빌드해도 이 폴더는 자동 갱신되지 않습니다.

## 서버 버전 로컬 확인

Node.js 24와 Bash 환경에서 아래 명령을 순서대로 실행합니다.

```sh
npm ci
bash build.sh
node test-quota.mjs
npm run dev
```

http://127.0.0.1:3000 에서 편집기를 엽니다. 테스트는 모의 응답을 사용합니다. 로컬 개발 서버에는 사용량 DB가 연결되지 않아 AI 생성은 작동하지 않습니다. 별도 서버에 AI 기능을 배포하려면 서버 비밀값 OPENAI_API_KEY와 초기 스키마를 적용한 D1 호환 DB 바인딩이 필요합니다. 실제 키는 저장소와 브라우저 코드에 넣지 않습니다.

Three.js 라이선스는 LICENSE-three.txt에 있습니다.
