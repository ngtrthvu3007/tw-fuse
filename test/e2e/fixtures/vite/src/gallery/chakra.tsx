import {
  Accordion, ActionBar, Alert, Avatar, Badge, Blockquote, Breadcrumb, Button, ButtonGroup, Card, Checkbox, CheckboxCard, Checkmark, Clipboard, CloseButton, Code, Collapsible, ColorPicker,
  ColorSwatch, Combobox, Command, DataList, DateInput, DatePicker, Dialog, Drawer, Editable, Em, EmptyState, Field, Fieldset, FileUpload, Heading, Highlight, HoverCard, IconButton, Input,
  InputAddon, InputGroup, Kbd, Link, List, Listbox, Loader, Mark, Menu, NativeSelect, NumberInput, Pagination, PinInput, Popover, Portal, Progress, ProgressCircle,
  QrCode, Quote, RadioCard, RadioGroup, Radiomark, RatingGroup, SegmentGroup, Select, Separator, Skeleton, Slider, Spinner, Stat, Status, Steps, Switch, Table, Tabs, Tag, TagsInput, Text, Textarea,
  Timeline, Toast, Toaster, Toggle, Tooltip, TreeView, createListCollection, createToaster, createTreeCollection, parseColor, parseDate,
} from '@chakra-ui/react'
import { useEffect, type ReactNode } from 'react'
import { ROLES, noop, type Gallery } from './types'

