/**
 * 버전 읽기의 다시 시도 규칙 시험.
 *
 *   node --test scripts/
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { gh, waitMs } from "./versions.mjs";

/** 차례대로 정해 둔 응답을 돌려주는 가짜 fetch @param {(Response | Error)[]} answers */
function fake(answers) {
  let calls = 0;
  /** @type {number[]} */
  const waits = [];
  return {
    io: {
      fetch: /** @type {typeof fetch} */ (
        async () => {
          const next = answers[calls++];
          if (next instanceof Error) throw next;
          return next;
        }
      ),
      sleep: async (/** @type {number} */ ms) => void waits.push(ms),
    },
    waits,
    get calls() {
      return calls;
    },
  };
}
const json = (/** @type {unknown} */ body) => new Response(JSON.stringify(body), { status: 200 });

test("404는 다시 시도하지 않고 null", async () => {
  const f = fake([new Response("", { status: 404 })]);
  assert.equal(await gh("repos/x/y", f.io), null);
  assert.equal(f.calls, 1);
});

test("429는 retry-after만큼 기다렸다 다시 읽는다", async () => {
  const f = fake([new Response("", { status: 429, headers: { "retry-after": "3" } }), json({ ok: 1 })]);
  assert.deepEqual(await gh("repos/x/y", f.io), { ok: 1 });
  assert.deepEqual(f.waits, [3000]);
});

test("한도가 0인 403과 5xx, 네트워크 오류도 다시 읽는다", async () => {
  const f = fake([new Response("", { status: 403, headers: { "x-ratelimit-remaining": "0" } }), new Error("끊김"), json({ ok: 2 })]);
  assert.deepEqual(await gh("repos/x/y", f.io), { ok: 2 });
  assert.equal(f.calls, 3);
});

test("세 번 모두 실패하면 오류로 넘긴다", async () => {
  const f = fake([502, 502, 502].map((status) => new Response("", { status })));
  await assert.rejects(gh("repos/x/y", f.io), /502 repos\/x\/y/);
  assert.equal(f.calls, 3);
});

test("권한 없음(한도가 아닌 403)은 바로 오류", async () => {
  const f = fake([new Response("", { status: 403 })]);
  await assert.rejects(gh("repos/x/y", f.io), /403/);
  assert.equal(f.calls, 1);
});

test("기다리는 시간은 30초를 넘기지 않는다", () => {
  assert.equal(waitMs(new Response("", { headers: { "retry-after": "600" } }), 0), 30_000);
  assert.equal(waitMs(null, 1), 2000);
});
