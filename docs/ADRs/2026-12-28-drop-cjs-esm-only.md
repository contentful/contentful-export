# Drop CommonJS Support, Ship ESM Only

## Status

Accepted

## Context

[006](./2026-12-28-tsdown-dual-cjs-esm.md) added a real ESM build alongside the existing CommonJS build (dual output via tsdown), explicitly as an intermediate step -- the README marked CJS as deprecated and slated for removal in a future major version, and [001](./2016-06-20-babel-cjs-build-pipeline.md)'s and [003](./2024-12-02-typescript-check-only.md)'s "superseded" notes both pointed at "a future ADR once that major-version work is scheduled." This is that ADR.

Maintaining both builds indefinitely means carrying the `dist/cjs`/`dist/esm` split, the `exports` map's `require` condition, and the CJS-compatibility constraints on `lib/index.js`'s export shape forever, for a decreasing share of consumers as ESM adoption continues. The team decided to finish the migration rather than let "deprecated but still shipped" become permanent.

Separately, investigating what the actual breaking-change failure mode would look like for `require()` consumers surfaced a Node.js version nuance worth designing around: Node 22.12+ added `require(esm)` support, so `require('contentful-export')` on a CJS-only build does not throw `ERR_REQUIRE_ESM` on those versions -- it succeeds, but returns the module's namespace object (`{ default: fn }`) rather than the unwrapped function a CommonJS-targeting bundler's output would have given. This produces a confusing `TypeError: ... is not a function` downstream, rather than a clear failure at the `require()` call site. Pinning the supported range to Node 24 (already the CI/`.nvmrc` version, and above the 22.12 threshold) means every supported consumer hits the same documented failure mode rather than a version-dependent mix of `ERR_REQUIRE_ESM` and the confusing `TypeError`.

## Decision

- Drop the CommonJS build entirely. `tsdown.config.mts` now builds ESM only, flattened back to `dist/index.js` and `dist/usageParams.js` (no more `dist/cjs`/`dist/esm` split, since there's only one format).
- Root `package.json` sets `"type": "module"`. The `exports` map drops the `require` condition -- only `import`/`default`/`types` remain.
- `bin/contentful-export` is converted from `require()` to `import`/top-level `await`, since it's parsed as ESM once the root package declares `type: module`.
- Bump `engines.node` to `>=24` (from `>=22`), matching the `.nvmrc`/CI version and landing above the Node 22.12 `require(esm)` threshold discussed above.
- Add `MIGRATION.md` documenting both failure modes a `require()` consumer will see (`ERR_REQUIRE_ESM` pre-22.12, confusing `TypeError` post-22.12) by their literal error text, plus the fix (switch to `import`, or `const { default: x } = require(...)` as a stopgap).
- `test/integration/package-resolution.test.js` is updated to assert ESM `import` still resolves, and to assert the actual `require()` failure mode (namespace object without unwrapped default) rather than assuming a hard throw -- since on Node >=22.12 there isn't one.

## Consequences

- **Breaking change.** Any CJS-authored (`require()`) consumer must migrate to `import` or pin to the last pre-breaking-change major version. Ships with a `BREAKING CHANGE:` commit footer to trigger a major semantic-release version bump.
- Simpler `dist/` layout and `package.json` going forward -- no more dual-build complexity, no `exports` conditionals to keep in sync.
- Consumers on Node 22-23 (below the new `>=24` floor) must upgrade Node as part of this migration, not just their `import`/`require` usage.
- Bundler-based consumers and ESM consumers are entirely unaffected -- this only breaks plain CJS-authored Node scripts/services requiring the package directly.
