# profile-versions-cron

프로필 README 표의 버전을 맞추는 `versions.yml`을 30분마다(매시 17분·47분) 실행하는 Cloudflare Worker입니다. GitHub 예약 실행이 2026-11-28부터 이 저장소에서 돌지 않아 대신 깨웁니다.

## 배포

```bash
cd workers/versions-cron
npx wrangler deploy
```

## 토큰

- Worker 비밀값 `GITHUB_TOKEN`에 fine-grained 토큰을 넣습니다. 범위는 `ryushin01/ryushin01` 저장소 하나, 권한은 Actions 읽기·쓰기만입니다.
- 토큰을 새로 만들면 클립보드에 복사한 뒤 `pbpaste | npx wrangler secret put GITHUB_TOKEN`으로 바꿉니다.

## 확인

- `gh run list -R ryushin01/ryushin01 -w versions.yml -e workflow_dispatch`에 17분·47분 실행이 생기면 정상입니다.
- 실패하면 Cloudflare 대시보드의 Worker 로그에 `versions.yml 실행 실패: <상태 코드>`가 남습니다.
