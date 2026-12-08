# Project Vanta milestones

## Completed in 0.2
- [x] TypeScript project and CLI
- [x] Luau-oriented tokenizer
- [x] Conservative token-based lexical scope analysis
- [x] Local and local-function renaming
- [x] Function parameter renaming
- [x] Numeric/generic for-loop variable renaming
- [x] Closure capture and basic shadowing tests
- [x] Preservation of comments, strings, member names, and table keys
- [x] Deterministic seeded identifier generation
- [x] JSON build report
- [x] Automated test suite and GitHub Actions workflow
- [x] Fail-closed behavior for selected unsupported syntax patterns

## Still required before calling it production-ready
- [ ] Integrate a complete Luau parser/AST with a pinned version
- [ ] Validate every output with the official Luau compiler
- [ ] Differential runtime tests against original scripts
- [ ] Correct handling for all declaration/initializer scoping edge cases
- [ ] Luau type grammar and generic type support
- [ ] Interpolated strings and attributes
- [ ] Source maps and precise diagnostics
- [ ] Performance and memory benchmarks on large scripts
- [ ] Fuzzing and regression corpus
- [ ] Safe AST-level optimizations with semantic equivalence tests

## Future service work
- [ ] HTTP API with request limits and input size caps
- [ ] Web editor and downloadable output
- [ ] Per-build diagnostics and job isolation
- [ ] Abuse prevention, rate limiting, and retention controls
