# Project Vanta

Vanta is an independently designed Luau source transformation engine. This version focuses on conservative, syntax-aware local renaming and source preservation. It is a foundation for protecting code you own or are authorized to modify.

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
npm run vanta -- --input examples/input.lua --output build/output.lua --seed my-build
```

Options:
- `--input <path>` (required)
- `--output <path>` (required)
- `--seed <text>` deterministic identifier seed
- `--no-rename-locals` disable local renaming
- `--report <path>` write a JSON transformation report

## What works in 0.2
- Lexer for whitespace, comments, quoted strings, long-bracket strings/comments, identifiers, numbers, and Luau operators.
- Token-based block and lexical-scope analysis for functions, if/elseif/else branches, loops, do-blocks, and repeat-blocks.
- Renaming of local variables, local functions, function parameters, and loop variables in supported syntax.
- Lexical scope resolution including closures and shadowing.
- Preservation of globals, member names, table keys, strings, comments, and source whitespace.
- Deterministic output when a seed is supplied.
- Fail-closed checks for type declarations, common type annotations, and same-statement initializer self-references.
- JSON build reports and a GitHub Actions test workflow.

## Deliberate limitations
This is not yet a complete Luau compiler/parser or AST. It uses tokens plus conservative scope tracking. Type declarations, type annotations, generic type syntax, interpolated strings, attributes, and some newer Luau syntax are not transformed. Vanta will preserve source rather than attempt unsafe transformations when it encounters known unsupported constructs. Some edge cases remain unrecognized; do not use this version on production code without validating it in the official Luau compiler and runtime.

No control-flow flattening, anti-debugging, anti-analysis, runtime loader, or anti-deobfuscator tricks are included. Obfuscation is not encryption and cannot stop determined reverse engineering.

## Testing
Run `npm test`. The current suite has 14 tests covering renaming, nested branch scopes, shadowing, closures, parameters, loops, table fields, strings/comments, determinism, unsupported syntax, and source-preservation mode. GitHub Actions runs the same suite on pushes and pull requests.

## Roadmap
1. Full Luau grammar and parser conformance.
2. AST-level transformations with source maps.
3. Differential tests against the official Luau compiler/runtime.
4. Optional safe constant folding and dead-code elimination after semantic validation.
5. Web service and editor integration.
