/**
 * Xerobi Speed Test: free and public, no account needed.
 *
 * @example
 * ```ts
 * import { runSpeedTest } from 'xerobi/speed'
 *
 * const { summary } = await runSpeedTest()
 * console.log(summary.download) // bits per second
 * ```
 *
 * @packageDocumentation
 */
export * from './endpoints.ts'
export * from './run.ts'
export type * from './types.ts'