const ITEMS = createListCollection({ items: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma', disabled: true }] })
const TREE = createTreeCollection<{ id: string; name: string; children?: { id: string; name: string }[] }>({
  nodeToValue: node => node.id, nodeToString: node => node.name,
  rootNode: { id: 'root', name: '', children: [{ id: 'p', name: 'Parent', children: [{ id: 'c', name: 'Child' }] } as { id: string; name: string }, { id: 'o', name: 'Other' }] },
})
const STATUS = ['info', 'warning', 'success', 'error', 'neutral'] as const
const PALETTES = [...ROLES, 'gray'] as const
const toaster = createToaster({ placement: 'bottom-end', overlap: false })

function Toasts() {
  useEffect(() => {
    // the Toaster listens one tick after it mounts
    const timer = setTimeout(() => {
      for (const type of ['success', 'error', 'warning', 'info', 'loading']) {
        toaster.create({ title: type, description: 'Description', type, duration: 1e6, action: { label: 'Undo', onClick: noop } })
      }
    })
    return () => clearTimeout(timer)
  }, [])
  return <Toaster toaster={toaster}>{toast => <Toast.Root><Toast.Indicator /><Toast.Title>{toast.title}</Toast.Title><Toast.Description>{toast.description}</Toast.Description><Toast.ActionTrigger>{toast.action?.label}</Toast.ActionTrigger><Toast.CloseTrigger /></Toast.Root>}</Toaster>
}

const SelectBox = ({ open, variant = 'outline', invalid }: { open?: boolean; variant?: 'outline' | 'subtle'; invalid?: boolean }) => (
  <Select.Root collection={ITEMS} open={open} defaultValue={open ? ['a'] : undefined} variant={variant} invalid={invalid} width="200px">
    <Select.HiddenSelect /><Select.Label>Select</Select.Label>
    <Select.Control><Select.Trigger><Select.ValueText placeholder="Pick" /></Select.Trigger><Select.IndicatorGroup><Select.Indicator /></Select.IndicatorGroup></Select.Control>
    <Portal><Select.Positioner><Select.Content><Select.ItemGroup><Select.ItemGroupLabel>Group</Select.ItemGroupLabel>{ITEMS.items.map(item => <Select.Item key={item.value} item={item}>{item.label}<Select.ItemIndicator /></Select.Item>)}</Select.ItemGroup></Select.Content></Select.Positioner></Portal>
  </Select.Root>
)
const CheckBox = ({ children, ...props }: Checkbox.RootProps) => <Checkbox.Root {...props}><Checkbox.HiddenInput /><Checkbox.Control /><Checkbox.Label>{children as ReactNode}</Checkbox.Label></Checkbox.Root>
const Toggler = ({ children, ...props }: Switch.RootProps) => <Switch.Root {...props}><Switch.HiddenInput /><Switch.Control><Switch.Thumb /></Switch.Control><Switch.Label>{children as ReactNode}</Switch.Label></Switch.Root>

export const gallery: Gallery = {
  inline: {
    Accordion: (['outline', 'subtle', 'enclosed'] as const).map(variant => <Accordion.Root key={variant} variant={variant} defaultValue={['a']} width="200px"><Accordion.Item value="a"><Accordion.ItemTrigger>Open<Accordion.ItemIndicator /></Accordion.ItemTrigger><Accordion.ItemContent><Accordion.ItemBody>Body</Accordion.ItemBody></Accordion.ItemContent></Accordion.Item></Accordion.Root>),
    Alert: STATUS.flatMap(status => (['subtle', 'surface', 'outline', 'solid'] as const).map(variant => <Alert.Root key={status + variant} status={status} variant={variant} width="220px"><Alert.Indicator /><Alert.Content><Alert.Title>{status}</Alert.Title><Alert.Description>{variant}</Alert.Description></Alert.Content></Alert.Root>)),
    Avatar: PALETTES.flatMap(colorPalette => (['subtle', 'solid', 'outline'] as const).map(variant => <Avatar.Root key={colorPalette + variant} colorPalette={colorPalette} variant={variant}><Avatar.Fallback name="A B" /></Avatar.Root>)),
    Badge: PALETTES.flatMap(colorPalette => (['subtle', 'solid', 'outline', 'surface'] as const).map(variant => <Badge key={colorPalette + variant} colorPalette={colorPalette} variant={variant}>{colorPalette}</Badge>)),
    Blockquote: (['subtle', 'solid'] as const).map(variant => <Blockquote.Root key={variant} variant={variant}><Blockquote.Content>Quote</Blockquote.Content><Blockquote.Caption>Caption</Blockquote.Caption></Blockquote.Root>),
    Breadcrumb: <Breadcrumb.Root><Breadcrumb.List><Breadcrumb.Item><Breadcrumb.Link href="#">Home</Breadcrumb.Link></Breadcrumb.Item><Breadcrumb.Separator /><Breadcrumb.Item><Breadcrumb.CurrentLink>Here</Breadcrumb.CurrentLink></Breadcrumb.Item></Breadcrumb.List></Breadcrumb.Root>,
    Button: <>{PALETTES.flatMap(colorPalette => (['solid', 'subtle', 'surface', 'outline', 'ghost', 'plain'] as const).map(variant => <Button key={colorPalette + variant} colorPalette={colorPalette} variant={variant}>{colorPalette} {variant}</Button>))}{(['solid', 'subtle', 'surface', 'outline', 'ghost', 'plain'] as const).map(variant => <Button key={`${variant}-off`} variant={variant} disabled>Disabled</Button>)}<ButtonGroup attached><Button>One</Button><IconButton aria-label="two">2</IconButton></ButtonGroup></>,
    Card: (['elevated', 'outline', 'subtle'] as const).map(variant => <Card.Root key={variant} variant={variant}><Card.Header><Card.Title>Card</Card.Title><Card.Description>Description</Card.Description></Card.Header><Card.Body>Body</Card.Body></Card.Root>),
    Checkbox: <>{(['outline', 'solid', 'subtle'] as const).flatMap(variant => [<CheckBox key={variant} variant={variant}>Off</CheckBox>, <CheckBox key={`${variant}-on`} variant={variant} checked>On</CheckBox>])}<CheckBox invalid>Wrong</CheckBox><CheckBox disabled>Disabled</CheckBox><CheckboxCard.Root defaultChecked><CheckboxCard.HiddenInput /><CheckboxCard.Control><CheckboxCard.Content><CheckboxCard.Label>Card</CheckboxCard.Label><CheckboxCard.Description>Description</CheckboxCard.Description></CheckboxCard.Content><CheckboxCard.Indicator /></CheckboxCard.Control></CheckboxCard.Root></>,
    Clipboard: <Clipboard.Root value="text"><Clipboard.Label>Copy</Clipboard.Label><Clipboard.Trigger>Copy it</Clipboard.Trigger></Clipboard.Root>,
    CloseButton: <CloseButton />,
    Code: <>{(['subtle', 'solid', 'outline', 'surface'] as const).map(variant => <Code key={variant} variant={variant}>code</Code>)}<Kbd>Ctrl</Kbd><Em>em</Em><Quote>quote</Quote><Mark>Mark</Mark><Mark variant="solid">Solid</Mark><Highlight query="this">Find this</Highlight></>,
    Collapsible: <Collapsible.Root open><Collapsible.Trigger>Toggle</Collapsible.Trigger><Collapsible.Content>Content</Collapsible.Content></Collapsible.Root>,
    ColorPicker: <><ColorPicker.Root defaultValue={parseColor('#eb5e41')}><ColorPicker.HiddenInput /><ColorPicker.Label>Colour</ColorPicker.Label><ColorPicker.Control><ColorPicker.Input /><ColorPicker.Trigger /></ColorPicker.Control></ColorPicker.Root><ColorSwatch value="#fa0" /></>,
    Combobox: <Combobox.Root collection={ITEMS} width="200px"><Combobox.Label>Combobox</Combobox.Label><Combobox.Control><Combobox.Input placeholder="Type" /><Combobox.IndicatorGroup><Combobox.ClearTrigger /><Combobox.Trigger /></Combobox.IndicatorGroup></Combobox.Control></Combobox.Root>,
    DataList: <DataList.Root><DataList.Item><DataList.ItemLabel>Label</DataList.ItemLabel><DataList.ItemValue>Value</DataList.ItemValue></DataList.Item></DataList.Root>,
    DateInput: <DateInput.Root><DateInput.Label>Date</DateInput.Label><DateInput.Control><DateInput.Segments /></DateInput.Control></DateInput.Root>,
    DatePicker: <DatePicker.Root><DatePicker.Label>Date</DatePicker.Label><DatePicker.Control><DatePicker.Input /><DatePicker.IndicatorGroup><DatePicker.Trigger>d</DatePicker.Trigger></DatePicker.IndicatorGroup></DatePicker.Control></DatePicker.Root>,
    Editable: <Editable.Root defaultValue="Edit me"><Editable.Preview /><Editable.Input /></Editable.Root>,
    EmptyState: <EmptyState.Root><EmptyState.Content><EmptyState.Indicator>i</EmptyState.Indicator><EmptyState.Title>Nothing</EmptyState.Title><EmptyState.Description>Description</EmptyState.Description></EmptyState.Content></EmptyState.Root>,
    Field: <><Field.Root required><Field.Label>Label<Field.RequiredIndicator /></Field.Label><Input placeholder="Placeholder" /><Field.HelperText>Helper</Field.HelperText></Field.Root><Field.Root invalid><Field.Label>Wrong</Field.Label><Input defaultValue="Value" /><Field.ErrorText>Error</Field.ErrorText></Field.Root><Fieldset.Root><Fieldset.Legend>Legend</Fieldset.Legend><Fieldset.HelperText>Helper</Fieldset.HelperText></Fieldset.Root></>,
    FileUpload: <FileUpload.Root><FileUpload.HiddenInput /><FileUpload.Dropzone><FileUpload.DropzoneContent>Drop here<Text color="fg.muted">Muted</Text></FileUpload.DropzoneContent></FileUpload.Dropzone></FileUpload.Root>,
    Input: <>{(['outline', 'subtle', 'flushed'] as const).map(variant => <Input key={variant} variant={variant} placeholder={variant} width="160px" />)}<Input disabled defaultValue="Disabled" width="160px" /><InputGroup startElement="$" endAddon=".vn" width="200px"><Input placeholder="Group" /></InputGroup><InputAddon>Addon</InputAddon></>,
    Link: (['underline', 'plain'] as const).map(variant => <Link key={variant} variant={variant} href="#">Link</Link>),
    List: <List.Root><List.Item>One</List.Item></List.Root>,
    Listbox: (['subtle', 'solid', 'plain'] as const).map(variant => <Listbox.Root key={variant} variant={variant} collection={ITEMS} defaultValue={['a']} width="160px"><Listbox.Label>Listbox</Listbox.Label><Listbox.Content>{ITEMS.items.map(item => <Listbox.Item key={item.value} item={item}><Listbox.ItemText>{item.label}</Listbox.ItemText><Listbox.ItemIndicator /></Listbox.Item>)}</Listbox.Content></Listbox.Root>),
    Loader: <><Loader text="Loading" /><Spinner /></>,
    NativeSelect: <NativeSelect.Root width="160px"><NativeSelect.Field aria-label="native"><option>Alpha</option></NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root>,
    NumberInput: <NumberInput.Root defaultValue="3" width="160px"><NumberInput.Label>Number</NumberInput.Label><NumberInput.Control /><NumberInput.Input /></NumberInput.Root>,
    Pagination: <Pagination.Root count={50} pageSize={10} defaultPage={2}><Pagination.PrevTrigger>‹</Pagination.PrevTrigger><Pagination.Items render={page => <IconButton aria-label={`p${page.value}`} variant={{ base: 'ghost', _selected: 'outline' }}>{page.value}</IconButton>} /><Pagination.PageText /></Pagination.Root>,
    PinInput: <PinInput.Root><PinInput.HiddenInput /><PinInput.Control><PinInput.Input index={0} /><PinInput.Input index={1} /></PinInput.Control></PinInput.Root>,
    Progress: <><Progress.Root value={40} width="200px"><Progress.Label>Progress</Progress.Label><Progress.Track><Progress.Range /></Progress.Track><Progress.ValueText /></Progress.Root><ProgressCircle.Root value={40}><ProgressCircle.Circle><ProgressCircle.Track /><ProgressCircle.Range /></ProgressCircle.Circle></ProgressCircle.Root></>,
    QrCode: <QrCode.Root value="tw-fuse"><QrCode.Frame><QrCode.Pattern /></QrCode.Frame></QrCode.Root>,
    RadioGroup: <><Radiomark checked /><Checkmark checked /><Checkmark />{(['solid', 'outline', 'subtle'] as const).map(variant => <RadioGroup.Root key={variant} variant={variant} defaultValue="a">{['a', 'b', 'c'].map(value => <RadioGroup.Item key={value} value={value} disabled={value === 'c'}><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /><RadioGroup.ItemText>{value}</RadioGroup.ItemText></RadioGroup.Item>)}</RadioGroup.Root>)}{(['outline', 'surface', 'subtle', 'solid'] as const).map(variant => <RadioCard.Root key={variant} variant={variant} defaultValue="a"><RadioCard.Label>Cards</RadioCard.Label>{['a', 'b'].map(value => <RadioCard.Item key={value} value={value}><RadioCard.ItemHiddenInput /><RadioCard.ItemControl><RadioCard.ItemText>{value}</RadioCard.ItemText><RadioCard.ItemDescription>Text</RadioCard.ItemDescription><RadioCard.ItemIndicator /></RadioCard.ItemControl></RadioCard.Item>)}</RadioCard.Root>)}</>,
    RatingGroup: <RatingGroup.Root count={5} defaultValue={3}><RatingGroup.HiddenInput /><RatingGroup.Control /></RatingGroup.Root>,
    SegmentGroup: <SegmentGroup.Root defaultValue="On"><SegmentGroup.Indicator /><SegmentGroup.Items items={['On', 'Off']} /></SegmentGroup.Root>,
    Select: <><SelectBox /><SelectBox variant="subtle" /><SelectBox invalid /></>,
    Separator: <Separator width="200px" />,
    Skeleton: <Skeleton height="20px" width="160px" />,
    Slider: (['outline', 'solid'] as const).map(variant => <Slider.Root key={variant} variant={variant} defaultValue={[30]} width="200px"><Slider.Label>Slider</Slider.Label><Slider.ValueText /><Slider.Control><Slider.Track><Slider.Range /></Slider.Track><Slider.Thumb index={0}><Slider.HiddenInput /></Slider.Thumb><Slider.Marks marks={[{ value: 0, label: 'Min' }]} /></Slider.Control></Slider.Root>),
    Stat: <Stat.Root><Stat.Label>Stat</Stat.Label><Stat.ValueText>12<Stat.ValueUnit>kg</Stat.ValueUnit></Stat.ValueText><Stat.HelpText>Help</Stat.HelpText><Badge colorPalette="success"><Stat.UpIndicator />1%</Badge></Stat.Root>,
    Status: (['blue', 'orange', 'green', 'red'] as const).map(value => <Status.Root key={value} colorPalette={value}><Status.Indicator />{value}</Status.Root>),
    Steps: (['solid', 'subtle'] as const).map(variant => <Steps.Root key={variant} variant={variant} defaultStep={1} count={3}><Steps.List>{[0, 1, 2].map(index => <Steps.Item key={index} index={index}><Steps.Indicator /><Steps.Title>Step</Steps.Title><Steps.Description>Text</Steps.Description><Steps.Separator /></Steps.Item>)}</Steps.List></Steps.Root>),
    Switch: <>{(['solid', 'raised'] as const).flatMap(variant => [<Toggler key={variant} variant={variant}>Off</Toggler>, <Toggler key={`${variant}-on`} variant={variant} checked>On</Toggler>])}</>,
    Table: (['line', 'outline'] as const).map(variant => <Table.Root key={variant} variant={variant} striped interactive><Table.Caption>Caption</Table.Caption><Table.Header><Table.Row><Table.ColumnHeader>Head</Table.ColumnHeader></Table.Row></Table.Header><Table.Body><Table.Row data-selected=""><Table.Cell>Selected</Table.Cell></Table.Row><Table.Row><Table.Cell>Plain</Table.Cell></Table.Row></Table.Body><Table.Footer><Table.Row><Table.Cell>Foot</Table.Cell></Table.Row></Table.Footer></Table.Root>),
    Tabs: (['line', 'subtle', 'enclosed', 'outline', 'plain'] as const).map(variant => <Tabs.Root key={variant} variant={variant} defaultValue="a"><Tabs.List><Tabs.Trigger value="a">Active</Tabs.Trigger><Tabs.Trigger value="b">Other</Tabs.Trigger><Tabs.Trigger value="c" disabled>Disabled</Tabs.Trigger></Tabs.List></Tabs.Root>),
    Tag: <>{(['subtle', 'solid', 'outline', 'surface'] as const).map(variant => <Tag.Root key={variant} variant={variant}><Tag.Label>Tag</Tag.Label><Tag.EndElement><Tag.CloseTrigger /></Tag.EndElement></Tag.Root>)}{ROLES.map(colorPalette => <Tag.Root key={colorPalette} colorPalette={colorPalette} variant="solid"><Tag.Label>{colorPalette}</Tag.Label></Tag.Root>)}<TagsInput.Root defaultValue={['One']}><TagsInput.Label>Tags</TagsInput.Label><TagsInput.Control><TagsInput.Items /><TagsInput.Input placeholder="Add" /></TagsInput.Control></TagsInput.Root></>,
    Text: <><Heading>Heading</Heading><Text>Text</Text>{['fg.muted', 'fg.subtle', 'fg.error', 'fg.success', 'fg.warning', 'fg.info'].map(color => <Text key={color} color={color}>{color}</Text>)}</>,
    Textarea: (['outline', 'subtle', 'flushed'] as const).map(variant => <Textarea key={variant} variant={variant} placeholder={variant} width="160px" />),
    Timeline: (['solid', 'subtle', 'outline', 'plain'] as const).map(variant => <Timeline.Root key={variant} variant={variant} width="200px"><Timeline.Item><Timeline.Connector><Timeline.Separator /><Timeline.Indicator>1</Timeline.Indicator></Timeline.Connector><Timeline.Content><Timeline.Title>Title</Timeline.Title><Timeline.Description>Text</Timeline.Description></Timeline.Content></Timeline.Item></Timeline.Root>),
    Toggle: <Toggle.Root pressed asChild><Button variant="outline">Toggle</Button></Toggle.Root>,
    TreeView: <TreeView.Root collection={TREE} defaultExpandedValue={['p']} defaultSelectedValue={['c']} width="200px"><TreeView.Label>Tree</TreeView.Label><TreeView.Tree><TreeView.Node render={({ node, nodeState }) => nodeState.isBranch ? <TreeView.BranchControl><TreeView.BranchText>{node.name}</TreeView.BranchText></TreeView.BranchControl> : <TreeView.Item><TreeView.ItemText>{node.name}</TreeView.ItemText></TreeView.Item>} /></TreeView.Tree></TreeView.Root>,
  },
  overlays: {
    ActionBar: <ActionBar.Root open><Portal><ActionBar.Positioner><ActionBar.Content><ActionBar.SelectionTrigger>2 selected</ActionBar.SelectionTrigger><ActionBar.Separator /><Button variant="outline">Act</Button></ActionBar.Content></ActionBar.Positioner></Portal></ActionBar.Root>,
    ColorPicker: <ColorPicker.Root open defaultValue={parseColor('#eb5e41')}><ColorPicker.Control><ColorPicker.Trigger /></ColorPicker.Control><Portal><ColorPicker.Positioner><ColorPicker.Content><ColorPicker.Area /><ColorPicker.Sliders /><ColorPicker.Input /></ColorPicker.Content></ColorPicker.Positioner></Portal></ColorPicker.Root>,
    Combobox: <Combobox.Root open collection={ITEMS} defaultValue={['a']} width="200px"><Combobox.Control><Combobox.Input /></Combobox.Control><Portal><Combobox.Positioner><Combobox.Content>{ITEMS.items.map(item => <Combobox.Item key={item.value} item={item}>{item.label}<Combobox.ItemIndicator /></Combobox.Item>)}</Combobox.Content></Combobox.Positioner></Portal></Combobox.Root>,
    Command: <Command.Root collection={ITEMS}><Command.Control><Command.Input placeholder="Search" /></Command.Control><Command.List>{ITEMS.items.map(item => <Command.Item key={item.value} item={item}><Command.ItemText>{item.label}</Command.ItemText></Command.Item>)}</Command.List></Command.Root>,
    Dialog: <Dialog.Root open><Portal><Dialog.Backdrop /><Dialog.Positioner><Dialog.Content><Dialog.Header><Dialog.Title>Dialog</Dialog.Title></Dialog.Header><Dialog.Body><Dialog.Description>Description</Dialog.Description><Input placeholder="Field" /></Dialog.Body><Dialog.Footer><Button variant="outline">Cancel</Button><Button colorPalette="danger">Delete</Button></Dialog.Footer></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>,
    DatePicker: <DatePicker.Root open defaultValue={[parseDate(new Date())]}><DatePicker.Control><DatePicker.Input /></DatePicker.Control><Portal><DatePicker.Positioner><DatePicker.Content><DatePicker.View view="day"><DatePicker.Header /><DatePicker.DayTable /></DatePicker.View></DatePicker.Content></DatePicker.Positioner></Portal></DatePicker.Root>,
    Drawer: <Drawer.Root open><Portal><Drawer.Backdrop /><Drawer.Positioner><Drawer.Content><Drawer.Header><Drawer.Title>Drawer</Drawer.Title></Drawer.Header><Drawer.Body><Text color="fg.muted">Body</Text></Drawer.Body></Drawer.Content></Drawer.Positioner></Portal></Drawer.Root>,
    HoverCard: <HoverCard.Root open><HoverCard.Trigger>Open</HoverCard.Trigger><Portal><HoverCard.Positioner><HoverCard.Content><Text color="fg.muted">Hover card</Text></HoverCard.Content></HoverCard.Positioner></Portal></HoverCard.Root>,
    Menu: (['subtle', 'solid'] as const).slice(0, 1).map(variant => <Menu.Root key={variant} open variant={variant}><Menu.Trigger>Open</Menu.Trigger><Portal><Menu.Positioner><Menu.Content><Menu.ItemGroup><Menu.ItemGroupLabel>Group</Menu.ItemGroupLabel><Menu.Item value="a">Plain<Menu.ItemCommand>⌘K</Menu.ItemCommand></Menu.Item><Menu.Item value="b" disabled>Disabled</Menu.Item></Menu.ItemGroup><Menu.Separator /><Menu.Item value="c" color="fg.error">Danger</Menu.Item></Menu.Content></Menu.Positioner></Portal></Menu.Root>),
    MenuSolid: <Menu.Root open variant="solid" defaultHighlightedValue="a"><Menu.Trigger>Open</Menu.Trigger><Portal><Menu.Positioner><Menu.Content><Menu.Item value="a">Highlighted</Menu.Item><Menu.Item value="b">Plain</Menu.Item></Menu.Content></Menu.Positioner></Portal></Menu.Root>,
    Popover: <Popover.Root open><Popover.Trigger>Open</Popover.Trigger><Portal><Popover.Positioner><Popover.Content><Popover.Arrow /><Popover.Body><Popover.Title>Title</Popover.Title>Body</Popover.Body></Popover.Content></Popover.Positioner></Portal></Popover.Root>,
    Select: <SelectBox open />,
    Toaster: <Toasts />,
    Tooltip: <Tooltip.Root open><Tooltip.Trigger>Open</Tooltip.Trigger><Portal><Tooltip.Positioner><Tooltip.Content>Tooltip</Tooltip.Content></Tooltip.Positioner></Portal></Tooltip.Root>,
  },
}
