import type { Meta, StoryObj } from '@storybook/react-vite'
import { Flow } from './flow'
import { mockMarksApi, NEW_MARK_COMMENT, NEW_MARK_ID, NEW_MARK_POSITION } from './mock-marks-api'
import { Screen } from './screen'

const path = `/register/${NEW_MARK_ID}`
const area = NEW_MARK_POSITION
const placed = NEW_MARK_POSITION

const meta = {
  title: '画面の流れ/登録する',
  tags: ['!autodocs'],
  component: Screen,
  args: { path },
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  beforeEach: mockMarksApi(),
} satisfies Meta<typeof Screen>

export default meta

type Story = StoryObj<typeof meta>

export const All: Story = {
  name: '全体',
  render: () => (
    <Flow
      screens={[
        { storyId: '画面の流れ-登録する--start', label: '開始' },
        { storyId: '画面の流れ-登録する--area', label: 'エリア' },
        { storyId: '画面の流れ-登録する--pin', label: 'ピン' },
        { storyId: '画面の流れ-登録する--comment', label: 'コメント' },
        { storyId: '画面の流れ-登録する--type', label: 'タイプ' },
        { storyId: '画面の流れ-登録する--delivered', label: '登録した直後' },
        { storyId: '画面の流れ-登録する--registered', label: '登録したびっくり' },
      ]}
    />
  ),
}

export const Start: Story = { name: '開始' }

export const Area: Story = { name: 'エリア', args: { started: true } }

export const Pin: Story = { name: 'ピン', args: { initial: { area } } }

export const Comment: Story = { name: 'コメント', args: { initial: { area, placed } } }

export const Type: Story = { name: 'タイプ', args: { initial: { area, placed, comment: NEW_MARK_COMMENT } } }

/** 導入はすぐに終わるので、見比べられるよう表示したままにする */
export const Delivered: Story = {
  name: '登録した直後',
  // setTimeout に渡せる最大の値
  args: { path: `/?mark=${NEW_MARK_ID}`, introMs: 2 ** 31 - 1 },
  beforeEach: mockMarksApi({ justRegistered: true }),
}

export const Registered: Story = {
  name: '登録したびっくり',
  args: { path: `/?mark=${NEW_MARK_ID}`, introMs: 0 },
  beforeEach: mockMarksApi({ justRegistered: true }),
}
