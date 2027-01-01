# Speed Test

Free and public. Import from `xerobi/speed`.

## Full test

```ts
import { runSpeedTest } from 'xerobi/speed'

const controller = new AbortController()
const { summary, scores, id, samples } = await runSpeedTest({
  save: true, // store it and get a shareable id
  client: { platform: 'web', appVersion: '1.0.0' },
  signal: controller.signal,
  onProgress: (p) => {
    if (p.phase === 'download' || p.phase === 'upload') console.log(p.phase, p.bps)
  },
})
```

Bandwidth is in bits per second and latency in milliseconds.

::: warning Data usage
A full run can transfer hundreds of megabytes on a fast connection.
:::

The test follows the server's plan from `config()` and scoring happens on the server. Transfers are timed with wall-clock time, so numbers can differ somewhat from other speed tests. Packet loss is not measured, because it needs WebRTC. Use `turnCredentials()` and `analyze()` to add it yourself.

## Single operations

| Function             | Endpoint                         |
| -------------------- | -------------------------------- |
| `health()`           | `GET /speed/v1/health`           |
| `meta()`             | `GET /speed/v1/meta`             |
| `config()`           | `GET /speed/v1/config`           |
| `ping()`             | `GET /speed/v1/ping`             |
| `download(bytes)`    | `GET /speed/v1/download`         |
| `upload(body)`       | `POST /speed/v1/upload`          |
| `turnCredentials()`  | `GET /speed/v1/turn-credentials` |
| `analyze(samples)`   | `POST /speed/v1/analyze`         |
| `createResult(data)` | `POST /speed/v1/results`         |
| `getResult(id)`      | `GET /speed/v1/results/{id}`     |

All types are exported, and each function is documented in your editor.
