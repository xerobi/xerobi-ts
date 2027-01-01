# Configuration and errors

## Options

Every function takes an optional options object.

| Option      | Default                                | Purpose                                  |
| ----------- | -------------------------------------- | ---------------------------------------- |
| `baseUrl`   | `https://api.xerobi.com`               | API origin                               |
| `fetch`     | `globalThis.fetch`                     | Custom transport                         |
| `headers`   | none                                   | Extra request headers                    |
| `signal`    | none                                   | Cancellation                             |
| `timeoutMs` | `30000` (none for download and upload) | Per-request timeout, `0` disables it     |
| `token`     | none                                   | Access token or a function returning one |

Share settings by passing the same object:

```ts
import { health, meta } from 'xerobi/speed'

const options = { baseUrl: 'http://localhost:8787', timeoutMs: 5000 }
await health(options)
await meta(options)
```

## Authentication

Public services need none. Services behind sign-in will accept an OAuth 2.0 access token in `token`. Built-in sign-in is not part of this release.

## Errors

```ts
import { XerobiApiError, XerobiNetworkError } from 'xerobi'
import { getResult } from 'xerobi/speed'

try {
  await getResult('01JC9Z3Q8K4X7M2N5P6R8T0VWY')
} catch (error) {
  if (error instanceof XerobiApiError) console.error(error.status, error.code, error.requestId)
  else if (error instanceof XerobiNetworkError) console.error('Offline or unreachable', error.cause)
  else throw error
}
```

If you abort with `signal`, the call rejects with your abort reason.
