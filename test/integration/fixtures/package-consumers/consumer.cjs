// Smoke-tests that a real CJS consumer can require() the installed package.
// Runs as a separate `node` process against a tarball-installed copy of
// contentful-export (see ../../package-resolution.test.js), so this file is
// never loaded by Jest directly.
const nock = require('nock')
const contentfulExport = require('contentful-export')

nock('https://api.contentful.com')
  .get(/.*/)
  .reply(401, { message: 'Unauthorized' })
  .persist()

if (typeof contentfulExport !== 'function') {
  console.error(`require('contentful-export') did not return a function, got: ${typeof contentfulExport}`)
  process.exit(1)
}

contentfulExport({ spaceId: 'x', managementToken: 'x', saveFile: false })
  .then(() => {
    console.error('expected the export to fail against a stubbed 401 response, but it resolved')
    process.exit(1)
  })
  .catch((err) => {
    if (err.name !== 'ContentfulMultiError') {
      console.error('unexpected error:', err)
      process.exit(1)
    }
    console.log('OK')
  })
