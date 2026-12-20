import { useEffect } from 'react'
import {
  Affix, Alert, Anchor, App, AutoComplete, Avatar, Badge, Breadcrumb, Button, Calendar, Card, Carousel, Cascader, Checkbox, Col, Collapse, ColorPicker,
  DatePicker, Descriptions, Divider, Drawer, Dropdown, Empty, Flex, FloatButton, Form, Image, Input, InputNumber, Layout, List, Masonry, Mentions, Menu,
  Modal, Pagination, Popconfirm, Popover, Progress, QRCode, Radio, Rate, Result, Row, Segmented, Select, Skeleton, Slider, Space, Spin, Splitter, Statistic,
  Steps, Switch, Table, Tabs, Tag, TimePicker, Timeline, Tooltip, Tour, Transfer, Tree, TreeSelect, Typography, Upload, Watermark,
} from 'antd'
import { PICTURE, noop, type Gallery } from './types'

const OPTIONS = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma', disabled: true }]
const TREE = [{ title: 'Parent', value: 'p', key: 'p', children: [{ title: 'Child', value: 'c', key: 'c' }, { title: 'Other', value: 'o', key: 'o' }] }]
const MENU = [
  { key: '1', label: 'Selected' }, { key: '2', label: 'Other' }, { key: '3', label: 'Danger', danger: true }, { key: '4', label: 'Disabled', disabled: true },
  { key: 's', label: 'Sub', children: [{ key: '5', label: 'Nested' }] }, { key: 'g', type: 'group' as const, label: 'Group', children: [{ key: '6', label: 'Grouped' }] },
]
const STATUS = ['success', 'info', 'warning', 'error'] as const

function Messages() {
  const { message, notification } = App.useApp()
  useEffect(() => {
    for (const type of STATUS) {
      message[type]({ content: `Message ${type}`, duration: 0 })
      notification[type]({ title: `Notice ${type}`, description: 'Description', duration: 0 })
    }
  }, [message, notification])
  return null
}

