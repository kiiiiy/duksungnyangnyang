# 《덕냥이의 덕성여대》

덕성여대 쌍문캠퍼스의 첨부 조감도를 바탕으로 만든 브라우저 3D 캠퍼스다. 21개 지점의 상대 배치와 건물·운동장·녹지의 특성을 반영했다. 좌표, 높이, 거리 및 세부 외관은 조감도를 해석한 값이다.

## 실행

```sh
npm ci
npm start
```

Node.js 22 이상이 필요하다. 브라우저 두 창에서 `http://localhost:8080`을 열면 같은 캠퍼스에 입장한다. 온라인 숫자에는 현재 창도 포함된다. 방향키 또는 WASD로 이동하면 다른 창의 캐릭터가 실시간으로 움직인다. 윈도우에서 Node를 설치한 뒤 PowerShell이 npm 스크립트 실행을 막으면 `npm.cmd ci`와 `npm.cmd start`를 사용한다.

- 장소 목록을 선택하면 카메라가 해당 장소를 비춘다. 덕냥이는 현재 좌표에 머무르고, 이동 키를 누르면 카메라가 다시 덕냥이를 따라간다.
- 전체 지도 버튼 또는 M으로 시점을 전환하고, 휠로 확대·축소한다.
- **1인칭 / 3인칭** 버튼 또는 `V`로 시점을 바꾸고, 캠퍼스 화면을 드래그해 둘러본다. PC에서는 **모션** 메뉴에서 식빵 굽기와 뒹굴기의 숫자 단축키를 바꿀 수 있다. 기본값은 `1`, `2`이며 `C`로 캡처한다.
- 모바일은 화면 오른쪽 아래의 반투명 조이스틱을 움직일 방향으로 밀어서 이동한다. 손을 떼면 멈춘다.
- 정문 앞 회청색 NPC에게 다가가면 서로 그루밍한다. 각 접속자의 NPC 상호작용은 자신의 브라우저에서 계산되고, 서버는 플레이어의 위치·방향·고개와 이동 상태를 공유한다.
- index.html을 파일로 직접 열면 오프라인으로 캠퍼스를 둘러볼 수 있다.

## 서버에서 함께 쓰는 기능

- **덕냥이 꾸미기**에서 닉네임, 털색 8종, 무늬 4종을 선택한다. 같은 브라우저에서는 설정이 유지되고, 온라인 사용자가 보는 고양이에도 반영된다.
- 캠퍼스 장소 가까이에서 **스탬프 받기**를 누른다. 21개를 모두 모으면 현재 서 있는 위치에 고양이 얼굴과 닉네임이 들어간 도장을 남길 수 있다. 도장은 찍은 시각으로부터 24시간 동안 표시된다.
- 좌측 상단에서 **채팅**을 입력한다. 메시지는 전체 서버 채팅과 작성한 덕냥이 위 말풍선에 표시된다.
- 영근터 앞 보행로의 **방명록 표지판**까지 걸어가서 **영근터 방명록 열기**를 누른다. 같은 서버의 글을 읽고, 표지판 반경 2.5 장면 단위 안에서 새 글을 남길 수 있다.
- 다른 덕냥이에게 가까이 가서 **인사하기**를 누르거나 `E`를 누르면 둘 다 고개를 숙인다. 정문 앞 NPC 덕냥이의 그루밍은 기존 방식으로 작동한다.
- **모션**에서 **식빵 굽기**나 **뒹굴기**를 선택하면 과잠을 입은 학생 캐릭터가 휴대폰으로 사진을 찍는다. **찍은 사진 보기**로 셔터 타이밍에 찍힌 장면을 열고, **캡처**로 현재 3D 화면을 찍을 수 있다. 미리보기에서 이미지 복사 또는 PNG 저장을 선택한다. 모바일은 파일 공유를 지원하는 브라우저에서 사진 앱 저장이 가능한 공유 메뉴를 열며, PC는 지원 시 저장 이름과 위치를 선택할 수 있다.
- 캠퍼스의 참치캔 14개 주변에서 **참치 먹기**를 누른다. 먹힌 참치캔은 5초 뒤 같은 자리에 나타난다. 화면 오른쪽 위에서 누적 식사 수를 확인할 수 있고, 참치 5개를 먹으면 정문 왼쪽 모래 화장실에서 **화장실 사용하기**를 누를 수 있다. 공용 참치캔과 화장실은 서버에서 동기화되며, 오프라인 연습 기록은 서버 식사 수와 별도로 저장된다.

