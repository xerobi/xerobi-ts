# Tree shaking

The package is marked side-effect free and every operation is a standalone function, so your bundler keeps only what you use.

```ts
import { ping } from 'xerobi/speed' // about 0.6 KB gzipped
import { runSpeedTest } from 'xerobi/speed' // about 1.7 KB gzipped
```

Prefer the subpath import. `import { speed } from 'xerobi'` also shakes in Rollup and Rolldown (Vite), but esbuild keeps the whole namespace.

The CLI and its libraries live in a separate file that library imports never load.
