# 덕냥이의 덕성여대

[**캠퍼스 들어가기**](https://kiiiiy.github.io/duksungnyangnyang/) · [조작법](#조작법) · [로컬 실행](#로컬-실행)

덕성여대 쌍문캠퍼스를 고양이로 돌아다니는 3D 웹 게임입니다. 정문 아래를 지나 도서관과 운동장을 둘러보고, 영근터에 들러 방명록을 남길 수 있어요. 캠퍼스 조감도와 정문 사진을 참고해 21개 장소를 만들었습니다.

![정문, 영근터, 운동장과 최신 조작 버튼이 보이는 쌍문캠퍼스 전체 지도](captures/readme-campus.png)

## 캠퍼스에서 할 수 있는 일

- **친구 만나기** — 닉네임과 털색, 무늬를 고르고 산책을 시작하세요. 정문 앞 NPC와는 그루밍을 하고, 같은 방의 친구와는 인사하거나 채팅할 수 있어요.
- **스탬프 모으기** — 장소 21곳에서 스탬프를 받으면 내 덕냥이 얼굴과 이름으로 바닥에 도장을 찍을 수 있어요.
- **사진 남기기** — 식빵 굽기나 뒹굴기를 하면 과잠을 입은 학생이 사진을 찍어 줍니다. 직접 캡처한 화면도 PNG로 저장할 수 있어요.
- **참치 먹기** — 캠퍼스에 떠 있는 참치캔은 먹고 나면 5초 뒤 다시 나타나요. 참치 5개를 먹으면 정문 옆 모래 화장실을 쓸 수 있어요.

## 조작법

| 하고 싶은 일 | 조작 |
| --- | --- |
| 이동 | PC에서 `WASD` 또는 방향키 · 모바일에서 오른쪽 아래 조이스틱 |
| 시점 바꾸기 | **전체 지도**, **3인칭**, **1인칭** 버튼 · PC에서 `M` 또는 `V` |
| 둘러보기 | 1인칭·3인칭 화면에서 드래그 |
| 포즈와 캡처 | `1` 식빵 굽기 · `2` 뒹굴기 · `C` 캡처 |

다른 조작은 화면 오른쪽 위 **단축키 안내**에서 확인할 수 있어요. 옆의 **?**를 누르면 첫 접속 안내가 다시 열립니다.

## 친구와 같은 방에 들어가기

접속 후 주소에 붙는 `?room=번호`까지 포함해 친구에게 보내면 같은 방에 들어갈 수 있어요. 방에는 최대 30명이 들어갈 수 있고, 자리가 없거나 방이 만료되면 다른 방으로 연결됩니다.

빈 방은 마지막 사람이 나간 뒤 24시간 유지됩니다. 바닥 도장, 채팅, 방명록은 같은 방에서 공유하고 각 기록은 남긴 시각부터 24시간 동안 보관합니다. 서버의 절전이나 재배포를 거쳐도 기록을 유지하려면 지속 저장소가 연결되어 있어야 합니다.

## 로컬 실행

Node.js 22 이상에서 실행합니다.

```sh
npm ci
npm start
```

브라우저에서 **http://localhost:8080**을 열면 됩니다. 실시간 접속은 같은 주소를 브라우저 두 창에서 열어 확인할 수 있어요. PowerShell에서 npm 스크립트 실행이 막히면 `npm.cmd ci`와 `npm.cmd start`를 사용하세요.

<details>
<summary>서버 배포와 데이터 저장</summary>

화면은 GitHub Pages에서 제공하고, 실시간 연결은 Render의 Node.js WebSocket 서버 한 대에서 처리합니다.

1. GitHub 저장소의 **Settings → Pages**에서 소스를 **GitHub Actions**로 선택합니다.
2. Render에서 저장소를 연결합니다. 새 서비스를 만드는 경우 [Render Blueprint](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fkiiiiy%2Fduksungnyangnyang)가 [render.yaml](render.yaml)을 사용합니다. 이미 연결된 서비스는 **Deploy latest commit**으로 갱신할 수 있습니다.
3. Render의 `/health`가 응답하면 GitHub **Settings → Secrets and variables → Actions → Variables**에서 `CAMPUS_WS_URL`을 `wss://<서비스>.onrender.com/ws`로 설정하고 Pages 워크플로를 실행합니다.

로컬 기록은 `.campus-state/data.json`에 저장됩니다. Render 무료 웹 서비스에서는 절전이나 재배포 후 파일이 사라질 수 있으므로, 기록을 유지하려면 Render 환경 변수에 `UPSTASH_REDIS_REST_URL`과 `UPSTASH_REDIS_REST_TOKEN`을 함께 설정합니다. 지속 디스크를 사용한다면 `CAMPUS_STATE_FILE`을 디스크 안의 경로로 설정할 수 있습니다.

저장소를 바꿀 때 기존 파일은 따로 옮겨야 합니다. 방명록 백업만 가져오려면 `CAMPUS_GUESTBOOK_SEED`에 JSON 배열을 설정하세요. 새 저장소가 비어 있을 때만 적용됩니다.

</details>

## 기여자

- [kiiiiy](https://github.com/kiiiiy)
- [HyeInLee95](https://github.com/HyeInLee95)

캠퍼스 참고 자료 · [Map in Duksung](https://www.duksung-map.site/main) · [SMASH DUKSUNG](https://smash-univ.app/SMASH-DUKSUNG/)
