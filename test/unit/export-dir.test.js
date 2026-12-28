import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

import { mockGetSpaceData } from './mocks/get-space-data'

import getSpaceData from '../../lib/tasks/get-space-data'
import runContentfulExport from '../../lib/index'

jest.mock('../../lib/tasks/init-client')
jest.mock('../../lib/tasks/get-space-data', () => jest.fn(mockGetSpaceData))

let tmpRoot

beforeEach(() => {
  tmpRoot = mkdtempSync(join(tmpdir(), 'contentful-export-'))
  jest.spyOn(global.console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  rmSync(tmpRoot, { recursive: true, force: true })
  global.console.log.mockRestore()
})

test('Creates a missing export directory before writing the export file', async () => {
  const exportDir = join(tmpRoot, 'does', 'not', 'exist')

  await runContentfulExport({
    spaceId: 'someSpaceId',
    managementToken: 'someManagementToken',
    exportDir,
    contentFile: 'export.json',
    useVerboseRenderer: true
  })

  const exportFile = join(exportDir, 'export.json')
  expect(existsSync(exportFile)).toBe(true)
  expect(JSON.parse(readFileSync(exportFile, 'utf8')).assets).toHaveLength(2)
})

test('Creates a missing export directory before writing the error log', async () => {
  const exportDir = join(tmpRoot, 'does', 'not', 'exist')
  getSpaceData.mockImplementationOnce(() => {
    throw new Error('fetch failed')
  })
  jest.spyOn(global.console, 'error').mockImplementation(() => {})

  await expect(runContentfulExport({
    spaceId: 'someSpaceId',
    managementToken: 'someManagementToken',
    exportDir,
    useVerboseRenderer: true
  })).rejects.toThrow('Errors occured')

  const logs = readdirSync(exportDir).filter((name) => name.includes('error-log'))
  expect(logs).toHaveLength(1)
  global.console.error.mockRestore()
})
