import { Button, Checkbox, Dialog, Paper, DialogContent, DialogTitle, MenuItem, Select, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material'
import { OPTIONS, ROWS, type Kit } from './types'

export const kit: Kit = {
  TextButton: ({ id, children }) => <Button id={id} variant="text">{children}</Button>,
  Card: ({ id, children }) => <Paper id={id} sx={{ p: 2 }}>{children}</Paper>,
  Button: ({ id, variant = 'primary', className, children }) => (
    <Button id={id} className={className} variant={variant === 'secondary' ? 'outlined' : 'contained'} color={variant === 'danger' ? 'error' : 'primary'}>{children}</Button>
  ),
  Input: ({ id, invalid, disabled }) => <TextField id={id} size="small" placeholder="Name" error={invalid} disabled={disabled} />,
  Checkbox: ({ id }) => <Checkbox id={id} />,
  Select: ({ id, open }) => (
    <Select id={id} open={open} value="" displayEmpty size="small" sx={{ width: 200 }}>
      <MenuItem value=""><em>Pick</em></MenuItem>
      {OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
    </Select>
  ),
  Modal: ({ id, open, onClose, children }) => (
    <Dialog className={id} open={open} onClose={onClose}>
      <DialogTitle>Modal</DialogTitle>
      <DialogContent>{children}</DialogContent>
    </Dialog>
  ),
  Table: ({ id }) => (
    <Table id={id} size="small">
      <TableHead><TableRow><TableCell>Name</TableCell><TableCell align="right">Amount</TableCell></TableRow></TableHead>
      <TableBody>{ROWS.map(r => <TableRow key={r.key}><TableCell>{r.name}</TableCell><TableCell align="right">{r.amount}</TableCell></TableRow>)}</TableBody>
    </Table>
  ),
}
