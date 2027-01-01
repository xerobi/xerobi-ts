/** Response of {@link health}. */
export interface Health {
  status: 'ok'
  version: string
  time: string
}

/** Response of {@link upload}. */
export interface UploadResult {
  /** Bytes the server received. */
  received: number
}

/** Geographic position of a client or server. Unknown values are `null`. */
export interface Location {
  city: string | null
  country: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
}

/** IP protocol version. */
export type IpVersion = 4 | 6 | null

/** Response of {@link meta}: who you are and which data center you reached. */
export interface Meta {
  requestId: string
  /** ISO 8601. */
  timestamp: string
  client: Location & {
    ip: string | null
    ipVersion: IpVersion
    asn: number | null
    asOrganization: string | null
    timezone: string | null
    httpProtocol: string | null
    tlsVersion: string | null
    tcpRttMs: number | null
  }
  server: Location & {
    /** IATA code of the data center, for example `DAC`. */
    colo: string | null
  }
}

/** One step of the recommended test plan. */
export type MeasurementStep =
  | { type: 'latency'; numPackets: number }
  | { type: 'download' | 'upload'; bytes: number; count: number; bypassMinDuration?: boolean }
  | {
      type: 'packetLoss'
      numPackets: number
      batchSize: number
      batchWaitTime: number
      responsesWaitTime: number
      connectionTimeout: number
    }

/** Response of {@link config}: the test plan followed by {@link runSpeedTest}. */
export interface TestConfig {
  version: 1
  baseUrl: string
  endpoints: {
    latency: string
    download: string
    upload: string
    meta: string
    analyze: string
    results: string | null
    turnCredentials: string | null
  }
  measurements: MeasurementStep[]
  loadedLatency: {
    download: boolean
    upload: boolean
    throttleMs: number
    maxPoints: number
    minRequestDurationMs: number
    pingIntervalMs: number
  }
  calculation: {
    latencyPercentile: number
    bandwidthPercentile: number
    bandwidthMinRequestDurationMs: number
    finishRequestDurationMs: number
  }
  limits: { maxDownloadBytes: number; maxUploadBytes: number }
  packetLossEnabled: boolean
}

/** Short-lived TURN credentials for a WebRTC packet loss test. */
export interface TurnCredentials {
  username: string
  credential: string
  server: string
  urls: string[]
  ttl: number
}

/** One timed transfer. */
export interface Timing {
  /** Bits per second. */
  bps: number
  durationMs: number
}

/** All transfers of one payload size. */
export interface BandwidthBucket {
  /** Payload size of each request. */
  bytes: number
  /** At most 100 entries. */
  timings: Timing[]
  /** Pings taken while the transfers ran, in ms. At most 2000 entries. */
  loadedLatency?: number[]
}

/** Raw samples sent to {@link analyze} and {@link createResult}. */
export interface Samples {
  /** Idle pings in ms. At most 2000 entries. */
  latency?: number[]
  /** At most 20 buckets. */
  download?: BandwidthBucket[]
  /** At most 20 buckets. */
  upload?: BandwidthBucket[]
  packetLoss?: { sent: number; received: number }
}

/** Body of {@link createResult}. */
export interface CreateResult extends Samples {
  client?: {
    platform?: 'web' | 'flutter' | 'api' | 'other'
    /** At most 32 characters. */
    appVersion?: string
  }
}

/** Headline numbers. Bandwidth is in bits/s, latency and jitter in ms. */
export interface Summary {
  download?: number
  upload?: number
  latency?: number
  jitter?: number
  downLoadedLatency?: number
  downLoadedJitter?: number
  upLoadedLatency?: number
  upLoadedJitter?: number
  /** Ratio from 0 to 1. */
  packetLoss?: number
}

/** Quality rating for one activity. */
export interface Score {
  points: number
  /** 0 (bad) to 4 (great). */
  classificationIdx: number
  classificationName: 'bad' | 'poor' | 'average' | 'good' | 'great'
}

/** Ratings per activity. `rtc` means video calls. */
export interface Scores {
  streaming?: Score
  gaming?: Score
  rtc?: Score
}

/** Response of {@link analyze}. */
export interface Analysis {
  summary: Summary
  scores: Scores
}

/** A shareable result saved on the server. The client IP is never stored. */
export interface StoredResult extends Analysis {
  id: string
  createdAt: string
  expiresAt: string
  platform: string
  network: {
    asn: number | null
    asOrganization: string | null
    country: string | null
    city: string | null
    ipVersion: IpVersion
  }
  server: { colo: string | null; city: string | null }
}
