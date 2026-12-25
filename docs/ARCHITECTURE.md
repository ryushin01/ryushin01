# 구조

GitHub 프로필 첫 화면(https://github.com/ryushin01)에 보이는 README 저장소입니다. 빌드할 앱은 없고, 프로젝트 표의 버전을 자동으로 맞추는 스크립트·워크플로·크론 Worker만 움직입니다.

## 구성 요소

| 구성 요소 | 위치 | 하는 일 |
| --- | --- | --- |
| 프로필 본문 | `README.md` | 소개, 기술 스택(그림 + 표), 관심사, 공개 프로젝트 표, 출처 |
| 기술 스택 그림 | `docs/images/tech-stack.svg` | 기술 아이콘을 분류 순서대로 모은 한 장짜리 그림 |
| 프로젝트 아이콘 | `docs/images/projects/<저장소>.png` | 표 이름 칸 앞의 장식 아이콘(64×64, 화면에는 20×20) |
| 서드파티 고지 | `docs/third-party-notices.md` | MIT·Apache 2.0 아이콘 자료의 라이선스 전문 |
| 버전 스크립트 | `scripts/versions.mjs` | 표의 `(vX.Y.Z)`를 각 저장소에서 읽어 고침 |
| 그림·표 검사 | `scripts/tech-stack.test.mjs` | 그림 순서·대체 텍스트·출처 개수를 대조(`node --test scripts/`) |
| 버전 워크플로 | `.github/workflows/versions.yml` | 스크립트를 돌리고 바뀐 버전만 `docs: 프로젝트 버전 갱신`으로 main에 커밋 |
| 크론 Worker | `workers/versions-cron/` | Cloudflare 크론(매시 17분·47분)이 위 워크플로를 `workflow_dispatch`로 깨움 |

## 버전을 읽는 순서

`scripts/versions.mjs`는 표의 저장소마다 아래 순서로 버전을 찾고, 처음 찾은 값을 씁니다.

1. `FIXED`에 있으면 그 값(지금은 `ZERO: "1.2.3"`, 2026-11-15 사용자 요청)
2. 기본 브랜치 `package.json`의 `version`
3. 최신 GitHub 릴리스의 태그
4. 가장 높은 정식 버전 태그(`-rc` 같은 시험판 제외)

저장소를 읽지 못하면 그 줄은 고치지 않습니다(이전 버전을 지우지 않음). 한도(429·403)·서버·네트워크 오류는 두 번까지 다시 읽고, 끝내 읽지 못한 저장소가 있으면 읽은 줄은 커밋한 뒤 워크플로가 실패로 끝나며 목록을 실행 요약에 적습니다(2026-12-25).

## 실행 경로

GitHub 예약(`schedule`)이 2026-11-28부터 이 저장소에서 제때 돌지 않아, Cloudflare 크론 Worker가 같은 시각에 워크플로를 깨웁니다. `README.md`가 main에 푸시될 때와 손으로 실행할 때(`gh workflow run versions.yml`)도 돕니다.

```mermaid
sequenceDiagram
    autonumber
    participant Cron as Cloudflare 크론<br/>(profile-versions-cron)
    participant API as GitHub API
    participant WF as versions.yml<br/>(GitHub Actions)
    participant Script as scripts/versions.mjs
    participant Repos as 각 프로젝트 저장소
    participant Main as ryushin01 main

    Cron->>API: POST .../workflows/versions.yml/dispatches (ref: main)
    API-->>Cron: 204
    API->>WF: workflow_dispatch 실행
    WF->>Script: node scripts/versions.mjs (GITHUB_TOKEN)
    loop 표의 저장소마다
        Script->>Repos: FIXED → package.json → 최신 릴리스 → 정식 태그
        Repos-->>Script: 버전(못 읽으면 그 줄은 그대로, 끝에 실패)
    end
    Script-->>WF: README.md의 (vX.Y.Z) 갱신
    alt 바뀐 버전이 있음
        WF->>Main: ryushin0 작성자로 "docs: 프로젝트 버전 갱신" 커밋·푸시
    else 바뀐 것 없음
        WF-->>WF: "바뀐 버전이 없습니다."로 끝
    end
```

## 비밀값

- 워크플로는 `secrets.GITHUB_TOKEN`만 씁니다.
- 크론 Worker는 Worker 비밀값 `GITHUB_TOKEN`(이 저장소 하나에 Actions 읽기·쓰기만 허용한 fine-grained 토큰)을 씁니다. 값은 코드·설정 파일에 두지 않습니다.
- `workers/versions-cron/.wrangler/`는 wrangler 로컬 캐시라 커밋하지 않습니다(`.gitignore`).

운영 중 문제가 생기면 [RUNBOOK](RUNBOOK.md)을 봅니다.
