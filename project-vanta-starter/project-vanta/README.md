# Project Vanta

A conservative Luau source transformation engine. The first release focuses on safe lexical transformations rather than pretending that regex substitutions are a complete obfuscator.

## Requirements

- Node.js 20+
- npm

## Setup

```bash
npm install
npm test
```

## CLI

```bash
npm run vanta -- --input examples/input.lua --output build/output.lua
```

Options:

- `--input <path>`: source Luau file (required)
- `--output <path>`: output file (required)
- `--seed <text>`: deterministic identifier seed (optional)
- `--rename-locals`: rename local declarations and their references (default on)
- `--no-rename-locals`: preserve local names

## Current scope

Vanta 0.1 implements a tokenizer that understands comments, quoted strings, long-bracket strings/comments, identifiers, numbers, and common Luau operators. Its first transform safely renames local variables and local functions using lexical scopes.

This is intentionally not a full Luau parser yet. It does not transform control flow, encode strings, rewrite constants, or alter expressions. Those features should only be added after parser coverage and differential tests exist.

## Compatibility notes

- Globals and property names are not renamed.
- Table keys and field names are preserved.
- `function`, `local`, `end`, `if`, `for`, `while`, `repeat`, `until`, `do`, and `then` scope boundaries are tracked conservatively.
- Complex edge cases involving Luau type syntax, attributes, interpolated strings, and unusual declaration forms should be treated as unsupported until parser-backed handling is implemented.

Use only on code you own or are authorized to protect. Obfuscation is not encryption and cannot prevent determined reverse engineering.
