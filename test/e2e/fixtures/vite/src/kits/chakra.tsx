import { useMemo } from 'react'
import { Button, Card, Checkbox, Collapsible, Dialog, Input, Portal, Select, Table, createListCollection, useBreakpointValue } from '@chakra-ui/react'
import { OPTIONS, ROWS, type Kit } from './types'

function ChakraSelect({ open }: { id: string; open: boolean }) {
  const collection = useMemo(() => createListCollection({ items: OPTIONS }), [])
  return (
    <Select.Root collection={collection} open={open} width="200px" size="sm">
      <Select.HiddenSelect />
      <Select.Control>
        <Select.Trigger><Select.ValueText placeholder="Pick" /></Select.Trigger>
      </Select.Control>
      {/* inside a dialog the list is not portalled: dialog and select share Chakra's layer-index stacking otherwise */}
      <Select.Positioner>
        <Select.Content>
          {collection.items.map(item => <Select.Item key={item.value} item={item}>{item.label}</Select.Item>)}
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  )
}

export const kit: Kit = {
  Motion: ({ id, open }) => <Collapsible.Root open={open}><Collapsible.Content id={id}>Body</Collapsible.Content></Collapsible.Root>,
  Breakpoints: function Breakpoints({ id }) {
    const reached = useBreakpointValue({ base: '', sm: 'sm', md: 'sm md', lg: 'sm md lg', xl: 'sm md lg xl', '2xl': 'sm md lg xl 2xl' })
    return <output id={id}>{reached}</output>
  },
  TextButton: ({ id, children }) => <Button id={id} variant="ghost" colorPalette="primary">{children}</Button>,
  Card: ({ id, children }) => <Card.Root id={id}><Card.Body>{children}</Card.Body></Card.Root>,
  Button: ({ id, variant = 'primary', className, children }) => (
    <Button id={id} className={className} variant={variant === 'secondary' ? 'outline' : 'solid'} colorPalette={variant === 'danger' ? 'danger' : undefined}>{children}</Button>
  ),
  Input: ({ id, invalid, disabled }) => <Input id={id} placeholder="Name" aria-invalid={invalid || undefined} disabled={disabled} width="200px" />,
  Checkbox: ({ id }) => <Checkbox.Root><Checkbox.HiddenInput /><Checkbox.Control id={id} /></Checkbox.Root>,
  Select: ChakraSelect,
  Modal: ({ id, open, onClose, children }) => (
    <Dialog.Root open={open} onOpenChange={e => { if (!e.open) onClose() }}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content className={id}>
            <Dialog.Header><Dialog.Title>Modal</Dialog.Title></Dialog.Header>
            <Dialog.Body>{children}</Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  ),
  Table: ({ id }) => (
    <Table.Root id={id} size="sm">
      <Table.Header><Table.Row><Table.ColumnHeader>Name</Table.ColumnHeader><Table.ColumnHeader textAlign="end">Amount</Table.ColumnHeader></Table.Row></Table.Header>
      <Table.Body>{ROWS.map(r => <Table.Row key={r.key}><Table.Cell>{r.name}</Table.Cell><Table.Cell textAlign="end">{r.amount}</Table.Cell></Table.Row>)}</Table.Body>
    </Table.Root>
  ),
}
