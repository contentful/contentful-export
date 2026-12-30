import { defineConfig } from 'tsdown'

const entries = ['lib/index.js', 'lib/usageParams.js']
const formats = ['cjs', 'esm']

// One config per entry+format so each output file is a fully self-contained
// bundle with no shared chunks, matching the current single-file-per-module
// dist layout.
export default defineConfig(
  entries.flatMap((entry) =>
    formats.map((format) => ({
      entry: [entry],
      format,
      outDir: `dist/${format}`,
      platform: 'node',
      target: 'node22',
      dts: false,
      clean: false,
      outputOptions: {
        entryFileNames: '[name].js'
      }
    }))
  )
)
