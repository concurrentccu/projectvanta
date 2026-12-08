import test from "node:test";
import assert from "node:assert/strict";
import { obfuscate } from "../engine.js";

test("renames local bindings and preserves globals and properties", () => {
  const input = [
    'local Players = game:GetService("Players")',
    'local count = 3',
    'print(Players.Name, count)'
  ].join("\n");

  const result = obfuscate(input, { seed: "test-seed" });
  assert.equal(Object.keys(result.renamed).length, 2);
  assert.match(result.code, /game:GetService/);
  assert.match(result.code, /\.Name/);
  assert.match(result.code, /print\(/);
  assert.doesNotMatch(result.code, /local Players/);
  assert.doesNotMatch(result.code, /local count/);
});

test("does not rewrite identifiers inside strings or comments", () => {
  const input = [
    'local secret = "secret"',
    '-- secret should remain in this comment',
    'print("secret", secret)'
  ].join("\n");

  const result = obfuscate(input, { seed: "stable" });
  assert.match(result.code, /"secret"/);
  assert.match(result.code, /-- secret should remain in this comment/);
  assert.equal(Object.keys(result.renamed).length, 1);
});

test("supports deterministic output with a fixed seed", () => {
  const input = "local value = 1\nprint(value)";
  assert.equal(
    obfuscate(input, { seed: "same" }).code,
    obfuscate(input, { seed: "same" }).code
  );
});

test("preserves source when renaming is disabled", () => {
  const input = "local value = 42\\nprint(value)";
  assert.equal(obfuscate(input, { renameLocals: false }).code, input);
});