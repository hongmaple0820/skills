# AGENTS.md — {{PROJECT_NAME}} Engineering Charter

> Concise always-on charter (<= 1,500 tokens). Source code and tests are the single source of truth.
> Profile: `{{PROJECT_PROFILE}}` · Dynamic Orchestration: `.scale/workflow.profile.json`

## 1. Entry Commands & Non-Intrusive Execution

- Resolve dynamic task plan: `scale workflow profile --intent <feature|bugfix|refactor|perf|release|audit> --changed --json`
- Standards Ratchet gate: `scale standards ratchet --changed --json`
- Preflight & verification: `npm run typecheck && npm run lint && npm test` (replace with repo stack commands)
- Background automation: run tests/browsers headless or with `BACKGROUND_LAUNCH=1`; never steal desktop focus.
- Never use `--no-verify` to bypass commit or quality hooks; never commit `.env`, secrets, or unreviewed lockfile edits; never `git push` without explicit approval.

## 2. Architecture Principles

1. **Widest First**: Fix root causes and whole defect classes at their owning scope; never patch symptoms locally.
2. **Minimal Entropy (SSOT)**: One owner, one read path, one authoritative definition per state; never maintain parallel logic.
3. **Correct by Construction**: Make illegal states unrepresentable via discriminated unions, exhaustive `switch` (`assertNever`), and branded cross-boundary IDs.
4. **Capability Seams**: Split replaceable capabilities into Contract + Provider + Consumer; push OS and vendor quirks to boundary adapters.

## 3. Anti-Slop Coding & Boundary Trust

- **Validate external boundaries strictly**: user input, HTTP/WS/IPC, config, filesystem, DB/persistence, LLM JSON, subprocesses (`shell: false`), and native FFI.
- **Trust static types internally**: forbid speculative null chains, fake fallbacks, dead retry loops, or out-of-spec clamping on trusted internal paths.
- **Fail loud**: throw at the earliest parse/invariant point; zero silent empty `catch` blocks (name error + single-line why, single-statement `try`).
- **No type degradation**: forbid new `any`, `as unknown`, and nested ternaries; resolve defaults explicitly at owner entry (`resolve(req) -> Spec`).
- **High-signal comments only**: explain Why, invariants, or edge pitfalls; never narrate What or leave iteration tags (`Phase 2`, `W14`).

## 4. Testing, Ratchet Gates & Honest Delivery

- **High-signal tests**: prefer real ports, temp dirs, and real stores; stub only uncontrollable external APIs/LLMs; bug fixes must prove red-to-green.
- **Forbidden test patterns**: no committed `it.skip`/`.only`, no hardcoded `waitForTimeout`, no wall-clock timing assertions in standard unit tests.
- **Ratchet debt**: existing debt in `.scale/engineering-standards-baseline.json` only shrinks (`scale standards ratchet --tighten`); zero new blocking violations.
- **Honest reporting**: classify inspected areas as Checked (No Findings) / Fixed / Unfixed / Not Checked (reason); distinguish dispatched from effective; strip AI copy slop.
- **Decisions & breaking changes**: record 4-state ADRs with `## Alternatives considered` and write a `<= 500`-word upgrade guide in the same change.
