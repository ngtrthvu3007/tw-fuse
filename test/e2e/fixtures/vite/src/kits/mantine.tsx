import { Button, Card, Checkbox, Collapse, Modal, Select, Table, TextInput, useMantineColorScheme, useMantineTheme } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { OPTIONS, ROWS, type Kit } from './types'

const NAMES = ['xs', 'sm', 'md', 'lg', 'xl'] as const

export const kit: Kit = {
  Motion: ({ id, open }) => <Collapse id={id} expanded={open}>Body</Collapse>,
  Breakpoints: function Breakpoints({ id }) {
    const { breakpoints } = useMantineTheme()
    const reached = NAMES.map(name => useMediaQuery(`(min-width: ${breakpoints[name]})`))
    return <output id={id}>{NAMES.filter((_, i) => reached[i]).join(' ')}</output>
  },
  ModeValue: function ModeValue({ id }) {
    return <output id={id} data-value={useMantineColorScheme().colorScheme} />
  },
  TextButton: ({ id, children }) => <Button id={id} variant="subtle">{children}</Button>,
  Card: ({ id, children }) => <Card id={id} withBorder>{children}</Card>,
  Button: ({ id, variant = 'primary', className, children }) => (
    <Button id={id} className={className} variant={variant === 'secondary' ? 'default' : 'filled'} color={variant === 'danger' ? 'danger' : undefined}>{children}</Button>
  ),
  Input: ({ id, invalid, disabled }) => <TextInput id={id} placeholder="Name" error={invalid} disabled={disabled} />,
  Checkbox: ({ id }) => <Checkbox id={id} label="Agree" />,
  Select: ({ id, open }) => <Select id={id} data={OPTIONS} dropdownOpened={open} placeholder="Pick" w={200} />,
  Modal: ({ id, open, onClose, children }) => <Modal className={id} opened={open} onClose={onClose} title="Modal">{children}</Modal>,
  Table: ({ id }) => (
    <Table id={id} withTableBorder>
      <Table.Thead><Table.Tr><Table.Th>Name</Table.Th><Table.Th ta="right">Amount</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{ROWS.map(r => <Table.Tr key={r.key}><Table.Td>{r.name}</Table.Td><Table.Td ta="right">{r.amount}</Table.Td></Table.Tr>)}</Table.Tbody>
    </Table>
  ),
}
