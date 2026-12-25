'use client'
import { useToken } from 'tw-fuse/react'
import { kit as antd } from '../../vite/src/kits/antd'
import { kit as chakra } from '../../vite/src/kits/chakra'
import { kit as mantine } from '../../vite/src/kits/mantine'
import { kit as mui } from '../../vite/src/kits/mui'

const kit = { antd, mui, mantine, chakra }[process.env.NEXT_PUBLIC_LIB ?? 'antd']!

export default function Page() {
  const t = useToken()
  return (
    <main className="p-6 flex flex-col items-start gap-4">
      <output id="tok">{t.color.primary.DEFAULT}</output>
      <kit.Button id="btn-primary">Save</kit.Button>
      <kit.Input id="input" />
      <kit.Table id="table" />
      {kit.ModeValue && <kit.ModeValue id="mode-value" />}
    </main>
  )
}
