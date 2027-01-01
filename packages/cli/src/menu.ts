import { cancel, intro, isCancel, outro, select, text } from '@clack/prompts'
import pc from 'picocolors'

const ACTIONS = [
  { value: 'test', label: 'Run a speed test' },
  { value: 'save', label: 'Run a speed test and share the result' },
  { value: 'meta', label: 'Show my connection' },
  { value: 'ping', label: 'Measure latency' },
  { value: 'health', label: 'Check service status' },
  { value: 'result', label: 'Open a saved result' },
] as const

/**
 * Interactive menu, shown when `xerobi` runs in a terminal with no arguments.
 *
 * @returns Arguments for the chosen command, or `undefined` if cancelled.
 */
export async function runMenu(): Promise<string[] | undefined> {
  intro(pc.bold('xerobi'))
  const choice = await select({ message: 'What do you want to do?', options: [...ACTIONS] })
  if (isCancel(choice)) {
    cancel('Cancelled')
    return undefined
  }
  if (choice === 'save') return ['speed', 'test', '--save']
  if (choice === 'result') {
    const id = await text({
      message: 'Result ID',
      validate: (value) => (value ? undefined : 'Enter an ID'),
    })
    if (isCancel(id)) {
      cancel('Cancelled')
      return undefined
    }
    return ['speed', 'result', id]
  }
  outro(`Tip: run ${pc.cyan(`xerobi speed ${choice}`)} to skip this menu`)
  return ['speed', choice]
}
