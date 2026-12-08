import test from "node:test";
import assert from "node:assert/strict";
import { obfuscate } from "../engine.js";

test("renames local variables and references but preserves globals and fields", () => {
  const source = `local Players = game:GetService("Players")
local count = 3
print(Players.Name, count)`;
  const result = obfuscate(source, { seed: "case-1" });
  assert.equal(result.stats.renamedBindings, 2);
  assert.match(result.code, /game:GetService/);
  assert.match(result.code, /\.Name/);
  assert.match(result.code, /print\(/);
  assert.doesNotMatch(result.code, /local Players/);
  assert.doesNotMatch(result.code, /local count/);
});

test("keeps strings and comments byte-for-byte", () => {
  const source = `local secret = "secret"
-- secret comment
print("secret", secret)`;
  const result = obfuscate(source, { seed: "case-2" });
  assert.match(result.code, /"secret"/);
  assert.match(result.code, /-- secret comment/);
  assert.equal(result.stats.renamedBindings, 1);
});

test("renames parameters and resolves closure references", () => {
  const source = `local function outer(value)
  local function inner()
    return value
  end
  return inner()
end
print(outer(7))`;
  const result = obfuscate(source, { seed: "case-3" });
  assert.ok(result.stats.renamedBindings >= 3);
  assert.doesNotMatch(result.code, /return value/);
});

test("handles loop variables", () => {
  const source = `for index, item in ipairs(items) do
 print(index, item)
end`;
  const result = obfuscate(source, { seed: "case-4" });
  assert.doesNotMatch(result.code, /print\(index, item\)/);
  assert.match(result.code, /ipairs\(items\)/);
});

test("supports lexical shadowing", () => {
  const source = `local value = 1
do
 local value = 2
 print(value)
end
print(value)`;
  const result = obfuscate(source, { seed: "case-5" });
  assert.equal(result.stats.renamedBindings, 2);
  assert.notEqual(result.renamed["value#0"], result.renamed["value#1"]);
});

test("preserves member names and table keys", () => {
  const source = `local item = { Name = "x" }
print(item.Name, item["Name"])`;
  const result = obfuscate(source, { seed: "case-6" });
  assert.match(result.code, /Name =/);
  assert.match(result.code, /\.Name/);
  assert.match(result.code, /\["Name"\]/);
});

test("deterministic with fixed seed", () => {
  const source = `local alpha = 1
print(alpha)`;
  assert.equal(obfuscate(source, { seed: "same" }).code, obfuscate(source, { seed: "same" }).code);
});

test("renaming can be disabled", () => {
  const source = `local value = 42
print(value)`;
  assert.equal(obfuscate(source, { renameLocals: false }).code, source);
});

test("type declarations fail closed", () => {
  const source = `type Item = { value: number }
local item: Item = { value = 1 }`;
  const result = obfuscate(source, { seed: "types" });
  assert.equal(result.code, source);
  assert.ok(result.warnings.length > 0);
});


test("renames references appearing after commas in argument lists", () => {
  const source = `local first = 1
local second = 2
print(first, second)`;
  const result = obfuscate(source, { seed: "comma" });
  assert.doesNotMatch(result.code, /print\(first, second\)/);
});

test("handles nested if branches without leaking branch locals", () => {
  const source = `local value = 0
if true then
  local value = 1
  if true then
    local inner = value
    print(inner)
  end
  print(value)
elseif false then
  local value = 2
  print(value)
else
  local value = 3
  print(value)
end
print(value)`;
  const result = obfuscate(source, { seed: "nested-if" });
  assert.equal(result.errors.length, 0);
  assert.ok(result.stats.renamedBindings >= 5);
  assert.doesNotMatch(result.code, /print\(value\)/);
});

test("preserves table keys after commas", () => {
  const source = `local Name = 9
local object = { First = Name, Second = Name }`;
  const result = obfuscate(source, { seed: "table-keys" });
  assert.match(result.code, /First =/);
  assert.match(result.code, /Second =/);
});

test("fails closed for Luau type annotations", () => {
  const source = `local function read(item: Item): string
  return item.Name
end`;
  const result = obfuscate(source, { seed: "annotations" });
  assert.equal(result.code, source);
  assert.ok(result.warnings.length > 0);
});

test("fails closed on local initializer self-references", () => {
  const source = `local value = 10
local value = value + 1
print(value)`;
  const result = obfuscate(source, { seed: "initializer" });
  assert.equal(result.code, source);
  assert.ok(result.warnings.some(message => message.includes("initializer")));
});
