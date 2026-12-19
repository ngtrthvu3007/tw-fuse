export type Io = {
  log(line: string): void
  ask(question: string): Promise<string>
  /** picks one of choices with the arrow keys; null when cancelled */
  select(question: string, choices: string[], initial?: number): Promise<string | null>
  run(command: string): Promise<number>
  isTTY: boolean
  yes: boolean
  install: boolean
}
