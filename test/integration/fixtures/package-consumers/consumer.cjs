// Smoke-tests that a real CJS consumer can require() the installed package
// and get the expected default-export shape. Runs as a separate `node`
// process against a tarball-installed copy of contentful-export (see
// ../../package-resolution.test.js), so this file is never loaded by Jest
// directly, and no network call is made here.
const contentfulExport = require('contentful-export')

if (typeof contentfulExport !== 'function') {
  console.error(`require('contentful-export') did not return a function, got: ${typeof contentfulExport}`)
  process.exit(1)
}

console.log('OK')
