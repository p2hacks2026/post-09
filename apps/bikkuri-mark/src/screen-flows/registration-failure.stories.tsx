import type { Meta, StoryObj } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { Flow } from './flow'
import { mockMarksApi, NEW_MARK_COMMENT, NEW_MARK_ID, NEW_MARK_POSITION } from './mock-marks-api'
import { Screen } from './screen'

const meta = {
  title: '画面の流れ/登録できない',
  tags: ['!autodocs'],
  component: Screen,
  args: {
    path: `/register/${NEW_MARK_ID}`,
    initial: { area: NEW_MARK_POSITION, placed: NEW_MARK_POSITION, comment: NEW_MARK_COMMENT },
  },
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  beforeEach: mockMarksApi(),
} satisfies Meta<typeof Screen>

export default meta

type Story = StoryObj<typeof meta>

const submit: Story['play'] = async ({ canvasElement }) => {
  // userEvent だとキーボードの操作とみなされてフォーカスリングが出るので、要素の click() で押す
  (await within(canvasElement).findByRole('button', { name: /使えない！/ })).click()
}

export const All: Story = {
  name: '全体',
  render: () => (
    <Flow
      screens={[
        { storyId: '画面の流れ-登録できない--offline', label: '通信に失敗した' },
        { storyId: '画面の流れ-登録できない--save-failed', label: '保存に失敗した' },
        { storyId: '画面の流れ-登録できない--already-registered', label: '登録済みだった' },
        { storyId: '画面の流れ-登録できない--invalid-id', label: 'ID が形式に合わない' },
      ]}
    />
  ),
}

export const Offline: Story = { name: '通信に失敗した', beforeEach: mockMarksApi({ post: 'offline' }), play: submit }

export const SaveFailed: Story = { name: '保存に失敗した', beforeEach: mockMarksApi({ post: 'error' }), play: submit }

export const AlreadyRegistered: Story = { name: '登録済みだった', args: { path: '/errors/mark-already-registered' } }

export const InvalidId: Story = { name: 'ID が形式に合わない', args: { path: '/errors/invalid-mark-id' } }
