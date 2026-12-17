import { Button, Card, Checkbox, Input, Modal, Select, Table } from 'antd'
import { OPTIONS, ROWS, type Kit } from './types'

export const kit: Kit = {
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