로컬에서는 방명록, 수집 기록, 바닥 도장이 `.campus-state/data.json`에 저장된다. Render 무료 Web Service는 정지 또는 재배포 때 로컬 파일을 삭제하므로 공개 서버에서 24시간 보존을 보장하려면 지속 저장소를 연결해야 한다. 동일 Render 서비스의 환경 변수에 Upstash Redis의 `UPSTASH_REDIS_REST_URL`과 `UPSTASH_REDIS_REST_TOKEN`을 함께 설정하고 다시 배포하면 이 데이터를 Redis에 저장한다. 토큰은 Render 환경 변수에만 설정한다. 기존 로컬 기록은 저장소 변경 때 자동 이동하지 않는다. 지속 디스크를 쓰는 배포에서는 `CAMPUS_STATE_FILE`을 디스크 내부 파일 경로로 설정할 수도 있다.

서버 저장소를 교체할 때는 기존 방명록 백업 JSON 배열을 Render 환경 변수 `CAMPUS_GUESTBOOK_SEED`에 넣을 수 있다. 새 서버가 비어 있는 저장소에서 처음 시작할 때만 가져오며, 이미 저장된 기록은 덮어쓰지 않는다.

## 검증

Windows의 Microsoft Edge 헤드리스에서 로컬 서버에 두 창을 연결했다. 21개 위치 목록, 동시 접속과 인원 표시, 다른 창의 아바타 이동과 접속 종료 반영, 정문 앞 NPC 그루밍과 이탈 후 재활성화, 키보드로 정문 바깥에서 안쪽까지 통과를 확인했다.

- [캠퍼스 전체 화면](captures/campus-overview.png)
- [정문 통로 확대 화면](captures/main-gate.png)

## 공개 배포

[이 저장소의 Render 배포 열기](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fkiiiiy%2Fduksungnyangnyang)

1. 파일을 GitHub 저장소의 `main` 브랜치에 올린다. Settings → Pages → Build and deployment의 Source에서 **GitHub Actions**를 고른다.
2. Render에서 같은 저장소를 **Blueprint**로 연결한다. `render.yaml`이 Node Web Service를 구성하며 GitHub Pages Origin은 `https://kiiiiy.github.io`로 설정되어 있다.
3. Render 서비스 주소에서 `/health`가 `{"ok":true}`를 반환하는지 확인한다. GitHub 저장소의 Settings → Secrets and variables → Actions → Variables에 `CAMPUS_WS_URL`을 만들고 `wss://<Render서비스>.onrender.com/ws`를 입력한다.
4. GitHub Actions에서 **Deploy campus to GitHub Pages**를 실행한다. GitHub Pages 주소를 일반 창과 시크릿 창에서 열어 두 접속자가 서로 보이는지 확인한다.
5. Render 서비스 주소를 직접 열면 그 주소의 WebSocket에 자동 연결된다.

서버는 단일 캠퍼스 방에서 최대 24개 연결을 받고 100ms마다 접속자 상태를 방송한다. 연결이 끊겼다가 돌아오면 새 익명 접속자로 입장한다. 공개 호스팅의 GitHub Pages 주소와 Render 서비스는 계정에 배포한 뒤 생긴다.

- [GitHub Pages 사용자 지정 워크플로](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Render WebSocket 문서](https://render.com/docs/websocket)

## 소스

- `campus.js` 3D 전체 지도, 건물, 랜드마크 및 벽 충돌
- `main.js` 렌더링, 카메라, 캐릭터 및 온라인 상대 표시
- `walk.js` 이동과 그루밍 상태
- `online.js`, `server.mjs` 실시간 클라이언트 및 서버
- `.github/workflows/pages.yml`, `render.yaml` 프런트엔드와 서버 배포 설정
