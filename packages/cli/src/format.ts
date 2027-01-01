import type { Analysis } from '@xerobi/speed'
import pc from 'picocolors'

/** Removes control characters, so server text cannot inject terminal escape sequences. */
export const clean = (value: unknown): string =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping them is the point
  String(value ?? 'unknown').replace(/[\u0000-\u001f\u007f-\u009f]/g, '')

/** Formats bits per second, for example `94.2 Mbps`. */
export const bitrate = (bps: number | undefined): string => {
  if (bps === undefined) return 'n/a'
  if (bps >= 1e9) return `${(bps / 1e9).toFixed(2)} Gbps`
  if (bps >= 1e6) return `${(bps / 1e6).toFixed(1)} Mbps`
  return `${(bps / 1e3).toFixed(0)} Kbps`
}

/** Formats milliseconds. */
export const millis = (value: number | undefined): string =>
  value === undefined ? 'n/a' : `${value.toFixed(1)} ms`

/** Aligns `[label, value]` rows. */
export const table = (rows: [string, string][]): string => {
  const width = Math.max(...rows.map(([label]) => label.length))
  return rows.map(([label, value]) => `${pc.dim(label.padEnd(width))}  ${value}`).join('\n')
}

/** Human-readable summary of a speed test. */
export const report = ({ summary, scores }: Analysis, id?: string): string => {
  const rows: [string, string][] = [
    ['Download', pc.green(bitrate(summary.download))],
    ['Upload', pc.magenta(bitrate(summary.upload))],
    ['Latency', millis(summary.latency)],
    ['Jitter', millis(summary.jitter)],
    ['Latency (downloading)', millis(summary.downLoadedLatency)],
    ['Latency (uploading)', millis(summary.upLoadedLatency)],
  ]
  if (summary.packetLoss !== undefined) {
    rows.push(['Packet loss', `${(summary.packetLoss * 100).toFixed(2)} %`])
  }
  for (const [label, score] of [
    ['Streaming', scores.streaming],
    ['Gaming', scores.gaming],
    ['Video calls', scores.rtc],
  ] as const) {
    if (score) rows.push([label, clean(score.classificationName)])
  }
  if (id) rows.push(['Result ID', pc.cyan(clean(id))])
  return table(rows)
}
