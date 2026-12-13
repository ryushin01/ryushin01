// 프로필 README의 버전 갱신 워크플로(versions.yml)를 Cloudflare 크론으로 실행합니다.
// GitHub 예약(schedule)이 2026-11-28부터 이 저장소에서 돌지 않아 대신 깨웁니다.
const DISPATCH_URL =
  'https://api.github.com/repos/ryushin01/ryushin01/actions/workflows/versions.yml/dispatches';

async function dispatch(env) {
  const res = await fetch(DISPATCH_URL, {
    method: 'POST',
    headers: {
      // 토큰은 Worker 비밀값(GITHUB_TOKEN)으로만 넣고 코드·설정 파일에는 두지 않습니다.
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      // GitHub API는 User-Agent가 없으면 요청을 거절합니다.
      'User-Agent': 'profile-versions-cron',
    },
    body: JSON.stringify({ ref: 'main' }),
  });
  // 성공은 204이고, 그 밖에는 Workers 로그에 남도록 오류로 던집니다.
  if (res.status !== 204) {
    throw new Error(`versions.yml 실행 실패: ${res.status} ${await res.text()}`);
  }
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(dispatch(env));
  },
};
