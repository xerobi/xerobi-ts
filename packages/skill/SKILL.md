---
name: xerobi
description: Use Xerobi services from code or the terminal with the `xerobi` npm package. Use when asked to test internet speed, check latency, or integrate a Xerobi API.
---

# Xerobi

Install with `bun add xerobi`, or run the CLI without installing: `bunx xerobi speed --json`.

## Code

```ts
import { runSpeedTest } from 'xerobi/speed'

const { summary, scores } = await runSpeedTest()
```

`summary.download` and `summary.upload` are bits per second. Latency is in milliseconds.

## CLI

Run `xerobi speed --help`. Pass `--json` for machine-readable output.

A full speed test can transfer hundreds of megabytes. Ask before running it on a metered connection.

Documentation: https://xerobi.github.io/xerobi-ts/
