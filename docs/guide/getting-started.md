# Getting started

```sh
bun add xerobi   # or: npm install xerobi
```

```ts
import { runSpeedTest } from 'xerobi/speed'

const { summary } = await runSpeedTest()
console.log(`${(summary.download ?? 0) / 1e6} Mbps down`)
```

No key or account is needed for the Speed Test.

## Entry points

| Import         | Contents                                                    |
| -------------- | ----------------------------------------------------------- |
| `xerobi`       | Errors, defaults, and each service as a namespace (`speed`) |
| `xerobi/speed` | Speed Test                                                  |
| `xerobi/core`  | Shared transport and errors                                 |

More services get their own entry point as they are released.

## Requirements

The package is ES modules only. Node.js 22.12 or newer, or any modern browser, Bun, Deno or edge runtime with `fetch` and `AbortSignal.any`.

## Without installing

```sh
bunx xerobi speed   # or: npx xerobi speed
```
