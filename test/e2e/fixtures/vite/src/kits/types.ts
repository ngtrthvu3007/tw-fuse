import type { ReactElement, ReactNode } from 'react'

// The components the e2e specs measure, with one prop shape for every library
export type Kit = {
  Button(p: { id: string; variant?: 'primary' | 'secondary' | 'danger'; className?: string; children: ReactNode }): ReactElement
  Input(p: { id: string; invalid?: boolean; disabled?: boolean }): ReactElement
  Checkbox(p: { id: string }): ReactElement
  Select(p: { id: string; open: boolean }): ReactElement
  Modal(p: { id: string; open: boolean; onClose(): void; children: ReactNode }): ReactElement
  Table(p: { id: string }): ReactElement
  // a borderless button in the primary colour (antd text, MUI text, Mantine subtle, Chakra ghost)
  TextButton(p: { id: string; children: ReactNode }): ReactElement
  Card(p: { id: string; children: ReactNode }): ReactElement
}

export const OPTIONS = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }]
export const ROWS = [{ key: '1', name: 'Invoice 1', amount: 120 }, { key: '2', name: 'Invoice 2', amount: 80 }]
