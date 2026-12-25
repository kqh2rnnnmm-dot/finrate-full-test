# FinRate Open UI Lab — review.195

This folder carries the exact last published Open UI Site source snapshot from 24 Dec 2026: source commit `717e6ded65af947200151c8d936624ef6e102c7f`, app build `70f10d57432fbb3a`, release `0.2.0-review.194`. `v194/` contains all 48 tracked static assets from that source. The original source repository used static files in `dist/`, so this is not a reconstruction into the older modular source. `UPSTREAM_REVIEW_CHECKPOINT.md` records the original design handoffs. The old standalone reference remains recoverable in Git history.

## Links and isolation

- The full Open UI experiment is published by the existing workflow at `/finrate-full-test/experiment/design/open-ui/`. The old experiment root remains a compatibility baseline and rollback path; it is not this version.
- `source/build.mjs` builds the existing root experiment unchanged, then `build-v195.mjs` builds the nested route from the full archived v194 source and applies the approved entry/confirmation and savings transforms. It adds environment isolation, manifest identification and cache integrity transformations. It prefixes all app-level storage keys, database names and Dexie internal coordination names with `finrate-env:experiment-open-ui:`. It keeps all other environments' names unchanged. The worker's own scope is the nested route. No private Site URL, Site deployment config, credentials or stored financial data are copied.
- Separate keys are protection against accidental mixing within the same GitHub Pages origin, not isolation against arbitrary same-origin scripts or browser-wide site-data clearing. Use synthetic data in the lab.
- The approved production and review branches are untouched. Do not merge this experiment wholesale into main or review.

## Repeatable checks

From `source/` in experiment, run `FINRATE_ENV=experiment npm run build`. To update the generated checked-in HTML after a source change, run `node design/open-ui/build-v195.mjs site/design/open-ui --write-index` and verify all generated assets. The existing Pages workflow copies that index after building.

Run `PAGES_CANDIDATE=<assembled Pages tree> node design/open-ui/test-v195.mjs` and `test-v195-layout.mjs` against the assembled tree; `node design/open-ui/test-savings-v195.mjs` checks actual ledger-backed user paths, and `node design/open-ui/test-upgrade-v195.mjs` verifies update from v194. Tests use disposable browser state only. The previous v194 builder remains available for an update fixture, and its archived files are unchanged. Physical iPhone acceptance remains separate.

## v195 decisions

- Finite quick-category rail stops at each end; only existing neighbors preview. No horizontal edge masks; stronger category/other-category surfaces. Empty input retains the same Menu button; active entry morphs to Cancel, including category, date, account, note, receipt and review. Cancel confirms over the current screen. Amount-only edit has a separate “Не менять” action that retains the previous amount/category. Existing saved-operation cancellation and dirty-form discard retain their original financial semantics.
- Goals work without a plan. Initial/prior funds, known existing funds, new receipt recorded exactly once with optional account, and “Только в копилку” (outside account/income statistics) are manual choices; automatic plan percentages remain available. Release is not an income or expense and reduces tracked reserve first where applicable. Opening amounts do not count in current-month income or contributions; independently tracked money isn't deducted from known balances. All entries use the existing shared ledger and explicit Save. No additional app mode.
