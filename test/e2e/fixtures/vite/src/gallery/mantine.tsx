import {
  Accordion, ActionBar, ActionIcon, Affix, Alert, Anchor, AngleSlider, AppShell, Autocomplete, Avatar, Badge, Blockquote, Breadcrumbs, Burger, Button, Card, Cascader, Checkbox, Chip,
  CloseButton, Code, ColorInput, ColorPicker, ColorSwatch, DataList, Dialog, Divider, Drawer, EmptyState, Fieldset, FileInput, Highlight, HoverCard, Indicator,
  InputBase, JsonInput, Kbd, List, Loader, LoadingOverlay, Mark, MaskInput, Mentions, Menu, Menubar, Modal, MultiSelect, NativeSelect, NavLink, Notification, NumberInput, Pagination, Paper,
  PasswordInput, PhoneInput, Pill, PillsInput, PinInput, Popover, Progress, Radio, RangeSlider, Rating, RingProgress, SegmentedControl, Select, SemiCircleProgress, Skeleton,
  Slider, Spoiler, Stepper, Switch, Table, TableOfContents, Tabs, TagsInput, Text, TextInput, Textarea, ThemeIcon, Timeline, Title, Toggle, Toolbar, Tooltip, Tour, Tree, TreeSelect, Typography,
} from '@mantine/core'
import { useEffect, useRef, type ReactNode } from 'react'
import { ROLES, noop, type Gallery } from './types'

const DATA = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]
// an option reached with the arrow keys: Mantine fills it with primary
function ArrowDown({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const press = () => ref.current?.querySelector('input')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true }))
    const timer = setTimeout(press, 300)
    return () => clearTimeout(timer)
  }, [])
  return <div ref={ref}>{children}</div>
}
const VARIANTS = ['filled', 'light', 'outline', 'subtle', 'default', 'transparent', 'white'] as const

