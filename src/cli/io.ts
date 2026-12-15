export type Io = {
  log(line: string): void
  ask(question: string): Promise<string>
  run(command: string): Promise<number>
  isTTY: boolean
  yes: boolean
  install: boolean
}
