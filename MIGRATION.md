# Migration Guide

## Upgrading to the next major version

This release is a **breaking change**: `contentful-export` drops CommonJS support and raises the minimum Node.js version.

### What changed

- **CommonJS support is removed.** The package now ships ESM only (`"type": "module"`, `package.json` `exports` no longer has a `require` condition).
- **Minimum Node.js version is now 24** (previously 22).

### Do I need to do anything?

**If you already use `import`, no.** This is a no-op for you:

```javascript
import contentfulExport from 'contentful-export'
```

**If you use `require('contentful-export')`, yes** — you'll hit one of two errors depending on your Node.js version, and the fix is the same either way: switch to `import`.

#### Error 1: `ERR_REQUIRE_ESM` (Node.js < 22.12)

```
Error [ERR_REQUIRE_ESM]: require() of ES Module .../contentful-export/dist/index.js not supported.
```

Node throws this immediately at the `require()` call site -- it's telling you plainly that this package no longer supports `require()`.

#### Error 2: `... is not a function` (Node.js >= 22.12, including the new minimum, Node 24)

Node.js 22.12+ added the ability to `require()` an ESM module directly, but the interop doesn't unwrap a sole default export the way a CommonJS-targeting bundler would -- `require()` succeeds, but hands back the module's namespace object instead of the function itself:

```javascript
const contentfulExport = require('contentful-export')
// contentfulExport is { default: [Function] }, not a function

contentfulExport(options)
// TypeError: contentfulExport is not a function
```

This is a more confusing failure than `ERR_REQUIRE_ESM`, because `require()` doesn't throw -- the error only shows up later, wherever you try to call the result as a function. If you landed here searching that `TypeError`, this is why.

### How to fix it

**Preferred: switch to `import`.**

```diff
- const contentfulExport = require('contentful-export')
+ import contentfulExport from 'contentful-export'
```

If your project is still CommonJS-only and can't switch yet, Node's `require(esm)` interop (Node.js >= 22.12) does let you reach the default export explicitly, as a stopgap:

```javascript
const { default: contentfulExport } = require('contentful-export')
```

**If you can't upgrade Node.js past 22 yet**, pin to the last major version that still ships CommonJS and supports Node 22 (see the [releases page](https://github.com/contentful/contentful-export/releases) for the last pre-breaking-change version).

### Why

- Shipping a real ESM build (not just CommonJS/ESM interop) was added in a prior release; this release finishes that migration by dropping the CommonJS build entirely rather than maintaining both indefinitely.
- The Node 24 floor keeps the supported range aligned with current LTS and avoids straddling the Node 22.0-22.11 / 22.12+ split in `require(esm)` behavior described above.
