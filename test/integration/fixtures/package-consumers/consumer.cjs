// Confirms CJS support is actually gone, in the way it's actually gone.
// On Node >= 22.12 (the floor this package requires), require()-ing an ESM
// package doesn't throw ERR_REQUIRE_ESM -- it succeeds, but hands back the
// module's namespace object instead of the unwrapped default export. This
// documents that failure mode as intentional (see MIGRATION.md) rather than
// letting it regress silently. Runs as a separate `node` process against a
// tarball-installed copy of contentful-export (see
// ../../package-resolution.test.js), so this file is never loaded by Jest
// directly, and no network call is made here.
const contentfulExport = require('contentful-export')

if (typeof contentfulExport === 'function') {
  console.error('UNEXPECTED: require() returned a function directly -- did CJS support come back?')
  process.exit(1)
}

if (typeof contentfulExport.default !== 'function') {
  console.error(`UNEXPECTED SHAPE: require() returned neither a function nor { default: function }, got keys: ${Object.keys(contentfulExport)}`)
  process.exit(1)
}

console.log('OK')
