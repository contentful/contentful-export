import { defineConfig } from 'tsdown'

const entries = ['lib/index.js', 'lib/usageParams.js']

// One config per entry so each output file is a fully self-contained bundle
// with no shared chunks, matching the current single-file-per-module dist
// layout. ESM only -- this package no longer ships a CJS build.
export default defineConfig(
  entries.map((entry) => ({
    entry: [entry],
    format: 'esm',
    outDir: 'dist',
    platform: 'node',
    target: 'node24',
    dts: false,
    clean: false,
    outputOptions: {
      entryFileNames: '[name].js'
    }
  }))
)
