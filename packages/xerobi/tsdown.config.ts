import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/speed.ts', 'src/core.ts', 'src/cli.ts'],
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  fixedExtension: false,
  clean: true,
  minify: true,
  dts: { oxc: {} },
  deps: {
    // Everything is inlined, so the published package has no runtime dependencies.
    alwaysBundle: [/^(?!node:|xerobi\/)/],
    // 'xerobi/speed' stays a real re-export, so bundlers can tree-shake the namespace.
    neverBundle: [/^node:/, /^xerobi\//],
    onlyBundle: false,
  },
})
