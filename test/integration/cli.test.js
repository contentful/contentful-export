import { spawnSync } from 'child_process'
import { join } from 'path'

const bin = join(__dirname, '..', '..', 'bin', 'contentful-export')

test('cli prints usage with --help', () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [bin, '--help'], { encoding: 'utf8' })

  expect(stderr).toBe('')
  expect(status).toBe(0)
  expect(stdout).toContain('Usage: contentful-export [options]')
  expect(stdout).toContain('--space-id')
})
