import { Button, Card, Checkbox, Collapse, Grid, Input, Modal, Select, Table, theme } from 'antd'
import { OPTIONS, ROWS, type Kit } from './types'

export const kit: Kit = {
  Motion: ({ id, open }) => <div id={id}><Collapse activeKey={open ? ['a'] : []} items={[{ key: 'a', label: 'Panel', children: 'Body', showArrow: false }]} /></div>,
  Breakpoints: function Breakpoints({ id }) {
    const screens = Grid.useBreakpoint()
    // xs is antd's "below sm"
    const names = ['sm', 'md', 'lg', 'xl', 'xxl', 'xxxl'] as const
    return <output id={id}>{names.filter(name => screens[name]).join(' ')}</output>
  },
  ModeValue: function ModeValue({ id }) {
    return <output id={id} data-value={theme.useToken().token.colorBgBase === '#000' ? 'dark' : 'light'} />
  },
  TextButton: ({ id, children }) => <Button id={id} color="primary" variant="text">{children}</Button>,
  Card: ({ id, children }) => <Card id={id}>{children}</Card>,
  Button: ({ id, variant = 'primary', className, children }) => (
    <Button id={id} className={className} type={variant === 'secondary' ? 'default' : 'primary'} danger={variant === 'danger'}>{children}</Button>
  ),
  Input: ({ id, invalid, disabled }) => <Input id={id} status={invalid ? 'error' : undefined} disabled={disabled} placeholder="Name" />,
  Checkbox: ({ id }) => <Checkbox id={id}>Agree</Checkbox>,
  Select: ({ id, open }) => <Select id={id} open={open} options={OPTIONS} placeholder="Pick" style={{ width: 200 }} />,
  Modal: ({ id, open, onClose, children }) => (
    <Modal open={open} onCancel={onClose} footer={null} title="Modal" rootClassName={id}>{children}</Modal>
  ),
  Table: ({ id }) => (
    <Table id={id} pagination={false} size="small" dataSource={ROWS}
      columns={[{ title: 'Name', dataIndex: 'name' }, { title: 'Amount', dataIndex: 'amount', align: 'right' }]} />
  ),
}
