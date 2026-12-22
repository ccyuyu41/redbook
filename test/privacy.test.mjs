import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { extractCookies } from "../dist/lib/cookies.js";
import pkg from "../package.json" with { type: "json" };

test("reject non-platform cookie sources before browser access", async () => {
  await assert.rejects(extractCookies("chrome", undefined, "https://example.org/"), /Unsupported cookie origin/);
});

test("only explicit skill installation replaces the existing directory", t => {
  assert.equal(pkg.scripts.postinstall, undefined);
  assert.equal(pkg.scripts.preuninstall, undefined);
  const home = mkdtempSync(join(tmpdir(), "redbook-skill-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const path = join(home, ".claude", "skills", "redbook");
  mkdirSync(path, { recursive: true });
  for (let i = 0; i < 2; i++) {
    execFileSync(process.execPath, ["scripts/install-skill.js"], { env: { HOME: home, USERPROFILE: home } });
    assert.equal(readlinkSync(path), process.cwd());
  }
});