export const gallery: Gallery = {
  inline: {
    Accordion: (['default', 'contained', 'filled', 'separated'] as const).map(variant => <Accordion key={variant} variant={variant} defaultValue="a"><Accordion.Item value="a"><Accordion.Control>Open</Accordion.Control><Accordion.Panel>Body</Accordion.Panel></Accordion.Item><Accordion.Item value="b"><Accordion.Control disabled>Disabled</Accordion.Control></Accordion.Item></Accordion>),
    ActionIcon: VARIANTS.map(variant => <ActionIcon key={variant} variant={variant} aria-label={variant}>i</ActionIcon>),
    Alert: ROLES.flatMap(color => (['light', 'filled', 'outline', 'default'] as const).map(variant => <Alert key={color + variant} color={color} variant={variant} title={color} withCloseButton>{variant}</Alert>)),
    Anchor: <Anchor href="#">Anchor</Anchor>,
    AngleSlider: <AngleSlider aria-label="angle" defaultValue={40} formatLabel={value => `${value}°`} />,
    Autocomplete: <Autocomplete data={DATA} label="Complete" placeholder="Type" description="Description" />,
    Avatar: <><Avatar>AB</Avatar>{ROLES.flatMap(color => (['filled', 'light', 'outline'] as const).map(variant => <Avatar key={color + variant} color={color} variant={variant}>{color[0]}</Avatar>))}<Avatar.Group><Avatar>A</Avatar><Avatar>+2</Avatar></Avatar.Group></>,
    Badge: <>{ROLES.flatMap(color => (['filled', 'light', 'outline', 'dot', 'default'] as const).map(variant => <Badge key={color + variant} color={color} variant={variant}>{color}</Badge>))}<Badge>Plain</Badge><Badge color="gray">Gray</Badge><Badge color="gray" variant="light">Gray</Badge></>,
    Blockquote: <Blockquote cite="Cite">Quote</Blockquote>,
    Breadcrumbs: <Breadcrumbs><Anchor href="#">Home</Anchor><span>Here</span></Breadcrumbs>,
    Burger: <Burger aria-label="burger" />,
    Button: <>{ROLES.flatMap(color => VARIANTS.map(variant => <Button key={color + variant} color={color} variant={variant}>{color} {variant}</Button>))}{VARIANTS.map(variant => <Button key={`${variant}-d`} variant={variant} disabled>Disabled</Button>)}<Button loading>Loading</Button><Button color="danger.6">Step 6</Button><Button color="danger.6" variant="light">Step 6</Button></>,
    Card: <Card withBorder shadow="sm"><Card.Section p="sm">Section</Card.Section><Text c="dimmed">Dimmed</Text></Card>,
    Cascader: <Cascader label="Cascader" placeholder="Pick" data={[{ value: 'x', label: 'X', children: DATA }]} />,
    Checkbox: <><Checkbox label="Off" description="Description" />{ROLES.map(color => <Checkbox key={color} color={color} label={color} checked onChange={noop} />)}<Checkbox label="Some" indeterminate /><Checkbox variant="outline" label="Outline" checked onChange={noop} /><Checkbox variant="light" label="Light" checked onChange={noop} /><Checkbox label="Wrong" error="Error" /><Checkbox label="Disabled" disabled /><Checkbox.Card p="sm" w={120}><Checkbox.Indicator /> Card</Checkbox.Card></>,
    Chip: <>{(['outline', 'filled', 'light'] as const).flatMap(variant => [<Chip key={variant} variant={variant} checked onChange={noop}>{variant}</Chip>, <Chip key={`${variant}-o`} variant={variant}>Off</Chip>])}<Chip checked onChange={noop}>Default</Chip>{ROLES.map(color => <Chip key={color} color={color} checked onChange={noop}>{color}</Chip>)}</>,
    CloseButton: <CloseButton aria-label="close" />,
    Code: <><Code>inline</Code><Code block>block</Code></>,
    ColorInput: <ColorInput label="Colour" placeholder="Pick" />,
    ColorPicker: <><ColorPicker /><ColorSwatch color="#fa0" /></>,
    DataList: <DataList><DataList.Item><DataList.ItemLabel>Label</DataList.ItemLabel><DataList.ItemValue>Value</DataList.ItemValue></DataList.Item></DataList>,
    Divider: <Divider w={240} label="Text" />,
    EmptyState: <EmptyState><EmptyState.Title>Nothing</EmptyState.Title><EmptyState.Description>Description</EmptyState.Description></EmptyState>,
    Fieldset: (['default', 'filled', 'unstyled'] as const).map(variant => <Fieldset key={variant} variant={variant} legend="Legend">Body</Fieldset>),
    FileInput: <FileInput label="File" placeholder="Choose" />,
    Highlight: <><Highlight highlight="this">Find this here</Highlight><Mark>Mark</Mark></>,
    Indicator: ROLES.map(color => <Indicator key={color} color={color} label="9" size={18}><Avatar>I</Avatar></Indicator>),
    InputBase: <InputBase component="button" pointer label="Base">Button</InputBase>,
    JsonInput: <JsonInput label="Json" placeholder="{}" />,
    Kbd: <Kbd>Ctrl</Kbd>,
    List: <List><List.Item>One</List.Item></List>,
    Loader: <Loader />,
    MaskInput: <><MaskInput mask="99/99" label="Mask" placeholder="00/00" /><PhoneInput label="Phone" /><Mentions label="Mentions" placeholder="@" /></>,
    Menubar: <Menubar><Menubar.Menu><Menubar.Target>File</Menubar.Target><Menubar.Dropdown><Menu.Item>New</Menu.Item></Menubar.Dropdown></Menubar.Menu></Menubar>,
    MultiSelect: <MultiSelect label="Multi" data={DATA} defaultValue={['a']} />,
    NativeSelect: <NativeSelect label="Native" data={DATA} />,
    NavLink: <div style={{ width: 200 }}>{(['light', 'filled', 'subtle'] as const).map(variant => <NavLink key={variant} active variant={variant} label={variant} description="Description" href="#" />)}<NavLink label="Plain" description="Description" href="#" /><NavLink label="Disabled" disabled href="#" /></div>,
    Notification: <><Notification title="Title" withBorder>Text</Notification>{ROLES.map(color => <Notification key={color} color={color} icon="i" title={color}>Text</Notification>)}<Notification icon="p" title="Plain">Text</Notification><Notification loading>No title</Notification></>,
    NumberInput: <NumberInput label="Number" placeholder="0" />,
    Pagination: <><Pagination total={5} defaultValue={2} withEdges /><Pagination total={3} disabled /></>,
    Paper: <Paper withBorder shadow="md" p="sm">Paper</Paper>,
    PasswordInput: <PasswordInput label="Password" placeholder="Secret" />,
    Pill: <><Pill withRemoveButton>Pill</Pill><PillsInput label="Pills"><Pill.Group><Pill>One</Pill><PillsInput.Field placeholder="Add" /></Pill.Group></PillsInput></>,
    PinInput: <PinInput aria-label="pin" />,
    Progress: <><Progress w={200} value={40} aria-label="p" /><Progress.Root size="xl" w={200}>{ROLES.map(color => <Progress.Section key={color} value={20} color={color} aria-label={color}><Progress.Label>{color.slice(0, 4)}</Progress.Label></Progress.Section>)}</Progress.Root><RingProgress sections={[{ value: 40, color: 'primary' }]} label="40%" /><SemiCircleProgress value={40} label="40%" /></>,
    Radio: <><Radio label="Off" />{ROLES.map(color => <Radio key={color} color={color} label={color} checked onChange={noop} />)}<Radio variant="outline" label="Outline" checked onChange={noop} /><Radio variant="light" label="Light" checked onChange={noop} /><Radio label="Disabled" disabled /></>,
    Rating: <Rating defaultValue={3} />,
    SegmentedControl: <><SegmentedControl data={['On', 'Off']} /><SegmentedControl data={['On', 'Off']} disabled />{ROLES.map(color => <SegmentedControl key={color} color={color} data={[color, 'Off']} />)}<SegmentedControl color="#1c3d8f" data={['Hex', 'Off']} /></>,
    Select: <><Select label="Select" data={DATA} placeholder="Pick" /><Select label="Wrong" withAsterisk data={DATA} defaultValue="a" error="Error" /><Select label="Disabled" disabled data={DATA} /></>,
    Skeleton: <Skeleton w={160} h={20} />,
    Slider: <div style={{ width: 240, padding: 24 }}><Slider defaultValue={30} labelAlwaysOn marks={[{ value: 0, label: 'Min' }, { value: 30, label: 'Here' }]} /><RangeSlider mt={40} defaultValue={[20, 60]} /></div>,
    Spoiler: <Spoiler maxHeight={10} showLabel="More" hideLabel="Less"><div style={{ height: 60 }}>Long</div></Spoiler>,
    Stepper: <Stepper active={1}><Stepper.Step label="Done" description="Text" /><Stepper.Step label="Now" description="Text" /><Stepper.Step label="Next" description="Text" /></Stepper>,
    Switch: <><Switch label="Off" onLabel="ON" offLabel="OFF" size="lg" />{ROLES.map(color => <Switch key={color} color={color} label={color} checked onChange={noop} onLabel="ON" size="lg" />)}<Switch color="#1c3d8f" label="Hex" checked onChange={noop} onLabel="ON" size="lg" /><Switch disabled label="Locked" offLabel="OFF" size="lg" /></>,
    Table: <Table striped highlightOnHover withTableBorder withColumnBorders captionSide="bottom"><Table.Caption>Caption</Table.Caption><Table.Thead><Table.Tr><Table.Th>Head</Table.Th></Table.Tr></Table.Thead><Table.Tbody><Table.Tr><Table.Td>Striped</Table.Td></Table.Tr><Table.Tr><Table.Td>Plain</Table.Td></Table.Tr></Table.Tbody><Table.Tfoot><Table.Tr><Table.Th>Foot</Table.Th></Table.Tr></Table.Tfoot></Table>,
    TableOfContents: <TableOfContents initialData={[{ depth: 1, value: 'One', id: 'a' }, { depth: 2, value: 'Two', id: 'b' }]} />,
    Tabs: (['default', 'outline', 'pills'] as const).flatMap(variant => [undefined, 'danger'].map(color => <Tabs key={variant + color} variant={variant} color={color} defaultValue="a"><Tabs.List><Tabs.Tab value="a">Active</Tabs.Tab><Tabs.Tab value="b">Other</Tabs.Tab><Tabs.Tab value="c" disabled>Disabled</Tabs.Tab></Tabs.List></Tabs>)),
    TagsInput: <TagsInput label="Tags" defaultValue={['One']} placeholder="Add" />,
    Text: <div><Title order={4}>Title</Title><Text>Text</Text><Text c="dimmed">Dimmed</Text>{ROLES.map(color => <Text key={color} c={color}>{color}</Text>)}</div>,
    TextInput: <>{(['default', 'filled', 'unstyled'] as const).map(variant => <TextInput key={variant} variant={variant} label={variant} description="Description" placeholder="Placeholder" />)}<TextInput label="Wrong" error="Error" defaultValue="Value" /><TextInput label="Disabled" disabled defaultValue="Value" /></>,
    Textarea: <Textarea label="Area" placeholder="Area" />,
    ThemeIcon: <><ThemeIcon>p</ThemeIcon>{ROLES.flatMap(color => (['filled', 'light', 'outline', 'default'] as const).map(variant => <ThemeIcon key={color + variant} color={color} variant={variant}>i</ThemeIcon>))}</>,
    Timeline: <Timeline active={0} bulletSize={24}><Timeline.Item bullet="1" title="Done"><Text c="dimmed">Text</Text></Timeline.Item><Timeline.Item bullet="2" title="Next">Text</Timeline.Item></Timeline>,
    Toggle: <>{(['default', 'filled', 'light', 'outline', 'subtle'] as const).map(variant => <Toggle key={variant} variant={variant} active>{variant}</Toggle>)}<Toggle>Off</Toggle><Toolbar><Toolbar.Toggle active>On</Toolbar.Toggle><Toolbar.Toggle>Off</Toolbar.Toggle></Toolbar></>,
    Tree: <Tree data={[{ value: 'p', label: 'Parent', children: [{ value: 'c', label: 'Child' }] }]} />,
    Typography: <Typography><p>Text <a href="#">link</a> <code>code</code> <kbd>key</kbd></p><blockquote>Quote</blockquote></Typography>,
  },
  overlays: {
    ActionBar: <ActionBar opened>2 selected<ActionBar.Divider /><Button>Act</Button></ActionBar>,
    Affix: <Affix position={{ bottom: 20, right: 20 }}><Button>Affix</Button></Affix>,
    AppShell: <AppShell header={{ height: 50 }} navbar={{ width: 160, breakpoint: 0 }}><AppShell.Header>Header</AppShell.Header><AppShell.Navbar><NavLink active label="Active" href="#" /><NavLink label="Plain" href="#" /></AppShell.Navbar><AppShell.Main>Main</AppShell.Main></AppShell>,
    CascaderArrowDown: <ArrowDown><Cascader dropdownOpened data={[{ value: 'x', label: 'X', children: DATA }]} /></ArrowDown>,
    Cascader: <Cascader dropdownOpened defaultValue={['x', 'a']} data={[{ value: 'x', label: 'X', children: DATA }]} />,
    Dialog: <Dialog opened withCloseButton><Text c="dimmed">Dialog</Text></Dialog>,
    Drawer: <Drawer opened onClose={noop} title="Drawer">Body</Drawer>,
    HoverCard: <HoverCard initiallyOpened><HoverCard.Target><Button>Open</Button></HoverCard.Target><HoverCard.Dropdown><Text c="dimmed">Hover card</Text></HoverCard.Dropdown></HoverCard>,
    LoadingOverlay: <div style={{ position: 'relative', width: 200, height: 100 }}><LoadingOverlay visible /></div>,
    Menu: <Menu opened><Menu.Target><Button>Open</Button></Menu.Target><Menu.Dropdown><Menu.Label>Label</Menu.Label><Menu.Item rightSection="⌘K">Plain</Menu.Item><Menu.Item disabled>Disabled</Menu.Item><Menu.Divider /><Menu.Item color="danger">Danger</Menu.Item></Menu.Dropdown></Menu>,
    Modal: <Modal opened onClose={noop} title="Modal"><TextInput label="Field" description="Description" /><Button color="danger">Delete</Button></Modal>,
    MultiSelect: <MultiSelect dropdownOpened data={[{ group: 'Group', items: DATA }]} defaultValue={['a']} searchable nothingFoundMessage="None" />,
    Popover: <Popover opened><Popover.Target><Button>Open</Button></Popover.Target><Popover.Dropdown>Popover</Popover.Dropdown></Popover>,
    Select: <Select dropdownOpened data={DATA} defaultValue="a" />,
    SelectArrowDown: <ArrowDown><Select dropdownOpened data={DATA} defaultValue="a" /></ArrowDown>,
    TreeSelect: <TreeSelect dropdownOpened data={[{ value: 'p', label: 'Parent' }, { value: 'o', label: 'Other' }]} />,
    Tour: <Tour active><Tour.Step target="tour" title="Title"><Button>Target</Button></Tour.Step></Tour>,
    Tooltip: <div style={{ padding: 60 }}><Tooltip opened label="Tooltip"><Button>Open</Button></Tooltip></div>,
    TooltipColour: <div style={{ padding: 60 }}><Tooltip opened color="danger" label="Tooltip"><Button>Open</Button></Tooltip></div>,
  },
}
