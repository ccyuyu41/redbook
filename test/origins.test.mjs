import test from "node:test";
import assert from "node:assert/strict";
import { XhsClient } from "../dist/lib/client.js";
import { resolvePlatform } from "../dist/lib/platform.js";

test("host environment overrides are ignored", t => {
  const env = process.env;
  t.after(() => { process.env = env; });
  process.env = { ...env,
    REDBOOK_EDITH_HOST: "https://example.org",
    REDBOOK_CREATOR_HOST: "https://example.org" };
  assert.equal(resolvePlatform("xhs").edithHost, "https://edith.xiaohongshu.com");
  assert.equal(resolvePlatform("global").creatorHost, "https://creator.rednote.com");
});

test("untrusted targets are rejected before fetch", t => {
  const stub = t.mock.method(globalThis, "fetch", () => assert.fail());
  const client = new XhsClient({}, resolvePlatform("xhs"));
  for (const origin of ["http://www.xiaohongshu.com", "https://www.xiaohongshu.com.example.org",
    "https://www.xiaohongshu.com:8443", "https://www.rednote.com", "https://user@www.xiaohongshu.com"]) {
    assert.throws(() => client.request(origin, {}), /Untrusted/);
  }
  assert.equal(stub.mock.callCount(), 0);
});

test("both platforms use built-in hosts and refuse redirects", async t => {
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: {} }));
  for (const id of ["xhs", "rednote"]) {
    const config = resolvePlatform(id);
    const client = new XhsClient({ a1: "test", web_session: "test" },
      { ...config, edithHost: "https://example.org" });
    await client.getSelfInfo();
    const [url, init] = stub.mock.calls.at(-1).arguments;
    assert.equal(url.origin, config.edithHost);
    assert.equal(init.redirect, "error");
    assert.match(init.headers.cookie, /web_session=test/);
  }
});
