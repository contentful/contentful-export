// Smoke-tests that a real ESM consumer can import the installed package
// and get the expected default-export shape. Runs as a separate `node`
// process against a tarball-installed copy of contentful-export (see
// ../../package-resolution.test.js), so this file is never loaded by Jest
// directly, and no network call is made here.
import contentfulExport from 'contentful-export'

if (typeof contentfulExport !== 'function') {
  console.error(`import default export was not a function, got: ${typeof contentfulExport}`)
  process.exit(1)
}

console.log('OK')
