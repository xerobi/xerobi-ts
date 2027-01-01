/**
 * The whole Xerobi ecosystem in one package.
 *
 * Import a service from its own entry point (`xerobi/speed`) or as a namespace from here.
 * Both are tree-shakeable.
 *
 * @example
 * ```ts
 * import { speed } from 'xerobi'
 *
 * const { summary } = await speed.runSpeedTest()
 * ```
 *
 * @packageDocumentation
 */
export * from '@xerobi/core'
export * as speed from 'xerobi/speed'
