# Migrate Build to tsdown and Publish Dual CJS/ESM Output

## Status

Superseded by [007](./2026-12-28-drop-cjs-esm-only.md)

> **Note:** This ADR's build-tool choice (tsdown) stands. Its decision to keep shipping a CJS build alongside ESM is superseded by [007](./2026-12-28-drop-cjs-esm-only.md), which drops the CJS build entirely.

## Context

The package was CJS-only (see [001](./2016-06-20-babel-cjs-build-pipeline.md)), which [that ADR already flagged](./2016-06-20-babel-cjs-build-pipeline.md) as a future migration need. ESM consumers could still `import` the package (Node's CJS/ESM interop allows default-importing a CommonJS module), but there was no real ESM build -- no native `export`/named exports, and bundlers couldn't tree-shake it.

Separately, [003](./2024-12-02-typescript-check-only.md) added a standalone `tsc --noEmit` type-check step ahead of the Babel compile, to catch type errors without a full TypeScript migration.

`engines.node` has required `>=22` since [005](./2026-04-09-cma-v12-node-22-minimum.md), but the Babel build still targeted Node 12 -- a long-standing, harmless-but-confusing inconsistency noted in [001](./2016-06-20-babel-cjs-build-pipeline.md).

This work was scoped as a proof of concept: if a Rolldown-based bundler proves itself here, it's worth considering for other `contentful-*` export/import tooling repos on similar Babel setups.

## Decision

Replace the Babel + `tsc --noEmit` build pipeline with [tsdown](https://tsdown.dev), a Rolldown-based bundler. `tsdown.config.mts` builds `lib/index.js` and `lib/usageParams.js` as four separate single-file bundles (one per entry per format, no shared chunks) targeting Node 22 directly:

- `dist/cjs/{index,usageParams}.js` (CommonJS) -- `module.exports = <default>` for a default-export-only module, matching what `babel-plugin-add-module-exports` used to guarantee for existing `require()` consumers.
- `dist/esm/{index,usageParams}.js` (native ESM) -- `export { <default> as default }`.

Each `dist` subfolder gets its own generated `package.json` (`{"type":"commonjs"}` / `{"type":"module"}`) so Node resolves module syntax correctly per-folder without the root package needing `"type": "module"`. The root `package.json` wires up `exports` with `import`/`require`/`default` conditions, keeps `main` pointing at the CJS build, and adds `module` pointing at the ESM build for bundlers that read it.

The standalone `tsc --noEmit` check (ADR 003) is dropped rather than ported to tsdown. `types.d.ts` remains hand-maintained; tsdown's build succeeding (plus lint + tests) is the only safety net going forward.

Babel (`@babel/core`, `@babel/preset-env`, `babel-jest`) is kept, but now only for Jest's test transform -- `babel-plugin-add-module-exports` and `@babel/cli` are removed since nothing invokes the Babel CLI directly anymore. `babel.config.json`'s target was bumped from Node 12 to Node 22, resolving the inconsistency noted in ADR 001.

A new `test/integration/package-resolution.test.js` verifies the `exports` wiring itself: it packs the built package with `npm pack`, installs the tarball into two throwaway apps, and runs a separate `node` process against each (one `require()`-ing, one `import`-ing), asserting only that the module loads and the default export is a function -- unlike the other integration tests, which import `dist/cjs/index` directly by relative path and never exercise package resolution. It does not invoke an export or make any network call; real export behavior is covered by the other integration tests.

## Consequences

- Publishing a real ESM build (not just CJS/ESM interop) without a breaking change -- existing `require('contentful-export')` consumers are unaffected.
- Faster, simpler build: one bundler config instead of Babel + a separate `tsc` pass; fewer build-only devDependencies.
- No standalone type-check step. A type error in `lib/` that doesn't also break a test will no longer be caught at build time. `types.d.ts` drift from the implementation is now only caught by code review or a consumer filing a bug.
- `dist/` now has two subfolders (`cjs/`, `esm/`) instead of a flat file-per-module layout; anything that referenced `dist/index.js` or `dist/usageParams.js` directly (the `bin/contentful-export` CLI, integration tests) needed updating to `dist/cjs/...`.
- This is a proof of concept for this repo. If it goes well, worth evaluating for other `contentful-*` export/import repos still on the same Babel pipeline.
- CJS support is deprecated in the README and will be dropped in the next major version, once ESM adoption across consumers is confirmed.
