# 운영 가이드

프로필 저장소는 배포가 없습니다. main에 병합되면 GitHub 프로필 화면에 바로 보입니다. 운영에서 살필 것은 버전 자동 갱신과 표의 링크·아이콘입니다. 구조는 [ARCHITECTURE](ARCHITECTURE.md)에 있습니다.

## 정상 상태 확인

| 확인할 것 | 명령·방법 | 정상 |
| --- | --- | --- |
| 크론이 워크플로를 깨우는지 | `gh run list -R ryushin01/ryushin01 -w versions.yml -e workflow_dispatch -L 5` | 매시 17분·47분 무렵 실행이 이어짐 |
| 워크플로 결과 | `gh run list -R ryushin01/ryushin01 -w versions.yml -L 5` | 모두 `success` |
| 표 버전 | 프로필 표의 `(vX.Y.Z)`와 각 저장소 최신 릴리스(또는 `package.json`) 비교 | 같음(ZERO는 v1.2.3 고정) |
| 그림·표 검사 | `node --test scripts/` | 모두 통과 |
| 표 링크 | 확인 칸의 주소를 열어 봄 | 200 |

## 문제와 대응

| 증상 | 원인 후보 | 대응 |
| --- | --- | --- |
| 17분·47분 `workflow_dispatch` 실행이 안 생김 | Worker 토큰 만료·권한 부족, Worker 꺼짐 | Cloudflare 대시보드 Worker 로그의 `versions.yml 실행 실패: <상태 코드>` 확인. 401·403이면 토큰을 새로 만들어 `pbpaste \| npx wrangler secret put GITHUB_TOKEN`(`workers/versions-cron`에서) |
| 워크플로가 `failure` | GitHub API 한도, 푸시 충돌 | 실패 로그 확인 뒤 `gh workflow run versions.yml`로 다시 실행. 워크플로는 커밋 전에 `git pull --rebase` 함 |
| 릴리스했는데 표 버전이 그대로 | 다음 실행 전, 또는 그 저장소를 읽지 못함 | `gh workflow run versions.yml` 뒤 로그의 경고 줄 확인. 비공개 저장소는 표 대상이 아님 |
| 표의 아이콘이 깨짐 | 파일 이름과 저장소 이름이 다름 | `docs/images/projects/<저장소>.png` 이름을 저장소 이름과 같게 |
| `node --test scripts/` 실패 | 그림·대체 텍스트·출처 개수가 서로 다름 | AGENTS.md 5절의 세 곳을 함께 고치고, 아이콘 수가 바뀌었으면 `EXPECTED`도 고침 |

## 되돌리기

- 잘못 병합한 README 변경은 `git revert <커밋>`으로 되돌리는 PR을 만듭니다. 자동 커밋(`docs: 프로젝트 버전 갱신`)은 다음 실행이 다시 맞추므로 되돌리지 않습니다.
- 크론 Worker를 멈추려면 `workers/versions-cron/wrangler.jsonc`의 `triggers.crons`를 비우고 `npx wrangler deploy`합니다. 이때는 README 푸시와 손 실행으로만 버전이 바뀝니다.
