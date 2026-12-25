# FinRate Open UI Lab — review.194

This folder carries the exact last published Open UI Site source snapshot from 24 Dec 2026: source commit `717e6ded65af947200151c8d936624ef6e102c7f`, app build `70f10d57432fbb3a`, release `0.2.0-review.194`. `v194/` contains all 48 tracked static assets from that source. The original source repository used static files in `dist/`, so this is not a reconstruction into the older modular source. `UPSTREAM_REVIEW_CHECKPOINT.md` records the original design handoffs. The old standalone reference remains recoverable in Git history.

## Links and isolation

- The full Open UI experiment is published by the existing workflow at `/finrate-full-test/experiment/design/open-ui/`. The old experiment root remains a compatibility baseline and rollback path; it is not this version.
- `source/build.mjs` builds the existing root experiment unchanged, then `build-v194.mjs` copies the full source into that nested route and applies **only** environment isolation, manifest identification and cache integrity transformations. It prefixes all app-level storage keys, database names and Dexie internal coordination names with `finrate-env:experiment-open-ui:`. It keeps all other environments' names unchanged. The worker's own scope is the nested route. No private Site URL, Site deployment config, credentials or stored financial data are copied.
- Separate keys are protection against accidental mixing within the same GitHub Pages origin, not isolation against arbitrary same-origin scripts or browser-wide site-data clearing. Use synthetic data in the lab.
- The approved production and review branches are untouched. Do not merge this experiment wholesale into main or review.

## Repeatable checks

From `source/` in experiment, run `FINRATE_ENV=experiment npm run build`. To update the generated checked-in HTML after a source change, run `node design/open-ui/build-v194.mjs site/design/open-ui --write-index` and verify all generated assets. The existing Pages workflow copies that index after building.

Run `PAGES_CANDIDATE=<assembled Pages tree> node design/open-ui/test-v194.mjs` against the main/review/experiment assembled tree. The test is local and uses only artificial demo data. See the original checkpoint for the v194 first-tap issue; the later unpublished requests (finite categories, Menu/Cancel morph, consistent confirmation) are intentionally not part of this exact import. Physical iPhone acceptance remains separate.
