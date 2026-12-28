import { execFileSync } from 'child_process'
import { mkdtempSync, rmSync, copyFileSync, writeFileSync, mkdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

// Unlike the other integration tests, which import dist/cjs/index directly
// by relative path, this one verifies the thing a real external consumer
// actually depends on: that package.json's exports/main/module wiring
// resolves correctly for both require() and import. It installs the built
// package from a real npm tarball into throwaway apps and runs a separate
// `node` process against it, so module resolution is never short-circuited
// by Jest's own module system. This only checks that the package loads and
// has the right default-export shape — it does not invoke an export or make
// any network call; real export behavior is covered by the other
// integration tests in this directory.

jest.setTimeout(60000)

const repoRoot = join(__dirname, '..', '..')
const fixturesDir = join(__dirname, 'fixtures', 'package-consumers')

let scratchDir
let tarballPath

beforeAll(() => {
  scratchDir = mkdtempSync(join(tmpdir(), 'contentful-export-pkg-'))
  const tarballName = execFileSync(
    'npm', ['pack', '--silent', '--pack-destination', scratchDir],
    { cwd: repoRoot, encoding: 'utf8' }
  ).trim()
  tarballPath = join(scratchDir, tarballName)
})

afterAll(() => {
  rmSync(scratchDir, { recursive: true, force: true })
})

function installConsumerApp (name) {
  const appDir = join(scratchDir, name)
  mkdirSync(appDir, { recursive: true })
  writeFileSync(join(appDir, 'package.json'), JSON.stringify({ name, private: true, version: '1.0.0' }))
  execFileSync('npm', ['install', tarballPath, '--no-audit', '--no-fund'], { cwd: appDir, stdio: 'ignore' })
  return appDir
}

function runConsumerScript (appDir, fixtureFileName) {
  const scriptPath = join(appDir, fixtureFileName)
  copyFileSync(join(fixturesDir, fixtureFileName), scriptPath)
  return execFileSync('node', [scriptPath], { cwd: appDir, encoding: 'utf8' })
}

test('a CJS consumer can require() the published package', () => {
  const appDir = installConsumerApp('cjs-app')
  const output = runConsumerScript(appDir, 'consumer.cjs')
  expect(output).toContain('OK')
})

test('an ESM consumer can import the published package', () => {
  const appDir = installConsumerApp('esm-app')
  const output = runConsumerScript(appDir, 'consumer.mjs')
  expect(output).toContain('OK')
})