export const gallery: Gallery = {
  inline: {
    Alert: STATUS.flatMap(type => [<Alert key={type} type={type} showIcon closable title={`Alert ${type}`} description="Description" />, <Alert key={`${type}-b`} type={type} banner title="Banner" />]),
    Anchor: <Affix><Anchor affix={false} items={[{ key: '1', href: '#a', title: 'Section' }, { key: '2', href: '#b', title: 'Other' }]} /></Affix>,
    AutoComplete: <AutoComplete options={OPTIONS} placeholder="Complete" style={{ width: 160 }} />,
    Avatar: <><Avatar>AB</Avatar><Avatar shape="square">C</Avatar><Avatar.Group max={{ count: 1 }}><Avatar>D</Avatar><Avatar>E</Avatar><Avatar>F</Avatar></Avatar.Group></>,
    Badge: <><Badge count={5}><Avatar>A</Avatar></Badge><Badge count={0} showZero /><Badge.Ribbon text="Ribbon"><Card>Ribbon card</Card></Badge.Ribbon>{(['success', 'processing', 'default', 'error', 'warning'] as const).map(status => <Badge key={status} status={status} text={status} />)}</>,
    Breadcrumb: <Breadcrumb items={[{ title: 'Home', href: '#' }, { title: 'Here' }]} />,
    Button: <>{(['primary', 'default', 'dashed', 'text', 'link'] as const).flatMap(type => [<Button key={type} type={type}>{type}</Button>, <Button key={`${type}-d`} type={type} danger>{type} danger</Button>])}{(['primary', 'default', 'dashed', 'text', 'link'] as const).map(type => <Button key={`${type}-off`} type={type} disabled>Disabled</Button>)}<Button type="primary" loading>Loading</Button>{(['solid', 'outlined', 'filled', 'text'] as const).flatMap(variant => (['default', 'primary', 'danger'] as const).map(color => <Button key={variant + color} variant={variant} color={color}>{variant} {color}</Button>))}</>,
    Calendar: <div style={{ width: 300 }}><Calendar fullscreen={false} /></div>,
    Card: <><Card title="Card" extra={<a href="#">More</a>} actions={[<span key="a">Act</span>]}><Card.Meta avatar={<Avatar>M</Avatar>} title="Meta" description="Description" /></Card><Card type="inner" title="Inner">Body</Card><Card tabList={[{ key: '1', label: 'One' }, { key: '2', label: 'Two' }]}>Tabbed</Card></>,
    Carousel: <div style={{ width: 240 }}><Carousel arrows><div>Slide one</div><div>Slide two</div></Carousel></div>,
    Cascader: <Cascader options={[{ value: 'x', label: 'X', children: OPTIONS }]} placeholder="Cascade" />,
    Checkbox: <><Checkbox>Off</Checkbox><Checkbox checked>On</Checkbox><Checkbox indeterminate>Some</Checkbox><Checkbox disabled>Disabled</Checkbox></>,
    Collapse: <><Collapse defaultActiveKey={['1']} items={[{ key: '1', label: 'Open', children: 'Body' }, { key: '2', label: 'Closed' }]} /><Collapse ghost items={[{ key: '1', label: 'Ghost' }]} /></>,
    ColorPicker: <ColorPicker showText />,
    DatePicker: <><DatePicker /><DatePicker.RangePicker /><DatePicker status="error" /><DatePicker disabled /></>,
    Descriptions: <><Descriptions title="Title" items={[{ key: '1', label: 'Label', children: 'Value' }]} /><Descriptions bordered items={[{ key: '1', label: 'Label', children: 'Value' }]} /></>,
    Divider: <div style={{ width: 240 }}><Divider>Text</Divider></div>,
    Empty: <Empty />,
    FloatButton: <div style={{ position: 'relative', height: 120, width: 120, transform: 'translate(0)' }}><FloatButton content="Float" /><FloatButton type="primary" content="Main" style={{ insetInlineEnd: 60 }} /></div>,
    Form: <Form layout="vertical"><Form.Item label="Required" required help="Help text"><Input /></Form.Item><Form.Item label="Wrong" validateStatus="error" help="Error text"><Input /></Form.Item><Form.Item label="Careful" validateStatus="warning" help="Warning text"><Input /></Form.Item></Form>,
    Image: <Image src={PICTURE} alt="" width={160} preview={{ cover: 'Preview' }} />,
    Input: <><Input placeholder="Text" /><Input defaultValue="Value" status="warning" showCount maxLength={9} /><Input variant="filled" placeholder="Filled" /><Input variant="underlined" placeholder="Underlined" /><Input disabled defaultValue="Disabled" /><Input.Password placeholder="Password" /><Input.Search placeholder="Search" enterButton /><Input.TextArea placeholder="Area" showCount /><Input.OTP length={4} /></>,
    InputNumber: <><InputNumber placeholder="Number" /><InputNumber prefix="$" defaultValue={3} /></>,
    Layout: <Layout><Layout.Header>Header</Layout.Header><Layout><Layout.Sider collapsible>Sider</Layout.Sider><Layout.Content>Content</Layout.Content></Layout><Layout.Footer>Footer</Layout.Footer></Layout>,
    List: <List bordered header="Header" footer="Footer" dataSource={['One', 'Two']} renderItem={item => <List.Item actions={[<a key="e" href="#">Edit</a>]}><List.Item.Meta title={item} description="Description" /></List.Item>} />,
    Masonry: <div style={{ width: 200 }}><Masonry columns={2} items={[{ key: '1', data: 1, children: 'Brick' }]} /></div>,
    Mentions: <Mentions placeholder="Mention" options={OPTIONS} style={{ width: 160 }} />,
    Menu: <><Menu style={{ width: 200 }} mode="inline" defaultOpenKeys={['s']} selectedKeys={['1']} items={MENU} /><Menu theme="dark" style={{ width: 200 }} mode="inline" defaultOpenKeys={['s']} selectedKeys={['1']} items={MENU} /><Menu theme="dark" style={{ width: 200 }} mode="inline" selectedKeys={['3']} items={MENU} /><div style={{ width: 600 }}><Menu mode="horizontal" selectedKeys={['1']} items={MENU} /><Menu theme="dark" mode="horizontal" selectedKeys={['1']} items={MENU} /></div></>,
    Pagination: <><Pagination total={90} showSizeChanger showQuickJumper showTotal={total => `Total ${total}`} /><Pagination total={50} disabled /></>,
    Progress: <div style={{ width: 240 }}><Progress percent={40} /><Progress percent={60} percentPosition={{ type: 'inner' }} size={['100%', 20]} /><Progress percent={100} /><Progress percent={50} status="exception" /><Progress type="circle" percent={75} size={60} /></div>,
    QRCode: <QRCode value="tw-fuse" status="expired" onRefresh={noop} />,
    Radio: <><Radio>Off</Radio><Radio checked>On</Radio><Radio disabled>Disabled</Radio><Radio.Group defaultValue="a" options={OPTIONS} optionType="button" /><Radio.Group defaultValue="a" options={OPTIONS} optionType="button" buttonStyle="solid" /></>,
    Rate: <Rate defaultValue={3} />,
    Result: STATUS.map(status => <Result key={status} status={status} title={status} subTitle="Subtitle" />),
    Segmented: <><Segmented options={['Day', 'Week', { label: 'Off', value: 'o', disabled: true }]} /></>,
    Select: <><Select options={OPTIONS} placeholder="Select" /><Select options={OPTIONS} defaultValue="a" status="error" /><Select mode="multiple" options={OPTIONS} defaultValue={['a', 'b']} style={{ width: 200 }} /><Select disabled defaultValue="a" options={OPTIONS} /></>,
    Skeleton: <Skeleton avatar paragraph={{ rows: 1 }} />,
    Slider: <div style={{ width: 240 }}><Slider defaultValue={30} marks={{ 0: 'Min', 30: 'Here', 100: 'Max' }} /></div>,
    Spin: <Spin description="Loading"><div style={{ width: 160, height: 80 }} /></Spin>,
    Splitter: <Splitter style={{ height: 60, width: 240 }}><Splitter.Panel>Left</Splitter.Panel><Splitter.Panel>Right</Splitter.Panel></Splitter>,
    Statistic: <Statistic title="Statistic" value={1234} suffix="₫" />,
    Steps: <><Steps current={1} items={[{ title: 'Done', content: 'Text' }, { title: 'Now', content: 'Text' }, { title: 'Next', content: 'Text' }]} /><Steps current={1} status="error" items={[{ title: 'Done' }, { title: 'Failed' }, { title: 'Next' }]} /><Steps type="navigation" current={0} items={[{ title: 'Nav' }, { title: 'Other' }]} /><Steps type="panel" current={1} items={[{ title: 'Done' }, { title: 'Now' }, { title: 'Next' }]} /></>,
    Switch: <><Switch aria-label="off" checkedChildren="On" unCheckedChildren="Off" /><Switch aria-label="on" checked checkedChildren="On" unCheckedChildren="Off" /></>,
    Table: <Table bordered size="small" title={() => 'Title'} footer={() => 'Footer'} rowSelection={{ selectedRowKeys: ['1'] }} expandable={{ expandedRowRender: () => 'Expanded', defaultExpandedRowKeys: ['1'] }} dataSource={[{ key: '1', name: 'Selected' }, { key: '2', name: 'Plain' }]} columns={[{ title: 'Name', dataIndex: 'name', sorter: true, sortOrder: 'ascend', filters: [{ text: 'F', value: 'f' }] }]} />,
    Tabs: <><Tabs items={[{ key: '1', label: 'Active', children: 'Body' }, { key: '2', label: 'Other' }, { key: '3', label: 'Disabled', disabled: true }]} /><Tabs type="editable-card" items={[{ key: '1', label: 'Card' }, { key: '2', label: 'Other' }]} /></>,
    Tag: <>{['success', 'processing', 'warning', 'error', 'default'].flatMap(color => (['filled', 'solid', 'outlined'] as const).map(variant => <Tag key={color + variant} color={color} variant={variant}>{color} {variant}</Tag>))}<Tag closable>Closable</Tag><Tag.CheckableTag checked>Checked</Tag.CheckableTag><Tag.CheckableTag checked={false}>Unchecked</Tag.CheckableTag></>,
    TimePicker: <TimePicker />,
    Timeline: <Timeline items={[{ content: 'One', title: 'Label' }, { content: 'Two', color: 'red' }]} />,
    Transfer: <Transfer dataSource={[{ key: '1', title: 'Left' }, { key: '2', title: 'Right' }]} targetKeys={['2']} selectedKeys={['1']} render={item => item.title} showSearch titles={['From', 'To']} />,
    Tree: <><Tree checkable defaultExpandAll defaultSelectedKeys={['c']} defaultCheckedKeys={['o']} treeData={TREE} /><Tree.DirectoryTree defaultExpandAll defaultSelectedKeys={['c']} treeData={TREE} /></>,
    TreeSelect: <TreeSelect treeData={TREE} placeholder="Tree select" style={{ width: 160 }} />,
    Typography: <div><Typography.Title level={4}>Title</Typography.Title><Typography.Link href="#">Link</Typography.Link>{([undefined, 'secondary', 'success', 'warning', 'danger'] as const).map(type => <Typography.Paragraph key={String(type)} type={type}>Text {type}</Typography.Paragraph>)}<Typography.Text mark>Mark</Typography.Text> <Typography.Text code>Code</Typography.Text> <Typography.Text keyboard>Key</Typography.Text> <Typography.Text copyable>Copy</Typography.Text></div>,
    Upload: <><Upload defaultFileList={[{ uid: '1', name: 'done.png', status: 'done', url: '#' }, { uid: '2', name: 'failed.png', status: 'error' }, { uid: '3', name: 'now.png', status: 'uploading', percent: 40 }]}><Button>Upload</Button></Upload><Upload listType="picture-card" defaultFileList={[{ uid: '1', name: 'failed.png', status: 'error' }]}>Add</Upload><div style={{ width: 240 }}><Upload.Dragger>Drop here</Upload.Dragger></div></>,
    Watermark: <Watermark content="Mark"><Row><Col span={24}><Flex><Space>Under a watermark</Space></Flex></Col></Row></Watermark>,
  },
  overlays: {
    App: <App><Messages /></App>,
    Cascader: <Cascader open options={[{ value: 'x', label: 'X', children: OPTIONS }]} defaultValue={['x', 'a']} />,
    ColorPicker: <ColorPicker open />,
    DatePicker: <DatePicker.RangePicker open showTime />,
    Drawer: <Drawer open title="Drawer" footer="Footer">Body</Drawer>,
    Dropdown: <Dropdown open menu={{ items: MENU, selectable: true, selectedKeys: ['1'] }}><Button>Open</Button></Dropdown>,
    Image: <Image src={PICTURE} alt="" width={160} preview={{ open: true }} />,
    Modal: <Modal open title="Modal" okButtonProps={{ danger: true }}>Body</Modal>,
    Popconfirm: <div style={{ padding: 120 }}><Popconfirm open title="Sure?" description="Description"><Button>Open</Button></Popconfirm></div>,
    Popover: <div style={{ padding: 120 }}><Popover open title="Title" content="Content"><Button>Open</Button></Popover></div>,
    Select: <Select open mode="multiple" options={[{ label: 'Group', options: OPTIONS }]} defaultValue={['a']} style={{ width: 200 }} />,
    Spin: <Spin fullscreen description="Full screen" />,
    Tooltip: <div style={{ padding: 60 }}><Tooltip open title="Tooltip"><Button>Open</Button></Tooltip></div>,
    Tour: <Tour open steps={[{ title: 'Tour', description: 'Description', cover: 'Cover' }, { title: 'Two' }]} />,
    TourPrimary: <Tour open type="primary" current={1} steps={[{ title: 'One' }, { title: 'Two', description: 'Description' }]} />,
    TimePicker: <TimePicker open />,
    TreeSelect: <TreeSelect open treeDefaultExpandAll treeCheckable defaultValue={['c']} treeData={TREE} style={{ width: 200 }} />,
  },
}
