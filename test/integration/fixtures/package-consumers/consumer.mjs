// Smoke-tests that a real ESM consumer can import the installed package.
// Runs as a separate `node` process against a tarball-installed copy of
// contentful-export (see ../../package-resolution.test.js), so this file is
// never loaded by Jest directly.
import nock from 'nock'
import contentfulExport from 'contentful-export'

nock('https://api.contentful.com')
  .get(/.*/)
  .reply(401, { message: 'Unauthorized' })
  .persist()

if (typeof contentfulExport !== 'function') {
  console.error(`import default export was not a function, got: ${typeof contentfulExport}`)
  process.exit(1)
}

try {
  await contentfulExport({ spaceId: 'x', managementToken: 'x', saveFile: false })
  console.error('expected the export to fail against a stubbed 401 response, but it resolved')
  process.exit(1)
} catch (err) {
  if (err.name !== 'ContentfulMultiError') {
    console.error('unexpected error:', err)
    process.exit(1)
  }
  console.log('OK')
}
